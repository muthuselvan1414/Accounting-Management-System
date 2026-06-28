/**
 * Accounting Logic
 */

let stockList = [];

async function loadStock() {
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const res = await api('/api/stock/list');
    stockList = res.data;
    const sel = document.getElementById('fStock');
    sel.innerHTML = '<option value="">Select stock...</option>' + stockList.map(s => `<option value="${s.stockName}">${s.stockName}</option>`).join('');
  } catch(e) { showToast(e.message, 'error'); }
}

function calculate() {
  const n = v => parseFloat(v) || 0;
  
  const sr = n(document.getElementById('fSellingRate').value);
  const qt = n(document.getElementById('fQty').value);
  
  // get stock rate from selected stock
  const selStock = document.getElementById('fStock').value;
  const stockObj = stockList.find(s => s.stockName === selStock);
  const sRate = stockObj ? parseFloat(stockObj.purchaseRate) : 0;
  
  document.getElementById('fStockRate').textContent = fmt(sRate);

  const inc = sr * qt;
  const stCost = sRate * qt;
  const exp = stCost 
            + n(document.getElementById('fSalary').value)
            + n(document.getElementById('fDiesel').value)
            + n(document.getElementById('fEB').value)
            + n(document.getElementById('fSnacks').value)
            + n(document.getElementById('fVehicle').value)
            + n(document.getElementById('fOther').value);
            
  const prof = inc - exp;

  document.getElementById('calcIncome').textContent = fmt(inc);
  document.getElementById('calcExpense').textContent = fmt(exp);
  document.getElementById('calcProfit').textContent = fmt(prof);
  document.getElementById('calcProfit').className = 'val ' + (prof>=0 ? 'pos' : 'neg');
}

function resetForm() {
  document.getElementById('accountingForm').reset();
  const d = new Date();
  document.getElementById('fDate').value = d.toISOString().slice(0,10);
  document.getElementById('fTime').value = String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  calculate();
}

document.getElementById('accountingForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('saveBtn');
  setLoading(btn, true, 'Saving...');
  
  const selStock = document.getElementById('fStock').value;
  const stockObj = stockList.find(s => s.stockName === selStock);
  const sRate = stockObj ? parseFloat(stockObj.purchaseRate) : 0;

  const data = {
    date: document.getElementById('fDate').value,
    time: document.getElementById('fTime').value,
    stockName: selStock,
    stockRate: sRate,
    sellingRate: document.getElementById('fSellingRate').value,
    quantity: document.getElementById('fQty').value,
    salary: document.getElementById('fSalary').value,
    diesel: document.getElementById('fDiesel').value,
    ebBill: document.getElementById('fEB').value,
    snacks: document.getElementById('fSnacks').value,
    vehicle: document.getElementById('fVehicle').value,
    other: document.getElementById('fOther').value,
    otherDesc: document.getElementById('fOtherDesc').value,
    notes: document.getElementById('fNotes').value
  };

  try {
    await api('/api/accounting/entry', { method: 'POST', body: JSON.stringify(data) });
    showToast('Entry saved successfully', 'success');
    resetForm();
  } catch(err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
});

const inputs = ['fStock','fSellingRate','fQty','fSalary','fDiesel','fEB','fSnacks','fVehicle','fOther'];
inputs.forEach(id => document.getElementById(id).addEventListener('input', calculate));

document.addEventListener('DOMContentLoaded', () => {
  loadStock();
  resetForm();
});
