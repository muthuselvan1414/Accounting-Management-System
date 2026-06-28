/**
 * Stock Logic
 */

async function loadStockList() {
  const t = document.getElementById('stockTbl');
  try {
    const sRes = await api('/api/settings');
    setCurrency(sRes.data.currencySymbol);

    const search = document.getElementById('searchInput').value;
    const res = await api(`/api/stock/list?search=${encodeURIComponent(search)}`);
    document.getElementById('stockCount').textContent = `(${res.data.length})`;
    
    if(res.data.length === 0) {
      t.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:40px;color:var(--text-muted)">No stocks found.</td></tr>`;
      return;
    }
    
    t.innerHTML = res.data.map((s, i) => `
      <tr>
        <td>${i+1}</td>
        <td style="font-weight:600">${s.stockName}</td>
        <td>${fmt(s.purchaseRate)}</td>
        <td>${(s.createdAt||'').slice(0,10)}</td>
        <td>
          <button class="btn btn-sm btn-secondary" onclick="editStock('${s.id}','${s.stockName}',${s.purchaseRate})">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteStock('${s.id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch(e) {
    t.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--danger)">${e.message}</td></tr>`;
  }
}

document.getElementById('searchInput').addEventListener('input', () => {
  clearTimeout(window.searchTimer);
  window.searchTimer = setTimeout(loadStockList, 400);
});

function openModal(title, id='', name='', rate='') {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('editId').value = id;
  document.getElementById('mStockName').value = name;
  document.getElementById('mRate').value = rate;
  document.getElementById('stockModal').classList.add('open');
}
function closeModal() { document.getElementById('stockModal').classList.remove('open'); }

document.getElementById('addStockBtn').addEventListener('click', () => openModal('Add Stock'));

function editStock(id, name, rate) { openModal('Edit Stock', id, name, rate); }

async function saveStock() {
  const id = document.getElementById('editId').value;
  const stockName = document.getElementById('mStockName').value;
  const purchaseRate = document.getElementById('mRate').value;
  
  if(!stockName || purchaseRate==='') return showToast('Please fill all fields', 'warning');
  
  const btn = document.getElementById('saveStockBtn');
  setLoading(btn, true);
  try {
    const url = id ? `/api/stock/update/${id}` : '/api/stock/add';
    const method = id ? 'PUT' : 'POST';
    await api(url, { method, body: JSON.stringify({ stockName, purchaseRate }) });
    showToast(`Stock ${id?'updated':'added'} successfully`, 'success');
    closeModal();
    loadStockList();
  } catch(e) { showToast(e.message, 'error'); }
  finally { setLoading(btn, false); }
}

async function deleteStock(id) {
  if(!await confirmDialog('Are you sure you want to delete this stock?')) return;
  try {
    await api(`/api/stock/delete/${id}`, { method: 'DELETE' });
    showToast('Stock deleted', 'success');
    loadStockList();
  } catch(e) { showToast(e.message, 'error'); }
}

document.addEventListener('DOMContentLoaded', loadStockList);
