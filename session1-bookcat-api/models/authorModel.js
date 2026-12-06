// models/authorModel.js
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

async function getAllAuthors() {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request().query('SELECT AuthorID, Name FROM Author');
    return result.recordset;
  } finally {
    await closeConnection(connection);
  }
}

async function getAuthorById(id) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', sql.SmallInt, id)
      .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');

    if (result.recordset.length === 0) {
      return null;
    }
    return result.recordset[0];
  } finally {
    await closeConnection(connection);
  }
}

async function createAuthor({ id, name }) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', sql.SmallInt, id)
      .input('name', sql.VarChar(100), name)
      .query(`
        INSERT INTO Author (AuthorID, Name)
        OUTPUT INSERTED.*
        VALUES (@id, @name)
      `);
    return result.recordset[0];
  } finally {
    await closeConnection(connection);
  }
}

async function updateAuthor(id, name) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', sql.SmallInt, id)
      .input('name', sql.VarChar(100), name)
      .query(`
        UPDATE Author
        SET Name = @name
        OUTPUT INSERTED.*
        WHERE AuthorID = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return null;
    }
    return result.recordset[0];
  } finally {
    await closeConnection(connection);
  }
}

async function deleteAuthor(id) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', sql.SmallInt, id)
      .query('DELETE FROM Author WHERE AuthorID = @id');

    return result.rowsAffected[0] > 0;
  } finally {
    await closeConnection(connection);
  }
}

module.exports = {
  getAllAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor
};