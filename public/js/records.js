/**
 * Records Logic
 */
let currentPage = 1;

async function loadRecords() {
  const t = document.getElementById('recordsTbl');
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const q = new URLSearchParams({
      page: currentPage, limit: 20,
      search: document.getElementById('searchInput').value,
      date: document.getElementById('filterDate').value,
      month: document.getElementById('filterMonth').value,
      year: document.getElementById('filterYear').value
    });

    t.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>`;
    
    const res = await api(`/api/records?${q.toString()}`);
    
    document.getElementById('recordsInfo').textContent = `Showing ${res.data.length} of ${res.pagination.total} records`;
    renderPagination(res.pagination);

    if(res.data.length === 0) {
      t.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--text-muted)">No records found.</td></tr>`;
      return;
    }
    
    t.innerHTML = res.data.map(r => `
      <tr>
        <td>${safeDateStr(r.date)}</td>
        <td>${r.time||''}</td>
        <td style="font-weight:600">${r.stockName}</td>
        <td>${r.quantity}</td>
        <td class="pos">${fmt(r.income)}</td>
        <td class="neg">${fmt(r.totalExpense)}</td>
        <td class="${(r.profit||0)>=0?'pos':'neg'}">${fmt(r.profit)}</td>
        <td>
          <button class="icon-btn" onclick="viewRecord('${r.id}')" title="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
          <button class="icon-btn" onclick="editRecord('${r.id}')" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="icon-btn" onclick="delRecord('${r.id}')" title="Delete" style="color:var(--danger)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>
        </td>
      </tr>
    `).join('');
  } catch(e) {
    t.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--danger)">${e.message}</td></tr>`;
  }
}

function renderPagination(p) {
  const c = document.getElementById('pagination');
  if(p.pages <= 1) { c.innerHTML = ''; return; }
  
  let h = `<button class="page-btn" ${p.page===1?'disabled':''} onclick="gotoPage(${p.page-1})">&lt;</button>`;
  for(let i=1; i<=p.pages; i++) {
    if(i===1 || i===p.pages || (i>=p.page-1 && i<=p.page+1)) {
      h += `<button class="page-btn ${i===p.page?'active':''}" onclick="gotoPage(${i})">${i}</button>`;
    } else if(i===p.page-2 || i===p.page+2) {
      h += `<span style="color:var(--text-muted);padding:0 4px">...</span>`;
    }
  }
  h += `<button class="page-btn" ${p.page===p.pages?'disabled':''} onclick="gotoPage(${p.page+1})">&gt;</button>`;
  c.innerHTML = h;
}

function gotoPage(n) { currentPage = n; loadRecords(); }
function clearFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('filterDate').value = '';
  document.getElementById('filterMonth').value = '';
  document.getElementById('filterYear').value = '';
  currentPage = 1; loadRecords();
}

['searchInput','filterDate','filterMonth','filterYear'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    currentPage = 1;
    clearTimeout(window.rTimer);
    window.rTimer = setTimeout(loadRecords, 400);
  });
});

async function viewRecord(id) {
  try {
    const res = await api(`/api/records/${id}`);
    const r = res.data;
    document.getElementById('viewBody').innerHTML = `
      <table class="table-wrap" style="width:100%;font-size:0.9rem">
        <tbody>
          <tr><td style="color:var(--text-muted);width:40%">Date & Time</td><td style="font-weight:600">${safeDateStr(r.date)} ${r.time||''}</td></tr>
          <tr><td style="color:var(--text-muted)">Stock Name</td><td style="font-weight:600">${r.stockName}</td></tr>
          <tr><td style="color:var(--text-muted)">Quantity</td><td>${r.quantity}</td></tr>
          <tr><td style="color:var(--text-muted)">Income</td><td class="pos">${fmt(r.income)}</td></tr>
          <tr><td style="color:var(--text-muted)">Total Expense</td><td class="neg">${fmt(r.totalExpense)}</td></tr>
          <tr><td style="color:var(--text-muted)">Profit</td><td class="${r.profit>=0?'pos':'neg'}">${fmt(r.profit)}</td></tr>
          <tr><td colspan="2" style="background:var(--bg-surface);padding:8px"><strong>Expense Breakdown</strong></td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Stock Cost</td><td>${fmt(r.stockCost)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Salary</td><td>${fmt(r.salary)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Diesel</td><td>${fmt(r.diesel)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">EB Bill</td><td>${fmt(r.ebBill)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Snacks</td><td>${fmt(r.snacks)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Vehicle</td><td>${fmt(r.vehicle)}</td></tr>
          <tr><td style="color:var(--text-muted);padding-left:24px">Other</td><td>${fmt(r.other)} ${r.otherDesc?`(${r.otherDesc})`:''}</td></tr>
          ${r.notes ? `<tr><td style="color:var(--text-muted)">Notes</td><td>${r.notes}</td></tr>` : ''}
        </tbody>
      </table>
    `;
    document.getElementById('viewModal').classList.add('open');
  } catch(e) { showToast(e.message, 'error'); }
}

