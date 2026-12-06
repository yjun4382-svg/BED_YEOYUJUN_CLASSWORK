// session1-bookcat-api/dbConfig.js
const dbConfig = {
  server: 'localhost',
  database: 'NPBookstore',
  user: 'npbookstore_user',
  password: 'Pa$$w0rd',
  options: {
    trustServerCertificate: true
  }
};

module.exports = dbConfig;