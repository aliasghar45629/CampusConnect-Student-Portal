const express = require('express');
const path = require('path');
const db = require('../db');
const app = express();
app.use(express.json());
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'login.html')));

// VULNERABLE: user input concatenated into the SQL string
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const sql = `SELECT * FROM students WHERE username = '${username}' AND password = '${password}'`;
  console.log('[INSECURE] SQL executed:', sql);
  db.get(sql, (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ message: `Welcome ${row.full_name}` });
  });
});
app.listen(3000, () => console.log('INSECURE login on http://localhost:3000'));