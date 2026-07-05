/**
 * Dashboard Logic
 */

let chartProf = null;
let chartExp  = null;

async function loadDashboard() {
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const sumRes = await api('/api/dashboard/summary');
    const d = sumRes.today, m = sumRes.monthly, t = sumRes.total;
    
    document.getElementById('companyName').textContent = sumRes.companyName;

    // Update KPI values
    const kpi = (id, val, prefix=true) => document.getElementById(id).textContent = prefix ? fmt(val) : val;
    kpi('kpiTodayProfit', d.profit);
    kpi('kpiMonthProfit', m.profit);
    kpi('kpiTotalSales', t.sales);
    kpi('kpiStockSold', t.stockSold, false);
    kpi('kpiSalary', d.salary);
    kpi('kpiDiesel', d.diesel);
    kpi('kpiEB', d.ebBill);
    kpi('kpiMonthSales', m.sales);

    // Recent entries
    const recRes = await api('/api/dashboard/recent');
    const tbody = document.getElementById('recentTbl');
    if(recRes.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">No entries yet.</td></tr>`;
    } else {
      tbody.innerHTML = recRes.data.map(r => `
        <tr>
          <td>${safeDateStr(r.date)}</td>
          <td>${r.stockName}</td>
          <td>${r.quantity}</td>
          <td class="pos">${fmt(r.income)}</td>
          <td class="neg">${fmt(r.totalExpense)}</td>
          <td class="${r.profit>=0?'pos':'neg'}">${fmt(r.profit)}</td>
        </tr>
      `).join('');
    }

    // Charts
    const chRes = await api('/api/dashboard/charts');
    
    Chart.defaults.color = 'var(--text-muted)';
    Chart.defaults.font.family = 'Inter';

    if(chartProf) chartProf.destroy();
    chartProf = new Chart(document.getElementById('chartProfit'), {
      type: 'line',
      data: {
        labels: chRes.dailyProfit.labels,
        datasets: [{
          label: 'Profit',
          data: chRes.dailyProfit.data,
          borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)',
          borderWidth: 2, fill: true, tension: 0.4
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend:{display:false} } }
    });

    if(chartExp) chartExp.destroy();
    chartExp = new Chart(document.getElementById('chartExp'), {
      type: 'doughnut',
      data: {
        labels: chRes.expBreakdown.labels,
        datasets: [{
          data: chRes.expBreakdown.data,
          backgroundColor: ['#6366f1','#8b5cf6','#10b981','#f59e0b','#ef4444','#06b6d4','#64748b'],
          borderWidth: 0
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position:'right' } } }
    });

  } catch(e) {
    showToast(e.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
  setInterval(loadDashboard, 30000); // Auto-refresh every 30s
});
