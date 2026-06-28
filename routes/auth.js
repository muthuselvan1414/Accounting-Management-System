/**
 * Auth Routes — Login / Logout / Session check
 */
const express = require('express');
const bcrypt  = require('bcrypt');
const router  = express.Router();
const { getSettings } = require('../utils/excel');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ success: false, message: 'Username and password required.' });

    const settings = getSettings();
    if (username !== (settings.username || 'admin'))
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const match = await bcrypt.compare(password, settings.passwordHash);
    if (!match)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    req.session.user = { username, loggedInAt: new Date().toISOString() };
    res.json({ success: true, message: 'Login successful.', user: { username } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: 'Logged out.' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (req.session && req.session.user)
    return res.json({ success: true, user: req.session.user });
  res.status(401).json({ success: false, message: 'Not authenticated.' });
});

module.exports = router;
