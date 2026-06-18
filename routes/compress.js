const express = require('express');
const path = require('path');
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

module.exports = function (upload) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.render('compress-pdf');
  });

  router.post('/process', upload.single('pdf'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: 'Please upload a PDF file.' });

      const originalBytes = fs.readFileSync(file.path);
      const originalSize = originalBytes.length;

      const pdfDoc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });

      // pdf-lib's main lever: rewrite with compressed object streams,
      // and strip unused/duplicate metadata. This is safe and lossless.
      const compressedBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      const newSize = compressedBytes.length;
      const outputName = `compressed-${Date.now()}.pdf`;
      const outputPath = path.join(__dirname, '..', 'outputs', outputName);
      fs.writeFileSync(outputPath, compressedBytes);

      fs.unlink(file.path, () => {});

      res.json({
        downloadUrl: `/downloads/${outputName}`,
        originalSize: formatSize(originalSize),
        newSize: formatSize(newSize),
      });
    } catch (err) {
      console.error('Compress error:', err);
      res.status(500).json({ error: 'Failed to compress PDF. Please make sure the file is a valid PDF.' });
    }
  });

  return router;
};
