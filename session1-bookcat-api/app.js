const express = require('express');
const sql = require('mssql'); 
const app = express();
app.use(express.json())

app.get('/', (req, res) => {
res.send('Welcome to the Book Category API');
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


app.get("/authors", async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const sqlQuery = "SELECT AuthorID, Name FROM Author";
    const request = connection.request();
    const result = await request.query(sqlQuery);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Error closing connection:", closeError);
      }
    }
  }
});

app.get('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    const sqlQuery = `SELECT AuthorID, Name
                      FROM Author
                      WHERE AuthorID = @id`;
    const result = await request.query(sqlQuery);
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Error closing connection:", closeError);
      }
    }
  }
});

app.get('/search', (req, res) => {
  const { category, sort, limit } = req.query;
  let results = items;
  if (category) results = results.filter(i => i.category === category);
  if (sort) results = results.sort((a, b) => a[sort] - b[sort]);
  if (limit) results = results.slice(0, parseInt(limit));
  res.json(results);
});

app.post('/authors', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', req.body.id);
    request.input('name', req.body.name);
    const sqlQuery = `INSERT INTO Author (AuthorID, Name)
                      OUTPUT INSERTED.*
                      VALUES (@id, @name)`;
    const result = await request.query(sqlQuery);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Error closing connection:", closeError);
      }
    }
  }
});

app.put('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    request.input('name', req.body.name);
    const sqlQuery = `UPDATE Author
                      SET Name = @name
                      OUTPUT INSERTED.*
                      WHERE AuthorID = @id`;
    const result = await request.query(sqlQuery);
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Error closing connection:", closeError);
      }
    }
  }
});

// DELETE /authors/:id
app.delete('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    const sqlQuery = `DELETE FROM Author
                      WHERE AuthorID = @id`;
    const result = await request.query(sqlQuery);
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeError) {
        console.error("Error closing connection:", closeError);
      }
    }
  }
});

app.listen(3000, () => {
console.log('Listening on port 3000');
});