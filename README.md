# AskPDF.online

AI PDF Assistant — upload a PDF, merge/compress/convert it, and more.

## Live Tools (working now)
- `/merge-pdf` — Combine multiple PDFs into one
- `/compress-pdf` — Reduce PDF file size
- `/pdf-to-word` — Convert PDF to editable Word (.docx)

All other tools on the homepage show a "Coming soon" message until built.

## Local Development
```
npm install
npm start
```
Then open http://localhost:3000

## Deployment on Hostinger (Node.js App)
1. Push this repo to GitHub.
2. In hPanel → Node.js → Setup Node.js App.
3. Connect the GitHub repository, select the `main` branch.
4. Set "Application startup file" to `server.js`.
5. Set Node.js version to 18 or higher.
6. Click Deploy — Hostinger will run `npm install` automatically.
7. Point your domain (askpdf.online) to this Node.js app.

## Project Structure
```
server.js              -> main app entry, registers all routes
routes/                 -> one file per tool's backend logic
views/                  -> EJS templates (homepage + tool pages)
public/                 -> static assets (images, etc.)
uploads/                -> temporary storage for uploaded files (auto-cleared)
outputs/                -> generated result files served for download
```

## Adding a New Tool (pattern to follow)
1. Create `views/<tool-slug>.ejs` (copy an existing tool page as a template).
2. Create `routes/<tool-name>.js` (copy an existing route file, adjust logic).
3. Register it in `server.js`:
   ```js
   app.use('/<tool-slug>', require('./routes/<tool-name>')(upload));
   ```
4. In `views/index.html`'s tools array, set that tool's `slug` field to `'<tool-slug>'` to make it go live (removing the "Coming soon" state).
