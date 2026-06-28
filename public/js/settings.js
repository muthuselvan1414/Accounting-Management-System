/**
 * Settings Logic
 */

async function loadSettings() {
  try {
    const res = await api('/api/settings');
    const s = res.data;
    document.getElementById('sCompany').value = s.companyName || '';
    document.getElementById('sCurrency').value = s.currency || 'INR';
    if(s.lastBackup) {
      document.getElementById('lastBackupInfo').textContent = `Last backup: ${new Date(s.lastBackup).toLocaleString()}`;
    } else {
      document.getElementById('lastBackupInfo').textContent = 'No backups taken yet.';
    }
  } catch(e) { showToast(e.message, 'error'); }
}

async function saveCompany() {
  const btn = document.getElementById('saveCompanyBtn');
  setLoading(btn, true);
  try {
    const companyName = document.getElementById('sCompany').value;
    const currency = document.getElementById('sCurrency').value;
    const currMap = { 'INR':'₹', 'USD':'$', 'EUR':'€', 'GBP':'£', 'AED':'د.إ' };
    const currencySymbol = currMap[currency] || '₹';
    
    await api('/api/settings/update', { method: 'PUT', body: JSON.stringify({ companyName, currency, currencySymbol }) });
    showToast('Settings saved successfully', 'success');
  } catch(e) { showToast(e.message, 'error'); }
  finally { setLoading(btn, false); }
}

async function changePwd() {
  const cur = document.getElementById('sCurrPwd').value;
  const nw = document.getElementById('sNewPwd').value;
  const cf = document.getElementById('sConfirmPwd').value;
  
  if(!cur || !nw || !cf) return showToast('Please fill all password fields', 'warning');
  if(nw !== cf) return showToast('New passwords do not match', 'error');
  if(nw.length < 6) return showToast('Password must be at least 6 characters', 'error');
  
  const btn = document.getElementById('changePwdBtn');
  setLoading(btn, true);
  try {
    await api('/api/settings/password', { method: 'PUT', body: JSON.stringify({ currentPassword: cur, newPassword: nw }) });
    showToast('Password changed successfully', 'success');
    document.getElementById('sCurrPwd').value = '';
    document.getElementById('sNewPwd').value = '';
    document.getElementById('sConfirmPwd').value = '';
  } catch(e) { showToast(e.message, 'error'); }
  finally { setLoading(btn, false); }
}

function downloadBackup() {
  window.open('/api/settings/backup', '_blank');
  setTimeout(loadSettings, 2000);
}

async function restoreBackup(input) {
  if(!input.files[0]) return;
  if(!await confirmDialog('Restoring will replace all current data. Are you sure?')) { input.value = ''; return; }
  
  const fd = new FormData();
  fd.append('file', input.files[0]);
  try {
    const res = await fetch('/api/settings/restore', { method: 'POST', body: fd });
    const data = await res.json();
    if(res.ok) {
      showToast(data.message, 'success');
      setTimeout(() => window.location.reload(), 1500);
    } else {
      showToast(data.message, 'error');
    }
  } catch(e) { showToast(e.message, 'error'); }
  input.value = '';
}

document.addEventListener('DOMContentLoaded', loadSettings);
