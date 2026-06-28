/**
 * Reports Routes — Monthly summary, Excel export, PDF export
 */
const express = require('express');
const router  = express.Router();
const XLSX    = require('xlsx');
const PDFDoc  = require('pdfkit');
const { requireAuth } = require('../middleware/auth');
const { getAllAccounts, getSettings } = require('../utils/excel');

// GET /api/reports/summary?month=YYYY-MM
router.get('/summary', requireAuth, (req, res) => {
  try {
    const { month='', year='' } = req.query;
    let data = getAllAccounts();
    if (month) data = data.filter(r => (r.date||'').slice(0,7) === month);
    else if (year) data = data.filter(r => (r.date||'').slice(0,4) === year);
    else {
      const m = new Date().toISOString().slice(0,7);
      data = data.filter(r => (r.date||'').slice(0,7) === m);
    }

    const sum = k => +data.reduce((a,b)=>a+(parseFloat(b[k])||0),0).toFixed(2);
    const settings = getSettings();

    res.json({
      success: true,
      period: month || year,
      currency: settings.currencySymbol || '₹',
      companyName: settings.companyName || 'My Business',
      summary: {
        totalRevenue  : sum('income'),
        totalExpense  : sum('totalExpense'),
        totalProfit   : sum('profit'),
        totalStockSold: sum('quantity'),
        entries       : data.length,
        breakdown: {
          stockCost: sum('stockCost'), salary: sum('salary'),
          diesel: sum('diesel'), ebBill: sum('ebBill'),
          snacks: sum('snacks'), vehicle: sum('vehicle'), other: sum('other'),
        }
      },
      rows: data
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/reports/export/excel
router.get('/export/excel', requireAuth, (req, res) => {
  try {
    const { month='', year='' } = req.query;
    let data = getAllAccounts();
    if (month) data = data.filter(r => (r.date||'').slice(0,7) === month);
    else if (year) data = data.filter(r => (r.date||'').slice(0,4) === year);

    const sum = k => +data.reduce((a,b)=>a+(parseFloat(b[k])||0),0).toFixed(2);
    const settings = getSettings();

    const wb  = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws1, 'Records');

    const summaryData = [
      { Metric: 'Company',       Value: settings.companyName||'My Business' },
      { Metric: 'Period',        Value: month||year||'All' },
      { Metric: 'Total Revenue', Value: sum('income') },
      { Metric: 'Total Expense', Value: sum('totalExpense') },
      { Metric: 'Total Profit',  Value: sum('profit') },
      { Metric: 'Stock Sold',    Value: sum('quantity') },
      { Metric: 'Total Entries', Value: data.length },
    ];
    const ws2 = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws2, 'Summary');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="report-${month||year||'all'}.xlsx"` });
    res.send(buf);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/reports/export/pdf
router.get('/export/pdf', requireAuth, (req, res) => {
  try {
    const { month='', year='' } = req.query;
    let data = getAllAccounts();
    if (month) data = data.filter(r => (r.date||'').slice(0,7) === month);
    else if (year) data = data.filter(r => (r.date||'').slice(0,4) === year);

    const sum = k => +data.reduce((a,b)=>a+(parseFloat(b[k])||0),0).toFixed(2);
    const settings = getSettings();
    const cur = settings.currencySymbol || '₹';
    const period = month || year || 'All Time';

    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="report-${period}.pdf"` });

    const doc = new PDFDoc({ margin: 50, size: 'A4' });
    doc.pipe(res);

    // Header
    doc.fontSize(22).font('Helvetica-Bold').text(settings.companyName||'My Business', { align: 'center' });
    doc.fontSize(14).font('Helvetica').text(`Monthly Report — ${period}`, { align: 'center' });
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Summary table
    const rows = [
      ['Total Revenue', `${cur} ${sum('income').toLocaleString()}`],
      ['Total Expense', `${cur} ${sum('totalExpense').toLocaleString()}`],
      ['Total Profit',  `${cur} ${sum('profit').toLocaleString()}`],
      ['Stock Sold',    `${sum('quantity')} units`],
      ['Total Entries', `${data.length}`],
    ];
    doc.fontSize(12).font('Helvetica-Bold').text('Summary', { underline: true });
    doc.moveDown(0.5);
    rows.forEach(([k,v]) => {
      doc.font('Helvetica-Bold').text(k + ':', { continued: true, width: 200 });
      doc.font('Helvetica').text('  ' + v);
    });

    doc.moveDown();
    doc.font('Helvetica-Bold').text('Expense Breakdown', { underline: true });
    doc.moveDown(0.5);
    const exp = [
      ['Stock Cost', sum('stockCost')], ['Salary', sum('salary')],
      ['Diesel', sum('diesel')], ['EB Bill', sum('ebBill')],
      ['Snacks', sum('snacks')], ['Vehicle Maintenance', sum('vehicle')],
      ['Other Charges', sum('other')],
    ];
    exp.forEach(([k,v]) => {
      doc.font('Helvetica').text(`  ${k}: ${cur} ${v.toLocaleString()}`);
    });

    // Entries
    doc.moveDown();
    doc.addPage();
    doc.fontSize(13).font('Helvetica-Bold').text('Daily Entries', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica');
    data.slice(0,100).forEach((r,i) => {
      doc.text(`${i+1}. ${r.date} | ${r.stockName} | Qty:${r.quantity} | Income:${cur}${r.income} | Expense:${cur}${r.totalExpense} | Profit:${cur}${r.profit}`, { lineGap: 3 });
    });
    if (data.length > 100) doc.text(`... and ${data.length-100} more entries.`);

    doc.moveDown();
    doc.fontSize(9).fillColor('#888').text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
    doc.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
