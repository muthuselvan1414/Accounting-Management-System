/**
 * Reports Logic
 */

async function loadReport() {
  const m = document.getElementById('reportMonth').value;
  if(!m) return showToast('Please select a month', 'warning');
  
  const btn = document.querySelector('button[onclick="loadReport()"]');
  setLoading(btn, true);

  try {
    const res = await api(`/api/reports/summary?month=${m}`);
    const s = res.summary;
    setCurrency(res.currency);
    
    document.getElementById('reportPlaceholder').style.display = 'none';
    document.getElementById('reportContent').style.display = 'block';
    
    // Header
    document.getElementById('reportTitle').textContent = `Monthly Report`;
    document.getElementById('reportSubtitle').textContent = `${res.companyName} | ${res.period}`;

    // Summary KPIs
    document.getElementById('rRevenue').textContent = fmt(s.totalRevenue);
    document.getElementById('rExpense').textContent = fmt(s.totalExpense);
    document.getElementById('rProfit').textContent = fmt(s.totalProfit);
    document.getElementById('rProfit').className = 'val ' + (s.totalProfit>=0?'pos':'neg');
    document.getElementById('rStock').textContent = s.totalStockSold;
    document.getElementById('rEntries').textContent = s.entries;

    // Breakdown
    const b = s.breakdown;
    document.getElementById('breakdownTbl').innerHTML = `
      <tr><td>Stock Cost</td><td>${fmt(b.stockCost)}</td></tr>
      <tr><td>Employee Salary</td><td>${fmt(b.salary)}</td></tr>
      <tr><td>Diesel Expense</td><td>${fmt(b.diesel)}</td></tr>
      <tr><td>EB Bill</td><td>${fmt(b.ebBill)}</td></tr>
      <tr><td>Snacks Bill</td><td>${fmt(b.snacks)}</td></tr>
      <tr><td>Vehicle Maintenance</td><td>${fmt(b.vehicle)}</td></tr>
      <tr><td>Other Charges</td><td>${fmt(b.other)}</td></tr>
    `;

    // Table
    const t = document.getElementById('reportTbl');
    if(res.rows.length === 0) {
      t.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">No entries found for this month.</td></tr>`;
    } else {
      t.innerHTML = res.rows.map(r => `
        <tr>
          <td>${r.date}</td>
          <td style="font-weight:600">${r.stockName}</td>
          <td>${r.quantity}</td>
          <td class="pos">${fmt(r.income)}</td>
          <td class="neg">${fmt(r.totalExpense)}</td>
          <td class="${r.profit>=0?'pos':'neg'}">${fmt(r.profit)}</td>
        </tr>
      `).join('');
    }
  } catch(e) {
    showToast(e.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

document.getElementById('dlExcel').addEventListener('click', () => {
  const m = document.getElementById('reportMonth').value;
  window.open(`/api/reports/export/excel?month=${m}`, '_blank');
});

document.getElementById('dlPDF').addEventListener('click', () => {
  const m = document.getElementById('reportMonth').value;
  window.open(`/api/reports/export/pdf?month=${m}`, '_blank');
});

document.addEventListener('DOMContentLoaded', () => {
  // default to current month
  document.getElementById('reportMonth').value = new Date().toISOString().slice(0,7);
});
