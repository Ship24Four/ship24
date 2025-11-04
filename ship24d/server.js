import express from 'express';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { db, initDb } from './src/db.js';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Views and static files
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use('/static', express.static(path.join(__dirname, 'public')));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
	session({
 		secret: process.env.SESSION_SECRET || 'dev-secret-please-change',
 		resave: false,
 		saveUninitialized: false,
 		cookie: { maxAge: 1000 * 60 * 60 * 8 }
 	})
);

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.redirect('/admin/login');
  next();
}

// Home
app.get('/', (req, res) => {
  res.render('home', { title: 'Ship24', userId: req.session.userId });
});

// Public tracking page
app.get('/track', (req, res) => {
  const { number } = req.query;
  if (!number) return res.render('track', { shipment: null, query: '', error: null });

  db.get(
    'SELECT * FROM shipments WHERE trackingNumber = ? LIMIT 1',
    [String(number).trim()],
    (err, row) => {
      if (err) return res.render('track', { shipment: null, query: number, error: 'Error fetching tracking info.' });
      res.render('track', { shipment: row || null, query: number, error: row ? null : 'Tracking number not found.' });
    }
  );
});

// Admin auth
app.get('/admin/login', (req, res) => {
  if (req.session.userId) return res.redirect('/admin');
  res.render('login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT * FROM users WHERE email = ? LIMIT 1', [email], async (err, user) => {
    if (err || !user) return res.render('login', { error: 'Invalid email or password' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.render('login', { error: 'Invalid email or password' });
    req.session.userId = user.id;
    res.redirect('/admin');
  });
});

app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// Admin dashboard
app.get('/admin', requireAuth, (req, res) => {
  db.all('SELECT * FROM shipments ORDER BY createdAt DESC LIMIT 50', [], (err, rows) => {
    res.render('admin', { shipments: rows || [], error: err ? 'Error loading shipments' : null });
  });
});

// Create shipment
app.post('/admin/shipments', requireAuth, (req, res) => {
  const {
    trackingNumber,
    senderName,
    receiverName,
    origin,
    destination,
    status,
    description
  } = req.body;

  const tn = trackingNumber?.trim() || `S24-${nanoid(10).toUpperCase()}`;
  const now = new Date().toISOString();

  db.run(
    `INSERT INTO shipments (trackingNumber, senderName, receiverName, origin, destination, status, description, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [tn, senderName, receiverName, origin, destination, status || 'Created', description || '', now, now],
    function (err) {
      if (err) return res.status(400).send('Failed to create shipment');
      res.redirect(`/admin`);
    }
  );
});

// Update shipment status
app.post('/admin/shipments/:id/status', requireAuth, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const now = new Date().toISOString();
  db.run(
    'UPDATE shipments SET status = ?, updatedAt = ? WHERE id = ?',
    [status, now, id],
    function (err) {
      if (err) return res.status(400).send('Failed to update status');
      res.redirect('/admin');
    }
  );
});

// Shipment details (admin)
app.get('/admin/shipments/:id', requireAuth, (req, res) => {
  db.get('SELECT * FROM shipments WHERE id = ? LIMIT 1', [req.params.id], (err, row) => {
    if (err || !row) return res.status(404).send('Not found');
    res.render('shipment', { shipment: row });
  });
});

// API endpoint for tracking (JSON)
app.get('/api/track/:trackingNumber', (req, res) => {
  db.get(
    'SELECT * FROM shipments WHERE trackingNumber = ? LIMIT 1',
    [req.params.trackingNumber],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'db_error' });
      if (!row) return res.status(404).json({ error: 'not_found' });
      res.json(row);
    }
  );
});

// Start server after DB is ready
initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Ship24 running on http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('Failed to init DB', e);
    process.exit(1);
  });


