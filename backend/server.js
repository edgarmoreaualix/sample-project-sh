const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// GET /api/links — return all links newest first, with optional ?q= search
app.get('/api/links', (req, res) => {
  const { q } = req.query;
  let rows;
  if (q) {
    const pattern = `%${q}%`;
    rows = db.prepare(
      'SELECT * FROM links WHERE title LIKE ? OR url LIKE ? ORDER BY created_at DESC'
    ).all(pattern, pattern);
  } else {
    rows = db.prepare('SELECT * FROM links ORDER BY created_at DESC').all();
  }
  res.json(rows);
});

// POST /api/links — create a link
app.post('/api/links', (req, res) => {
  const { url, title = '', tags = '' } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'url is required' });
  }
  const result = db.prepare(
    'INSERT INTO links (url, title, tags) VALUES (?, ?, ?)'
  ).run(url, title, tags);
  const link = db.prepare('SELECT * FROM links WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(link);
});

// DELETE /api/links/:id — delete by id
app.delete('/api/links/:id', (req, res) => {
  const result = db.prepare('DELETE FROM links WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'not found' });
  }
  res.status(204).end();
});

// GET /api/tags — unique tags with counts
app.get('/api/tags', (req, res) => {
  const rows = db.prepare('SELECT tags FROM links WHERE tags != ?').all('');
  const counts = {};
  for (const row of rows) {
    const tagList = row.tags.split(',').map(t => t.trim()).filter(Boolean);
    for (const tag of tagList) {
      counts[tag] = (counts[tag] || 0) + 1;
    }
  }
  const result = Object.entries(counts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
  res.json(result);
});

app.listen(PORT, () => {
  console.log(`LinkDrop backend running on http://localhost:${PORT}`);
});
