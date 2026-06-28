/**
 * Dashboard Routes — KPI summary, recent entries, chart data
 */
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { getAllAccounts, getSettings } = require('../utils/excel');

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function monthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}

// GET /api/dashboard/summary
router.get('/summary', requireAuth, (req, res) => {
  try {
    const all   = getAllAccounts();
    const today = todayStr();
    const month = monthStr();
    const settings = getSettings();

    const todayRows  = all.filter(r => (r.date||'').slice(0,10) === today);
    const monthRows  = all.filter(r => (r.date||'').slice(0,7) === month);

    const sum = (arr, key) => arr.reduce((a,b) => a + (parseFloat(b[key])||0), 0);

    res.json({
      success: true,
      currency: settings.currencySymbol || '₹',
      companyName: settings.companyName || 'My Business',
      today: {
        profit      : +sum(todayRows,'profit').toFixed(2),
        sales       : +sum(todayRows,'income').toFixed(2),
        stockSold   : +sum(todayRows,'quantity').toFixed(2),
        diesel      : +sum(todayRows,'diesel').toFixed(2),
        ebBill      : +sum(todayRows,'ebBill').toFixed(2),
        salary      : +sum(todayRows,'salary').toFixed(2),
      },
      monthly: {
        profit      : +sum(monthRows,'profit').toFixed(2),
        sales       : +sum(monthRows,'income').toFixed(2),
        stockSold   : +sum(monthRows,'quantity').toFixed(2),
        expense     : +sum(monthRows,'totalExpense').toFixed(2),
      },
      total: {
        sales       : +sum(all,'income').toFixed(2),
        stockSold   : +sum(all,'quantity').toFixed(2),
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/dashboard/recent
router.get('/recent', requireAuth, (req, res) => {
  try {
    const all    = getAllAccounts();
    const recent = all.slice(-10).reverse();
    res.json({ success: true, data: recent });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/dashboard/charts
router.get('/charts', requireAuth, (req, res) => {
  try {
    const all = getAllAccounts();

    // Last 7 days daily profit
    const dailyMap = {};
    all.forEach(r => {
      const d = (r.date||'').slice(0,10);
      if (!dailyMap[d]) dailyMap[d] = 0;
      dailyMap[d] += parseFloat(r.profit)||0;
    });
    const sortedDays = Object.keys(dailyMap).sort().slice(-7);
    const dailyProfit = { labels: sortedDays, data: sortedDays.map(d => +dailyMap[d].toFixed(2)) };

    // Expense breakdown (current month)
    const month = monthStr();
    const monthRows = all.filter(r => (r.date||'').slice(0,7) === month);
    const expBreakdown = {
      labels: ['Stock Cost','Salary','Diesel','EB Bill','Snacks','Vehicle','Other'],
      data: [
        +monthRows.reduce((a,b)=>a+(parseFloat(b.stockCost)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.salary)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.diesel)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.ebBill)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.snacks)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.vehicle)||0),0).toFixed(2),
        +monthRows.reduce((a,b)=>a+(parseFloat(b.other)||0),0).toFixed(2),
      ]
    };

    res.json({ success: true, dailyProfit, expBreakdown });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
