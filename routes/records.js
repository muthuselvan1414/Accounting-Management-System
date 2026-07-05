/**
 * Records Routes — Paginated list, search, filter, view, edit, delete, import/export
 */
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const XLSX    = require('xlsx');
const { requireAuth } = require('../middleware/auth');
const { getAllAccounts, addAccount, updateAccount, deleteAccount, writeSheet, FILES } = require('../utils/excel');
const { calculateEntry, parseSafeDate } = require('../utils/calculations');

function normalizeImportRow(row) {
  const normalized = {};
  const map = {
    date: ['date', 'date&time'],
    time: ['time'],
    stockname: ['stockname', 'stock', 'name'],
    stockrate: ['stockrate', 'purchaserate', 'rate'],
    sellingrate: ['sellingrate', 'selling'],
    quantity: ['quantity', 'qty'],
    salary: ['salary', 'employee', 'employeesalary'],
    diesel: ['diesel', 'dieselexpense'],
    ebbill: ['ebbill', 'eb', 'electricity'],
    snacks: ['snacks', 'snacksbill'],
    vehicle: ['vehicle', 'maintenance', 'vehiclemaintenance'],
    other: ['other', 'othercharges'],
    otherdesc: ['otherdesc', 'description', 'desc'],
    notes: ['notes', 'note', 'remark', 'remarks']
  };

  const rowKeys = {};
  for (const k of Object.keys(row)) {
    rowKeys[k.toLowerCase().replace(/[\s_-]+/g, '')] = k;
  }

  for (const [targetKey, sourceNames] of Object.entries(map)) {
    let foundValue = undefined;
    for (const name of sourceNames) {
      if (rowKeys[name] !== undefined) {
        foundValue = row[rowKeys[name]];
        break;
      }
    }
    normalized[targetKey] = foundValue;
  }
  return normalized;
}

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
    if (date)  data = data.filter(r => parseSafeDate(r.date) === date);
    if (month) data = data.filter(r => parseSafeDate(r.date).slice(0,7) === month);
    if (year)  data = data.filter(r => parseSafeDate(r.date).slice(0,4) === year);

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
      const norm = normalizeImportRow(row);
      if (!norm.date || !norm.stockname) return;
      const calc = calculateEntry({
        date: norm.date,
        time: norm.time || '00:00',
        stockName: norm.stockname,
        stockRate: norm.stockrate || 0,
        sellingRate: norm.sellingrate || 0,
        quantity: norm.quantity || 0,
        salary: norm.salary || 0,
        diesel: norm.diesel || 0,
        ebBill: norm.ebbill || 0,
        snacks: norm.snacks || 0,
        vehicle: norm.vehicle || 0,
        other: norm.other || 0,
        otherDesc: norm.otherdesc || '',
        notes: norm.notes || '',
      });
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
    if (month) data = data.filter(r => parseSafeDate(r.date).slice(0,7) === month);
    if (year)  data = data.filter(r => parseSafeDate(r.date).slice(0,4) === year);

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
