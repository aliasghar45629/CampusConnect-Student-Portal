const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const app = express();

// 1. storage OUTSIDE the public folder
const PRIVATE_DIR = path.join(__dirname, 'private_uploads');
fs.mkdirSync(PRIVATE_DIR, { recursive: true });

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] };

// stand-in for real auth (swap for your session/JWT check)
function requireLogin(req, res, next) {
  if (!req.get('x-student-id')) return res.status(401).json({ error: 'Login required' });
  req.studentId = req.get('x-student-id');
  next();
}

// 2. controlled unique filenames (user-supplied name never used)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PRIVATE_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  }
});

// 3. allow-list: MIME type AND extension must both match
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const ok = ALLOWED[file.mimetype] && ALLOWED[file.mimetype].includes(ext);
  if (!ok) return cb(new Error('INVALID_TYPE'));
  cb(null, true);
}

// 4. size limit, one file only
const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE, files: 1 } });

// 5. check real content (magic bytes), because the client MIME type can be faked
function hasImageSignature(filePath) {
  const buf = Buffer.alloc(8);
  const fd = fs.openSync(filePath, 'r');
  fs.readSync(fd, buf, 0, 8, 0);
  fs.closeSync(fd);
  const isPng = buf.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return isPng || isJpg;
}

app.use(express.static(path.join(__dirname, 'public'))); // only upload.html

app.post('/upload', requireLogin, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received' });
  if (!hasImageSignature(req.file.path)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'File content is not a real JPG/PNG' });
  }
  res.status(201).json({ message: 'Uploaded', url: '/profile-picture/' + req.file.filename });
});

// files served only through this controlled route
app.get('/profile-picture/:name', requireLogin, (req, res) => {
  const name = path.basename(req.params.name);
  if (!/^[0-9a-f-]{36}\.(jpg|jpeg|png)$/.test(name)) return res.status(400).json({ error: 'Bad name' });
  res.sendFile(path.join(PRIVATE_DIR, name), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Not found' });
  });
});

// clean error messages
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large. Max 2 MB.' });
    return res.status(400).json({ error: err.message });
  }
  if (err.message === 'INVALID_TYPE') return res.status(415).json({ error: 'Only JPG and PNG images are allowed.' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(4001, () => console.log('SECURE upload on http://localhost:4001/upload.html'));