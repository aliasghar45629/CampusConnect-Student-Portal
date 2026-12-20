const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const app = express();
const PUBLIC_UPLOADS = path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(PUBLIC_UPLOADS, { recursive: true });
app.use(express.static(path.join(__dirname, 'public')));

// VULNERABLE: any type, any size, original filename, public folder
const storage = multer.diskStorage({
  destination: PUBLIC_UPLOADS,
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

app.post('/upload', upload.single('avatar'), (req, res) => {
  res.json({ message: 'Uploaded', url: '/uploads/' + req.file.filename });
});
app.listen(4000, () => console.log('INSECURE upload on http://localhost:4000/upload.html'));