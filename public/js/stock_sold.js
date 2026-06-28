/**
 * Stock Sold Logic
 */

async function loadStockSold() {
  const t = document.getElementById('stockSoldTbl');
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const from = document.getElementById('fromDate').value;
    const to = document.getElementById('toDate').value;
    
    let periodStr = "All Time";
    if (from && to) periodStr = `${from} to ${to}`;
    else if (from) periodStr = `Since ${from}`;
    else if (to) periodStr = `Until ${to}`;
    document.getElementById('periodText').textContent = periodStr;

    t.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>`;

    // We can reuse the analysis endpoint because it aggregates stock sales and quantity
    const res = await api(`/api/analysis/data?from=${from}&to=${to}`);
    
    const stockNames = res.stockQty.labels;
    const quantities = res.stockQty.data;
    const incomes = res.stockSales.data;

    if(stockNames.length === 0) {
      t.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:40px;color:var(--text-muted)">No stock sales found for this period.</td></tr>`;
      return;
    }
    
    // Combine data into array of objects for easier sorting/mapping
    let combined = [];
    for (let i = 0; i < stockNames.length; i++) {
        combined.push({
            name: stockNames[i],
            qty: quantities[i],
            income: incomes[i]
        });
    }

    // Sort by quantity descending
    combined.sort((a, b) => b.qty - a.qty);
    
    let totalQty = 0;
    let totalInc = 0;

    const rows = combined.map((s, i) => {
      totalQty += s.qty;
      totalInc += s.income;
      return `
      <tr>
        <td>${i+1}</td>
        <td style="font-weight:600">${s.name}</td>
        <td style="color:var(--info);font-weight:600">${s.qty}</td>
        <td class="pos">${fmt(s.income)}</td>
      </tr>
    `}).join('');

    const footer = `
      <tr style="background:var(--bg-surface)">
        <td colspan="2" style="text-align:right;font-weight:700">Total:</td>
        <td style="font-weight:700;color:var(--info)">${totalQty}</td>
        <td style="font-weight:700" class="pos">${fmt(totalInc)}</td>
      </tr>
    `;

    t.innerHTML = rows + footer;
  } catch(e) {
    t.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--danger)">${e.message}</td></tr>`;
  }
}

function clearDates() {
  document.getElementById('fromDate').value = '';
  document.getElementById('toDate').value = '';
  loadStockSold();
}

document.getElementById('dlExcelBtn').addEventListener('click', () => {
  const from = document.getElementById('fromDate').value;
  const to = document.getElementById('toDate').value;
  window.open(`/api/analysis/export/stock-sold?from=${from}&to=${to}`, '_blank');
});

document.getElementById('dlPDFBtn').addEventListener('click', () => {
  const from = document.getElementById('fromDate').value;
  const to = document.getElementById('toDate').value;
  window.open(`/api/analysis/export/stock-sold-pdf?from=${from}&to=${to}`, '_blank');
});

document.addEventListener('DOMContentLoaded', loadStockSold);
