const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== VIEW ENGINE =====
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ===== STATIC FILES =====
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===== UPLOADS FOLDER (make sure it exists) =====
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const outputsDir = path.join(__dirname, 'outputs');
if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir, { recursive: true });

// Serve generated output files for download
app.use('/downloads', express.static(outputsDir));

// ===== MULTER CONFIG (file upload handling) =====
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + file.originalname.replace(/\s+/g, '_'));
  }
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

// Make `upload` available to route files
app.locals.upload = upload;

// ===== ROUTES =====
app.get('/', (req, res) => {
  res.render('index');
});

// Tool routes (each tool has its own page + own logic file in /routes)
app.use('/merge-pdf', require('./routes/merge')(upload));
app.use('/compress-pdf', require('./routes/compress')(upload));
app.use('/pdf-to-word', require('./routes/pdf-to-word')(upload));

// Catch-all 404 -> redirect home (covers all 31 not-yet-built tools too)
app.use((req, res) => {
  res.redirect('/');
});

app.listen(PORT, () => {
  console.log(`AskPDF server running on port ${PORT}`);
});
