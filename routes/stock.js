/**
 * Stock Master Routes — Full CRUD for stock items
 */
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { getAllStock, addStock, updateStock, deleteStock } = require('../utils/excel');

// GET /api/stock/list
router.get('/list', requireAuth, (req, res) => {
  try {
    const { search = '' } = req.query;
    let data = getAllStock();
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(s => (s.stockName||'').toLowerCase().includes(q));
    }
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/stock/add
router.post('/add', requireAuth, (req, res) => {
  try {
    const { stockName, purchaseRate } = req.body;
    if (!stockName || purchaseRate === undefined)
      return res.status(400).json({ success: false, message: 'stockName and purchaseRate are required.' });

    // Check duplicate
    const existing = getAllStock().find(s => s.stockName.toLowerCase() === stockName.toLowerCase());
    if (existing)
      return res.status(400).json({ success: false, message: 'Stock with this name already exists.' });

    const item = addStock({ stockName: stockName.trim(), purchaseRate });
    res.status(201).json({ success: true, message: 'Stock added.', data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/stock/update/:id
router.put('/update/:id', requireAuth, (req, res) => {
  try {
    const { id } = req.params;
    const { stockName, purchaseRate } = req.body;
    const updated = updateStock(id, {
      ...(stockName    && { stockName: stockName.trim() }),
      ...(purchaseRate !== undefined && { purchaseRate: parseFloat(purchaseRate) }),
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Stock not found.' });
    res.json({ success: true, message: 'Stock updated.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/stock/delete/:id
router.delete('/delete/:id', requireAuth, (req, res) => {
  try {
    const deleted = deleteStock(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Stock not found.' });
    res.json({ success: true, message: 'Stock deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
