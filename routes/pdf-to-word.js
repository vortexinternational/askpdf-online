const express = require('express');
const path = require('path');
const fs = require('fs');
const { Document, Packer, Paragraph } = require('docx');

async function extractTextFromPdf(filePath) {
  // pdfjs-dist v4 ships as ESM only, so we use a dynamic import from this CommonJS file
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const data = new Uint8Array(fs.readFileSync(filePath));
  const standardFontDataUrl = path.join(
    path.dirname(require.resolve('pdfjs-dist/package.json')),
    'standard_fonts/'
  ) + path.sep;
  const cMapUrl = path.join(
    path.dirname(require.resolve('pdfjs-dist/package.json')),
    'cmaps/'
  ) + path.sep;

  const loadingTask = pdfjsLib.getDocument({
    data,
    disableFontFace: true,
    standardFontDataUrl,
    cMapUrl,
    cMapPacked: true,
  });
  const pdf = await loadingTask.promise;

  const pageTexts = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Group text items into lines based on their y-position
    const lines = [];
    let lastY = null;
    let currentLine = [];
    for (const item of content.items) {
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(currentLine.join(' '));
        currentLine = [];
      }
      currentLine.push(item.str);
      lastY = y;
    }
    if (currentLine.length) lines.push(currentLine.join(' '));
    pageTexts.push(lines.join('\n'));
  }
  return pageTexts.join('\n\n');
}

module.exports = function (upload) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.render('pdf-to-word');
  });

  router.post('/process', upload.single('pdf'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: 'Please upload a PDF file.' });

      const fullText = await extractTextFromPdf(file.path);

      const rawParagraphs = fullText
        .split(/\n{1,}/)
        .map(p => p.trim())
        .filter(p => p.length > 0);

      const doc = new Document({
        sections: [{
          properties: {},
          children: rawParagraphs.length
            ? rawParagraphs.map(text => new Paragraph({ text }))
            : [new Paragraph({ text: '(No extractable text found in this PDF — it may be a scanned/image-based PDF.)' })],
        }],
      });

      const buffer = await Packer.toBuffer(doc);
      const outputName = `converted-${Date.now()}.docx`;
      const outputPath = path.join(__dirname, '..', 'outputs', outputName);
      fs.writeFileSync(outputPath, buffer);

      fs.unlink(file.path, () => {});

      res.json({ downloadUrl: `/downloads/${outputName}` });
    } catch (err) {
      console.error('PDF to Word error:', err);
      res.status(500).json({ error: 'Failed to convert PDF. Please make sure the file is a valid, text-based PDF.' });
    }
  });

  return router;
};

