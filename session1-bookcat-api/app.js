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
const bookController = require('./controllers/bookController.js');

app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);
app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRate);
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);
app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);
app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);
app.get('/', (req, res) => {
  res.send('Welcome to the Book Category API');
});
app.get('/books', bookController.getAllBooks);
app.get('/books/:isbn', bookController.getBookByIsbn);
app.post('/books', bookController.createBook);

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

app.listen(3000, () => {
  console.log('Listening on port 3000');
});