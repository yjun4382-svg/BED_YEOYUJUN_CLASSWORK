const express = require('express');
const sql = require('mssql');

const app = express();
app.use(express.json());
const dbConfig = require('./dbConfig');

async function closeConnection(connection) {
  if (connection) {
    try {
      await connection.close();
    } catch (closeError) {
      console.error('Error closing connection:', closeError);
    }
  }
}

const bookCopyController = require('./controllers/bookCopyController');

app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);
app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRate);
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);
app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);
app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);
app.get('/', (req, res) => {
  res.send('Welcome to the Book Category API');
});

// Authors routes
app.get('/authors', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request().query('SELECT AuthorID, Name FROM Author');
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.get('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id, 10);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', authorId)
      .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.post('/authors', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', req.body.id)
      .input('name', req.body.name)
      .query(`
        INSERT INTO Author (AuthorID, Name)
        OUTPUT INSERTED.*
        VALUES (@id, @name)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.put('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id, 10);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', authorId)
      .input('name', req.body.name)
      .query(`
        UPDATE Author
        SET Name = @name
        OUTPUT INSERTED.*
        WHERE AuthorID = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.delete('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id, 10);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', authorId)
      .query('DELETE FROM Author WHERE AuthorID = @id');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

// Books routes
app.get('/books', async (req, res) => {
  const { title } = req.query;
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
    if (title) {
      query += " WHERE Title LIKE '%' + @title + '%'";
      request.input('title', sql.VarChar(200), title);
    }
    const result = await request.query(query);
    res.status(200).json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    if (connection) await connection.close();
  }
});
app.get('/books/:isbn', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), req.params.isbn)
      .query(
        'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
      );

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.post('/books', async (req, res) => {
  const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
  let connection;
  let transaction;

  try {
    connection = await sql.connect(dbConfig);
    transaction = new sql.Transaction(connection);
    await transaction.begin();

    const bookResult = await transaction.request()
      .input('isbn', sql.Char(10), isbn)
      .input('title', sql.VarChar(200), title)
      .input('yearPublish', sql.Char(4), yearPublish)
      .input('publisherId', sql.SmallInt, publisherId)
      .input('bookCat', sql.Char(2), bookCat)
      .query(
        'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
        'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
      );

    await transaction.request()
      .input('isbn', sql.Char(10), isbn)
      .input('authorId', sql.SmallInt, authorId)
      .query('INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)');

    await transaction.commit();
    res.status(201).json(bookResult.recordset[0]);
  } catch (err) {
    console.error(err);
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackErr) {
        console.error(rollbackErr);
      }
    }
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.listen(3000, () => {
  console.log('Listening on port 3000');
});