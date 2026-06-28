/**
 * Accounting Routes — Add daily accounting entry
 */
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { addAccount } = require('../utils/excel');
const { calculateEntry } = require('../utils/calculations');

// POST /api/accounting/entry
router.post('/entry', requireAuth, (req, res) => {
  try {
    const body = req.body;
    const required = ['date','time','stockName','stockRate','sellingRate','quantity'];
    for (const f of required) {
      if (body[f] === undefined || body[f] === '')
        return res.status(400).json({ success: false, message: `Field '${f}' is required.` });
    }

    const calculated = calculateEntry({
      date        : body.date,
      time        : body.time,
      stockName   : body.stockName,
      stockRate   : parseFloat(body.stockRate)   || 0,
      sellingRate : parseFloat(body.sellingRate)  || 0,
      quantity    : parseFloat(body.quantity)     || 0,
      salary      : parseFloat(body.salary)       || 0,
      diesel      : parseFloat(body.diesel)       || 0,
      ebBill      : parseFloat(body.ebBill)       || 0,
      snacks      : parseFloat(body.snacks)       || 0,
      vehicle     : parseFloat(body.vehicle)      || 0,
      other       : parseFloat(body.other)        || 0,
      otherDesc   : body.otherDesc   || '',
      notes       : body.notes       || '',
      createdAt   : new Date().toISOString(),
    });

    const saved = addAccount(calculated);
    res.status(201).json({ success: true, message: 'Entry saved successfully.', data: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
