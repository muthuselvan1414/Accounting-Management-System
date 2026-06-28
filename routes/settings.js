/**
 * Settings Routes — Company info, password, backup/restore
 */
const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcrypt');
const multer  = require('multer');
const fs      = require('fs');
const path    = require('path');
const { requireAuth } = require('../middleware/auth');
const { getSettings, updateSettings, FILES } = require('../utils/excel');

const upload = multer({ storage: multer.memoryStorage() });

// GET /api/settings
router.get('/', requireAuth, (req, res) => {
  try {
    const s = getSettings();
    // Never expose passwordHash
    const { passwordHash, ...safe } = s;
    res.json({ success: true, data: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/settings/update
router.put('/update', requireAuth, (req, res) => {
  try {
    const { companyName, currency, currencySymbol } = req.body;
    const updates = {};
    if (companyName)    updates.companyName    = companyName.trim();
    if (currency)       updates.currency       = currency;
    if (currencySymbol) updates.currencySymbol = currencySymbol;
    const result = updateSettings(updates);
    const { passwordHash, ...safe } = result;
    res.json({ success: true, message: 'Settings updated.', data: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/settings/password
router.put('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ success: false, message: 'Both passwords required.' });
    if (newPassword.length < 6)
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });

    const s = getSettings();
    const match = await bcrypt.compare(currentPassword, s.passwordHash);
    if (!match) return res.status(401).json({ success: false, message: 'Current password is incorrect.' });

    const hash = await bcrypt.hash(newPassword, 10);
    updateSettings({ passwordHash: hash });
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/settings/backup — download accounts.xlsx
router.get('/backup', requireAuth, (req, res) => {
  try {
    updateSettings({ lastBackup: new Date().toISOString() });
    res.download(FILES.accounts, 'accounts-backup.xlsx');
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/settings/restore — upload accounts.xlsx to replace
router.post('/restore', requireAuth, upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    fs.writeFileSync(FILES.accounts, req.file.buffer);
    res.json({ success: true, message: 'Data restored successfully. Refresh to see changes.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
