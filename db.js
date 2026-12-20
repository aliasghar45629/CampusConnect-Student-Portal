const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'campus.db'));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL
  )`);
  db.run(`INSERT OR IGNORE INTO students (username, password, full_name) VALUES
    ('ali', 'ali123', 'Ali Khan'),
    ('sara', 'sara123', 'Sara Ahmed')`);
});
module.exports = db;