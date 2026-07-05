/**
 * app.js — Shared utilities: sidebar, theme toggle, toast, auth guard
 */

// ── Auth Guard ────────────────────────────────────────────────
async function checkAuth() {
  try {
    const r = await fetch('/api/auth/me');
    if (!r.ok) { window.location.href = '/index.html'; }
  } catch { window.location.href = '/index.html'; }
}

// ── Theme ─────────────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeIcon(next);
}
function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (!icon) return;
  icon.innerHTML = theme === 'dark'
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
}

// ── Toast ─────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = {
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
    error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  };
  const colorMap = { success:'var(--success)', error:'var(--danger)', warning:'var(--warning)', info:'var(--info)' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.style.cssText = `--toast-color:${colorMap[type]||colorMap.info}`;
  toast.innerHTML = `<span style="color:${colorMap[type]||colorMap.info}">${icons[type]||icons.info}</span><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideIn .3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Sidebar ───────────────────────────────────────────────────
function initSidebar() {
  const sidebar   = document.getElementById('sidebar');
  const mobileOverlay = document.getElementById('mobileOverlay');
  const menuBtn   = document.getElementById('menuBtn');
  const collapseBtn = document.getElementById('collapseBtn');
  const themeBtn  = document.getElementById('themeBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Mark active link
  const path = window.location.pathname.split('/').pop() || 'dashboard.html';
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    if (el.dataset.page === path) el.classList.add('active');
  });

  // Mobile: open/close
  if (menuBtn) menuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    mobileOverlay && mobileOverlay.classList.toggle('active');
  });
  if (mobileOverlay) mobileOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    mobileOverlay.classList.remove('active');
  });

  // Desktop: collapse
  if (collapseBtn) collapseBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
  });
  if (localStorage.getItem('sidebarCollapsed') === 'true') {
    sidebar.classList.add('collapsed');
  }

  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  if (logoutBtn) logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/index.html';
  });
}

// ── Currency formatter ────────────────────────────────────────
let _currency = '₹';
function setCurrency(sym) { _currency = sym || '₹'; }
function fmt(val) { return `${_currency}${(parseFloat(val)||0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}`; }
function fmtNum(val) { return (parseFloat(val)||0).toLocaleString('en-IN', {minimumFractionDigits:2}); }

// ── API helpers ───────────────────────────────────────────────
async function api(url, options = {}) {
  const defaults = { headers: { 'Content-Type': 'application/json' } };
  const res = await fetch(url, { ...defaults, ...options, headers: { ...defaults.headers, ...(options.headers || {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ── Confirm dialog ────────────────────────────────────────────
function confirmDialog(message) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.innerHTML = `
      <div class="modal" style="max-width:380px">
        <div class="modal-header"><h2>Confirm</h2></div>
        <div class="modal-body"><p style="color:var(--text-muted)">${message}</p></div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="cfNo">Cancel</button>
          <button class="btn btn-danger" id="cfYes">Confirm</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#cfYes').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('#cfNo').onclick  = () => { overlay.remove(); resolve(false); };
  });
}

// ── Loading state ─────────────────────────────────────────────
function setLoading(btn, loading, text = 'Loading...') {
  if (!btn) return;
  if (loading) { btn._origText = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> ${text}`; }
  else { btn.disabled = false; btn.innerHTML = btn._origText || text; }
}

// ── Safe Date Formatter ───────────────────────────────────────
function safeDateStr(d) {
  if (!d) return '';
  if (typeof d === 'number') {
    const date = new Date(Math.round((d - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
  }
  const dateStr = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.slice(0, 10);
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return dateStr;
}

// ── Mobile Bottom Navigation ──────────────────────────────────
function initMobileNav() {
  const path = window.location.pathname.split('/').pop() || 'dashboard.html';
  const nav = document.createElement('nav');
  nav.className = 'mobile-bottom-nav';
  
  const navItems = [
    { page: 'dashboard.html', label: 'Dash', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>' },
    { page: 'accounting.html', label: 'Entry', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' },
    { page: 'stock.html', label: 'Stock', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>' },
    { page: 'records.html', label: 'Records', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' },
    { id: 'moreBtn', label: 'More', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>' }
  ];

  let html = '';
  navItems.forEach(item => {
    if (item.id) {
      html += `<button class="mobile-nav-item" id="${item.id}">${item.icon}<span>${item.label}</span></button>`;
    } else {
      html += `<a href="/${item.page}" class="mobile-nav-item ${path === item.page ? 'active' : ''}">${item.icon}<span>${item.label}</span></a>`;
    }
  });
  nav.innerHTML = html;
  document.body.appendChild(nav);

  const moreMenu = document.createElement('div');
  moreMenu.className = 'mobile-more-menu-overlay';
  moreMenu.innerHTML = `
    <div class="mobile-more-menu">
      <div class="more-menu-header"><h3>More</h3><button id="closeMoreBtn" class="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
      <div class="more-menu-body">
        <a href="/stock_sold.html" class="nav-item ${path==='stock_sold.html'?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg> <span class="nav-label">Stock Sold</span></a>
        <a href="/analysis.html" class="nav-item ${path==='analysis.html'?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> <span class="nav-label">Analysis</span></a>
        <a href="/reports.html" class="nav-item ${path==='reports.html'?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> <span class="nav-label">Reports</span></a>
        <a href="/settings.html" class="nav-item ${path==='settings.html'?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg> <span class="nav-label">Settings</span></a>
        <button class="nav-item danger" id="mobileLogoutBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> <span class="nav-label">Logout</span></button>
      </div>
    </div>
  `;
  document.body.appendChild(moreMenu);

  document.getElementById('moreBtn').addEventListener('click', () => moreMenu.classList.add('open'));
  document.getElementById('closeMoreBtn').addEventListener('click', () => moreMenu.classList.remove('open'));
  moreMenu.addEventListener('click', (e) => { if(e.target === moreMenu) moreMenu.classList.remove('open'); });
  document.getElementById('mobileLogoutBtn').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/index.html';
  });
}

// ── Init on every page ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
    checkAuth();
    initSidebar();
    initMobileNav();
  }
});
