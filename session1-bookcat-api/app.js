const express = require('express');
const sql = require('mssql');
const Joi = require('joi');

const app = express();
app.use(express.json());

const copySchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  copyNo: Joi.number().integer().min(1).required()
});

const dbConfig = {
  server: 'localhost',
  database: 'NPBookstore',
  user: 'npbookstore_user',
  password: 'Pa$$w0rd',
  options: {
    trustServerCertificate: true
  }
};

async function closeConnection(connection) {
  if (connection) {
    try {
      await connection.close();
    } catch (closeError) {
      console.error('Error closing connection:', closeError);
    }
  }
}

async function checkAvailable(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
    if (result.recordset.length === 0) return null;
    return result.recordset[0].Status === 'D';
  } finally {
    await closeConnection(connection);
  }
}

async function updateCopyStatus(isbn, copyNo, status) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('status', sql.Char(1), status)
      .query('UPDATE BookCopy SET Status = @status WHERE ISBN = @isbn AND CopyNo = @copyNo');
  } finally {
    await closeConnection(connection);
  }
}

async function markRented(isbn, copyNo) {
  await updateCopyStatus(isbn, copyNo, 'M');
}

async function markReturned(isbn, copyNo) {
  await updateCopyStatus(isbn, copyNo, 'D');
}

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

// BookCopy routes
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), value.isbn)
      .input('copyNo', sql.TinyInt, value.copyNo)
      .query(
        'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
        'WHERE ISBN = @isbn AND CopyNo = @copyNo'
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

app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const rentalRate = Number(req.body.rentalRate);
  if (req.body.rentalRate === undefined || Number.isNaN(rentalRate) || rentalRate < 0) {
    return res.status(400).json({ error: 'Invalid rentalRate' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), value.isbn)
      .input('copyNo', sql.TinyInt, value.copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      .query(
        'UPDATE BookCopy SET RentalRate = @rentalRate ' +
        'WHERE ISBN = @isbn AND CopyNo = @copyNo'
      );

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, RentalRate: rentalRate });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    await closeConnection(connection);
  }
});

app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), value.isbn)
      .input('copyNo', sql.TinyInt, value.copyNo)
      .query('DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');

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

app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const isbn = value.isbn;
  const copyNo = value.copyNo;

  try {
    const available = await checkAvailable(isbn, copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    if (available === false) return res.status(409).json({ error: 'Copy is already rented' });

    await markRented(isbn, copyNo);
    res.status(200).json({ ISBN: isbn, copyNo, Status: 'M' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const isbn = value.isbn;
  const copyNo = value.copyNo;

  try {
    const available = await checkAvailable(isbn, copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    if (available === true) return res.status(409).json({ error: 'Copy is not rented' });

    await markReturned(isbn, copyNo);
    res.status(200).json({ ISBN: isbn, copyNo, Status: 'D' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(3000, () => {
  console.log('Listening on port 3000');
});