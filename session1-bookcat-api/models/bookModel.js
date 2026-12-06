// models/bookModel.js
const sql = require('mssql');
const dbConfig = require('../dbConfig');

async function closeConnection(connection) {
  if (connection) {
    try {
      await connection.close();
    } catch (closeError) {
      console.error('Error closing connection:', closeError);
    }
  }
}

async function getAllBooks(title) {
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
    return result.recordset;
  } finally {
    await closeConnection(connection);
  }
}

async function getBookByIsbn(isbn) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .query(
        'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
      );

    if (result.recordset.length === 0) {
      return null;
    }
    return result.recordset[0];
  } finally {
    await closeConnection(connection);
  }
}

async function createBook({ isbn, title, yearPublish, publisherId, bookCat, authorId }) {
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
    return bookResult.recordset[0];
  } catch (err) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackErr) {
        console.error('Error rolling back transaction:', rollbackErr);
      }
    }
    throw err;
  } finally {
    await closeConnection(connection);
  }
}

module.exports = {
  getAllBooks,
  getBookByIsbn,
  createBook
};