# NoteNest
Run npm ci, npm run build and npm start. Default port 3001. Run npm test against isolated development storage.
Use MONGODB_URI or private Vercel Blob storage. Local development falls back to .data.
GET and POST /notes read and create notes. PUT and DELETE /notes/:id change or remove a note. Pass a random UUID as the Bearer notebook key. This key is saved in the browser. Clearing site data removes access. Use demo content only.
Tabs receive storage events and refresh on focus, with six-second polling for remote changes. Print / PDF exports visible notes using Save as PDF. Markdown download includes all notes.
