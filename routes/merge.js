const express = require('express');
const path = require('path');
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

module.exports = function (upload) {
  const router = express.Router();

  // GET /merge-pdf -> render the tool page
  router.get('/', (req, res) => {
    res.render('merge-pdf');
  });

  // POST /merge-pdf/process -> actually merge the uploaded PDFs
  router.post('/process', upload.array('pdfs', 20), async (req, res) => {
    try {
      const files = req.files;
      if (!files || files.length < 2) {
        return res.status(400).json({ error: 'Please upload at least 2 PDF files.' });
      }

      const mergedPdf = await PDFDocument.create();

      for (const file of files) {
        const bytes = fs.readFileSync(file.path);
        const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
      }

      const mergedBytes = await mergedPdf.save();
      const outputName = `merged-${Date.now()}.pdf`;
      const outputPath = path.join(__dirname, '..', 'outputs', outputName);
      fs.writeFileSync(outputPath, mergedBytes);

      // cleanup uploaded temp files
      files.forEach(f => fs.unlink(f.path, () => {}));

      res.json({ downloadUrl: `/downloads/${outputName}` });
    } catch (err) {
      console.error('Merge error:', err);
      res.status(500).json({ error: 'Failed to merge PDFs. Please make sure files are valid PDFs.' });
    }
  });

  return router;
};