async function editRecord(id) {
  try {
    const res = await api(`/api/records/${id}`);
    const r = res.data;
    document.getElementById('eId').value = r.id;
    document.getElementById('eDate').value = safeDateStr(r.date);
    document.getElementById('eTime').value = r.time||'';
    document.getElementById('eStock').value = r.stockName;
    document.getElementById('eStockRate').value = r.stockRate||0;
    document.getElementById('eSellingRate').value = r.sellingRate||0;
    document.getElementById('eQty').value = r.quantity||0;
    document.getElementById('eSalary').value = r.salary||0;
    document.getElementById('eDiesel').value = r.diesel||0;
    document.getElementById('eEB').value = r.ebBill||0;
    document.getElementById('eSnacks').value = r.snacks||0;
    document.getElementById('eVehicle').value = r.vehicle||0;
    document.getElementById('eOther').value = r.other||0;
    document.getElementById('eNotes').value = r.notes||'';
    document.getElementById('editModal').classList.add('open');
  } catch(e) { showToast(e.message, 'error'); }
}

async function saveEdit() {
  const id = document.getElementById('eId').value;
  const btn = document.getElementById('saveEditBtn');
  setLoading(btn, true);
  const data = {
    date: document.getElementById('eDate').value,
    time: document.getElementById('eTime').value,
    stockName: document.getElementById('eStock').value,
    stockRate: document.getElementById('eStockRate').value,
    sellingRate: document.getElementById('eSellingRate').value,
    quantity: document.getElementById('eQty').value,
    salary: document.getElementById('eSalary').value,
    diesel: document.getElementById('eDiesel').value,
    ebBill: document.getElementById('eEB').value,
    snacks: document.getElementById('eSnacks').value,
    vehicle: document.getElementById('eVehicle').value,
    other: document.getElementById('eOther').value,
    notes: document.getElementById('eNotes').value
  };
  try {
    await api(`/api/records/update/${id}`, { method:'PUT', body:JSON.stringify(data) });
    showToast('Record updated', 'success');
    document.getElementById('editModal').classList.remove('open');
    loadRecords();
  } catch(e) { showToast(e.message, 'error'); }
  finally { setLoading(btn, false); }
}

async function delRecord(id) {
  if(!await confirmDialog('Delete this record?')) return;
  try {
    await api(`/api/records/delete/${id}`, { method:'DELETE' });
    showToast('Record deleted', 'success');
    loadRecords();
  } catch(e) { showToast(e.message, 'error'); }
}

document.getElementById('exportBtn').addEventListener('click', () => {
  const q = new URLSearchParams({
    month: document.getElementById('filterMonth').value,
    year: document.getElementById('filterYear').value
  }).toString();
  window.open(`/api/records/export?${q}`, '_blank');
});

document.getElementById('importFile').addEventListener('change', async (e) => {
  if(!e.target.files[0]) return;
  const fd = new FormData();
  fd.append('file', e.target.files[0]);
  try {
    const res = await fetch('/api/records/import', { method:'POST', body:fd });
    const data = await res.json();
    if(res.ok) { showToast(data.message, 'success'); loadRecords(); }
    else showToast(data.message, 'error');
  } catch(err) { showToast(err.message, 'error'); }
  e.target.value = '';
});

document.addEventListener('DOMContentLoaded', loadRecords);
