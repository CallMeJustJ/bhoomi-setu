const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../auth');

// POST /api/farm/save  — save crop & soil data for logged-in user
router.post('/save', authenticateToken, (req, res) => {
  const { crop_type, soil_type } = req.body;
  const userId = req.user.userId;

  if (!crop_type || !soil_type) {
    return res.status(400).json({ error: 'crop_type and soil_type are required.' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO farm_data (user_id, crop_type, soil_type) VALUES (?, ?, ?)'
    ).run(userId, crop_type, soil_type);

    res.status(201).json({ message: 'Farm data saved.', id: result.lastInsertRowid });
  } catch (err) {
    console.error('Farm save error:', err);
    res.status(500).json({ error: 'Server error saving farm data.' });
  }
});

// GET /api/farm/my-data  — get logged-in user's farm records
router.get('/my-data', authenticateToken, (req, res) => {
  const userId = req.user.userId;

  try {
    const rows = db.prepare(
      'SELECT * FROM farm_data WHERE user_id = ? ORDER BY recorded_at DESC'
    ).all(userId);

    res.json(rows);
  } catch (err) {
    console.error('Farm fetch error:', err);
    res.status(500).json({ error: 'Server error fetching farm data.' });
  }
});

module.exports = router;
