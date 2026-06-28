/**
 * Analysis Logic
 */

let charts = {};

async function loadAnalysis() {
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const from = document.getElementById('fromDate').value;
    const to = document.getElementById('toDate').value;
    const res = await api(`/api/analysis/data?from=${from}&to=${to}`);
    
    Chart.defaults.color = 'var(--text-muted)';
    Chart.defaults.font.family = 'Inter';
    
    const destroy = id => { if(charts[id]) charts[id].destroy(); }
    
    // Daily Sales
    destroy('chartDailySales');
    charts['chartDailySales'] = new Chart(document.getElementById('chartDailySales'), {
      type: 'bar',
      data: { labels: res.dailySales.labels, datasets: [{ label:'Sales', data:res.dailySales.data, backgroundColor:'#3b82f6', borderRadius:4 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Daily Profit
    destroy('chartDailyProfit');
    charts['chartDailyProfit'] = new Chart(document.getElementById('chartDailyProfit'), {
      type: 'line',
      data: { labels: res.dailyProfit.labels, datasets: [{ label:'Profit', data:res.dailyProfit.data, borderColor:'#10b981', backgroundColor:'rgba(16,185,129,0.1)', fill:true, tension:0.4 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Monthly Sales
    destroy('chartMonthlySales');
    charts['chartMonthlySales'] = new Chart(document.getElementById('chartMonthlySales'), {
      type: 'bar',
      data: { labels: res.monthlySales.labels, datasets: [{ label:'Sales', data:res.monthlySales.data, backgroundColor:'#f97316', borderRadius:4 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Monthly Profit
    destroy('chartMonthlyProfit');
    charts['chartMonthlyProfit'] = new Chart(document.getElementById('chartMonthlyProfit'), {
      type: 'line',
      data: { labels: res.monthlyProfit.labels, datasets: [{ label:'Profit', data:res.monthlyProfit.data, borderColor:'#8b5cf6', backgroundColor:'rgba(139,92,246,0.1)', fill:true, tension:0.4 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Monthly Comparison
    destroy('chartComparison');
    charts['chartComparison'] = new Chart(document.getElementById('chartComparison'), {
      type: 'bar',
      data: {
        labels: res.monthlySales.labels,
        datasets: [
          { label:'Sales', data:res.monthlySales.data, backgroundColor:'#3b82f6' },
          { label:'Expense', data:res.monthlyExpense.data, backgroundColor:'#ef4444' },
          { label:'Profit', data:res.monthlyProfit.data, backgroundColor:'#10b981' }
        ]
      },
      options: { responsive:true, maintainAspectRatio:false }
    });

    // Stock-wise Sales
    destroy('chartStockSales');
    charts['chartStockSales'] = new Chart(document.getElementById('chartStockSales'), {
      type: 'bar',
      data: { labels: res.stockSales.labels, datasets: [{ label:'Sales', data:res.stockSales.data, backgroundColor:'#6366f1', borderRadius:4 }] },
      options: { indexAxis:'y', responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Expense Breakdown
    destroy('chartExpense');
    charts['chartExpense'] = new Chart(document.getElementById('chartExpense'), {
      type: 'doughnut',
      data: { labels: res.expBreakdown.labels, datasets: [{ data:res.expBreakdown.data, backgroundColor:['#6366f1','#8b5cf6','#10b981','#f59e0b','#ef4444','#06b6d4','#64748b'], borderWidth:0 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'right'}} }
    });

    // Top Stocks
    destroy('chartTopStocks');
    charts['chartTopStocks'] = new Chart(document.getElementById('chartTopStocks'), {
      type: 'bar',
      data: { labels: res.topStocks.map(s=>s.name), datasets: [{ label:'Income', data:res.topStocks.map(s=>s.income), backgroundColor:'#f59e0b', borderRadius:4 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });

    // Stock Qty Sold
    destroy('chartStockQty');
    charts['chartStockQty'] = new Chart(document.getElementById('chartStockQty'), {
      type: 'pie',
      data: { labels: res.stockQty.labels, datasets: [{ data:res.stockQty.data, backgroundColor:['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#14b8a6'], borderWidth:0 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'right'}} }
    });

  } catch(e) { showToast(e.message, 'error'); }
}

function clearDates() {
  document.getElementById('fromDate').value = '';
  document.getElementById('toDate').value = '';
  loadAnalysis();
}

document.addEventListener('DOMContentLoaded', loadAnalysis);
