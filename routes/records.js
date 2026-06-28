/**
 * Records Routes — Paginated list, search, filter, view, edit, delete, import/export
 */
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const XLSX    = require('xlsx');
const { requireAuth } = require('../middleware/auth');
const { getAllAccounts, addAccount, updateAccount, deleteAccount, writeSheet, FILES } = require('../utils/excel');
const { calculateEntry } = require('../utils/calculations');

const upload = multer({ storage: multer.memoryStorage() });

// GET /api/records?page=1&limit=20&search=&date=&month=&year=
router.get('/', requireAuth, (req, res) => {
  try {
    let { page=1, limit=20, search='', date='', month='', year='' } = req.query;
    page  = parseInt(page);
    limit = parseInt(limit);

    let data = getAllAccounts().slice().reverse(); // newest first

    if (search) {
      const q = search.toLowerCase();
      data = data.filter(r =>
        (r.stockName||'').toLowerCase().includes(q) ||
        (r.notes||'').toLowerCase().includes(q) ||
        (r.date||'').includes(q)
      );
    }
    if (date)  data = data.filter(r => (r.date||'').slice(0,10) === date);
    if (month) data = data.filter(r => (r.date||'').slice(0,7) === month);
    if (year)  data = data.filter(r => (r.date||'').slice(0,4) === year);

    const total = data.length;
    const pages = Math.ceil(total / limit);
    const slice = data.slice((page-1)*limit, page*limit);

    res.json({ success: true, data: slice, pagination: { total, page, limit, pages } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/records/:id
router.get('/:id', requireAuth, (req, res) => {
  try {
    const row = getAllAccounts().find(r => r.id === req.params.id);
    if (!row) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/records/update/:id
router.put('/update/:id', requireAuth, (req, res) => {
  try {
    const calculated = calculateEntry(req.body);
    const updated = updateAccount(req.params.id, calculated);
    if (!updated) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, message: 'Record updated.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/records/delete/:id
router.delete('/delete/:id', requireAuth, (req, res) => {
  try {
    const deleted = deleteAccount(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, message: 'Record deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/records/import — Import Excel
router.post('/import', requireAuth, upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const wb   = XLSX.read(req.file.buffer, { type: 'buffer' });
    const ws   = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws);
    let imported = 0;
    rows.forEach(row => {
      const calc = calculateEntry(row);
      addAccount(calc);
      imported++;
    });
    res.json({ success: true, message: `${imported} records imported.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/records/export — Export Excel (with optional month/year filter)
router.get('/export', requireAuth, (req, res) => {
  try {
    const { month='', year='' } = req.query;
    let data = getAllAccounts();
    if (month) data = data.filter(r => (r.date||'').slice(0,7) === month);
    if (year)  data = data.filter(r => (r.date||'').slice(0,4) === year);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'Records');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="records.xlsx"' });
    res.send(buf);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
