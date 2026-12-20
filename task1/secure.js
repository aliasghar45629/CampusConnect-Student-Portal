const express = require('express');
const path = require('path');
const db = require('../db');
const app = express();
app.use(express.json());
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'login.html')));

// SECURE: parameterized query, input is bound as data, never parsed as SQL
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  const sql = 'SELECT * FROM students WHERE username = ? AND password = ?';
  console.log('[SECURE] SQL template:', sql, '| params:', [username, '***']);
  db.get(sql, [username, password], (err, row) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!row) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ message: `Welcome ${row.full_name}` });
  });
});
app.listen(3001, () => console.log('SECURE login on http://localhost:3001'));