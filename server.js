const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_very_secret_key_change_me_in_production';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve HTML files from root directory (not /public)
app.use(express.static(path.join(__dirname, 'public')));

// Auth & Farm routes
const authRoutes = require('./routes/authRoutes');
const farmRoutes = require('./routes/farmRoutes');
app.use('/api/auth', authRoutes);
app.use('/api/farm', farmRoutes);

app.get('/', (req, res) => {
  res.send('BHOOMI-SETU Backend is running.');
});

// ---------- ADMIN ENDPOINTS ----------
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const adminToken = jwt.sign({ role: 'admin', username }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token: adminToken });
  } else {
    res.status(401).json({ error: 'Invalid admin credentials' });
  }
});

function verifyAdminToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || decoded.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    req.admin = decoded;
    next();
  });
}

app.get('/api/admin/all-data', verifyAdminToken, (req, res) => {
  const db = require('./db');
  const rows = db.prepare(`
    SELECT u.id, u.username, u.created_at AS registered_at,
           fd.crop_type, fd.soil_type, fd.recorded_at
    FROM users u
    LEFT JOIN farm_data fd ON u.id = fd.user_id
    ORDER BY u.id, fd.recorded_at DESC
  `).all();
  res.json(rows);
});

app.listen(PORT, () => {
  console.log(`BHOOMI-SETU server running on http://localhost:${PORT}`);
});
