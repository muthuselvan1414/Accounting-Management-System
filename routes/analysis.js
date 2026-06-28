/**
 * Analysis Routes — Aggregated chart data
 */
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { getAllAccounts, getSettings } = require('../utils/excel');
const PDFDoc  = require('pdfkit');

router.get('/data', requireAuth, (req, res) => {
  try {
    const { from='', to='' } = req.query;
    let all = getAllAccounts();
    if (from) all = all.filter(r => (r.date||'') >= from);
    if (to)   all = all.filter(r => (r.date||'') <= to);

    const sum  = (arr, k) => +arr.reduce((a,b)=>a+(parseFloat(b[k])||0),0).toFixed(2);
    const grp  = (arr, keyFn) => arr.reduce((m,r)=>{ const k=keyFn(r); if(!m[k])m[k]=[]; m[k].push(r); return m; }, {});

    // Daily sales (last 30)
    const byDay   = grp(all, r=>(r.date||'').slice(0,10));
    const days    = Object.keys(byDay).sort().slice(-30);
    const dailySales   = { labels: days, data: days.map(d=>sum(byDay[d],'income')) };
    const dailyProfit  = { labels: days, data: days.map(d=>sum(byDay[d],'profit')) };

    // Monthly sales/profit
    const byMonth  = grp(all, r=>(r.date||'').slice(0,7));
    const months   = Object.keys(byMonth).sort();
    const monthlySales  = { labels: months, data: months.map(m=>sum(byMonth[m],'income')) };
    const monthlyProfit = { labels: months, data: months.map(m=>sum(byMonth[m],'profit')) };
    const monthlyExpense= { labels: months, data: months.map(m=>sum(byMonth[m],'totalExpense')) };

    // Stock-wise sales
    const byStock = grp(all, r=>r.stockName||'Unknown');
    const stockNames = Object.keys(byStock);
    const stockSales  = { labels: stockNames, data: stockNames.map(s=>sum(byStock[s],'income')) };
    const stockQty    = { labels: stockNames, data: stockNames.map(s=>sum(byStock[s],'quantity')) };
    // Top 5
    const topStocks = stockNames
      .map(s=>({ name:s, income:sum(byStock[s],'income') }))
      .sort((a,b)=>b.income-a.income).slice(0,5);

    // Expense breakdown (all filtered)
    const expBreakdown = {
      labels: ['Stock Cost','Salary','Diesel','EB Bill','Snacks','Vehicle','Other'],
      data: [
        sum(all,'stockCost'), sum(all,'salary'), sum(all,'diesel'),
        sum(all,'ebBill'), sum(all,'snacks'), sum(all,'vehicle'), sum(all,'other')
      ]
    };

    res.json({
      success: true,
      dailySales, dailyProfit,
      monthlySales, monthlyProfit, monthlyExpense,
      stockSales, stockQty,
      topStocks,
      expBreakdown,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

// ADDED: Export Stock Sold to Excel
router.get('/export/stock-sold', requireAuth, async (req, res) => {
  try {
    const records = getAllAccounts();
    const { from, to } = req.query;

    let filtered = records;
    if (from || to) {
      filtered = records.filter(r => {
        if(!r.date) return false;
        const d = r.date.split('T')[0];
        if(from && d < from) return false;
        if(to && d > to) return false;
        return true;
      });
    }

    const stockMap = {};
    filtered.forEach(r => {
      const s = r.stockName;
      if (!s) return;
      if (!stockMap[s]) stockMap[s] = { qty: 0, income: 0 };
      stockMap[s].qty += Number(r.quantity) || 0;
      stockMap[s].income += Number(r.income) || 0;
    });

    const combined = Object.keys(stockMap).map(s => ({
      'Stock Name': s,
      'Total Quantity Sold': stockMap[s].qty,
      'Total Income': stockMap[s].income
    })).sort((a, b) => b['Total Quantity Sold'] - a['Total Quantity Sold']);

    if (combined.length === 0) {
      combined.push({ 'Stock Name': 'No data', 'Total Quantity Sold': 0, 'Total Income': 0 });
    }

    const xlsx = require('xlsx');
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(combined);
    
    // Auto-size columns
    ws['!cols'] = [{wch: 30}, {wch: 20}, {wch: 20}];
    
    xlsx.utils.book_append_sheet(wb, ws, 'Stock Sold');
    
    const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    let filename = 'Stock_Sold';
    if (from && to) filename += `_${from}_to_${to}`;
    else if (from) filename += `_since_${from}`;
    else if (to) filename += `_until_${to}`;
    else filename += '_All_Time';

    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch(e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ADDED: Export Stock Sold to PDF
router.get('/export/stock-sold-pdf', requireAuth, async (req, res) => {
  try {
    const records = getAllAccounts();
    const { from, to } = req.query;

    let filtered = records;
    if (from || to) {
      filtered = records.filter(r => {
        if(!r.date) return false;
        const d = r.date.split('T')[0];
        if(from && d < from) return false;
        if(to && d > to) return false;
        return true;
      });
    }

    const stockMap = {};
    filtered.forEach(r => {
      const s = r.stockName;
      if (!s) return;
      if (!stockMap[s]) stockMap[s] = { qty: 0, income: 0 };
      stockMap[s].qty += Number(r.quantity) || 0;
      stockMap[s].income += Number(r.income) || 0;
    });

    const combined = Object.keys(stockMap).map(s => ({
      'Stock Name': s,
      'Total Quantity Sold': stockMap[s].qty,
      'Total Income': stockMap[s].income
    })).sort((a, b) => b['Total Quantity Sold'] - a['Total Quantity Sold']);

    if (combined.length === 0) {
      combined.push({ 'Stock Name': 'No data', 'Total Quantity Sold': 0, 'Total Income': 0 });
    }

    let period = 'All Time';
    if (from && to) period = `${from} to ${to}`;
    else if (from) period = `Since ${from}`;
    else if (to) period = `Until ${to}`;

    let filename = 'Stock_Sold';
    if (from && to) filename += `_${from}_to_${to}`;
    else if (from) filename += `_since_${from}`;
    else if (to) filename += `_until_${to}`;
    else filename += '_All_Time';

    res.set({ 
      'Content-Type': 'application/pdf', 
      'Content-Disposition': `attachment; filename="${filename}.pdf"` 
    });

    const doc = new PDFDoc({ margin: 50, size: 'A4' });
    doc.pipe(res);

    const settings = getSettings();
    const cur = settings.currencySymbol || '₹';

    // Header
    doc.fontSize(22).font('Helvetica-Bold').text(settings.companyName || 'My Business', { align: 'center' });
    doc.fontSize(14).font('Helvetica').text(`Stock Sold Breakdown — ${period}`, { align: 'center' });
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Table Header
    const tableTop = doc.y;
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('#', 50, tableTop, { width: 30 });
    doc.text('Stock Name', 90, tableTop, { width: 220 });
    doc.text('Total Quantity Sold', 310, tableTop, { width: 110, align: 'right' });
    doc.text('Total Income', 430, tableTop, { width: 115, align: 'right' });

    doc.moveTo(50, tableTop + 15).lineTo(545, tableTop + 15).stroke();
    doc.y = tableTop + 20;

    let totalQty = 0;
    let totalIncome = 0;

    // Table Rows
    doc.font('Helvetica');
    combined.forEach((s, idx) => {
      totalQty += s['Total Quantity Sold'];
      totalIncome += s['Total Income'];

      if (doc.y > 750) {
        doc.addPage();
        // redraw header
        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('#', 50, 50, { width: 30 });
        doc.text('Stock Name', 90, 50, { width: 220 });
        doc.text('Total Quantity Sold', 310, 50, { width: 110, align: 'right' });
        doc.text('Total Income', 430, 50, { width: 115, align: 'right' });
        doc.moveTo(50, 65).lineTo(545, 65).stroke();
        doc.y = 70;
        doc.font('Helvetica');
      }

      const rowY = doc.y;
      doc.text(String(idx + 1), 50, rowY, { width: 30 });
      doc.text(s['Stock Name'], 90, rowY, { width: 220 });
      doc.text(String(s['Total Quantity Sold']), 310, rowY, { width: 110, align: 'right' });
      doc.text(`${cur} ${s['Total Income'].toLocaleString()}`, 430, rowY, { width: 115, align: 'right' });
      doc.y = rowY + 18;
    });

    // Total Row
    if (doc.y > 740) {
      doc.addPage();
      doc.y = 50;
    }
    doc.moveDown(0.5);
    const finalY = doc.y;
    doc.moveTo(50, finalY).lineTo(545, finalY).stroke();
    doc.y = finalY + 5;
    doc.font('Helvetica-Bold');
    doc.text('Total:', 90, doc.y, { width: 220 });
    doc.text(String(totalQty), 310, doc.y, { width: 110, align: 'right' });
    doc.text(`${cur} ${totalIncome.toLocaleString()}`, 430, doc.y, { width: 115, align: 'right' });

    doc.moveDown(2);
    doc.fontSize(9).fillColor('#888').text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
    doc.end();
  } catch(e) {
    console.error(e);
    if (!res.headersSent) res.status(500).json({ success: false, message: e.message });
  }
});

