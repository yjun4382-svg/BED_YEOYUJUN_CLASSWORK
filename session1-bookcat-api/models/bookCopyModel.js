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

async function checkAvailable(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
    if (result.recordset.length === 0) 
        return null;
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

async function getCopy(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query(
        'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
        'WHERE ISBN = @isbn AND CopyNo = @copyNo'
      );

    if (result.recordset.length === 0) return null;
    return result.recordset[0];
  } finally {
    await closeConnection(connection);
  }
}

async function updateRate(isbn, copyNo, rentalRate) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      .query(
        'UPDATE BookCopy SET RentalRate = @rentalRate ' +
        'WHERE ISBN = @isbn AND CopyNo = @copyNo'
      );

    return result.rowsAffected[0] > 0;
  } finally {
    await closeConnection(connection);
  }
}

async function deleteCopy(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');

    return result.rowsAffected[0] > 0;
  } finally {
    await closeConnection(connection);
  }
}

async function addCopy(isbn, copyNo, rentalRate) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      .query(`INSERT INTO BookCopy
                (ISBN, CopyNo, RentalRate, Status, DateIn)
              OUTPUT INSERTED.*
              VALUES (@isbn, @copyNo, @rentalRate, 'D',
                      CAST(GETDATE() AS date))`);
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

module.exports = {
  checkAvailable,
  markRented,
  markReturned,
  getCopy,
  updateRate,
  deleteCopy,
  addCopy
};