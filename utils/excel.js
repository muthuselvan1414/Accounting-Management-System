/**
 * Excel Utility — Read / Write / Update / Delete
 * All data persisted in .xlsx files under /data/
 */

const XLSX    = require('xlsx');
const path    = require('path');
const fs      = require('fs');
const bcrypt  = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '..', 'data');

const FILES = {
  accounts : path.join(DATA_DIR, 'accounts.xlsx'),
  stock    : path.join(DATA_DIR, 'stock_master.xlsx'),
  settings : path.join(DATA_DIR, 'settings.xlsx'),
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readSheet(filePath, sheetName) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const wb = XLSX.readFile(filePath, { cellDates: true, dateNF: 'yyyy-mm-dd' });
    const ws = wb.Sheets[sheetName];
    return ws ? XLSX.utils.sheet_to_json(ws, { defval: "" }) : [];
  } catch (e) {
    console.error(`readSheet error for ${sheetName}:`, e.message);
    throw new Error(`Failed to read from Excel database. Ensure the file is not locked: ${e.message}`);
  }
}

function writeSheet(filePath, sheetName, data) {
  try {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data.length ? data : [{}]);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, filePath);
    return true;
  } catch (e) {
    console.error('writeSheet error:', e.message);
    return false;
  }
}

// ── Bootstrap ────────────────────────────────────────────────────────────────
async function initializeExcelFiles() {
  ensureDir();

  if (!fs.existsSync(FILES.accounts)) {
    writeSheet(FILES.accounts, 'Accounts', []);
    console.log('✅ accounts.xlsx created');
  }

  if (!fs.existsSync(FILES.stock)) {
    writeSheet(FILES.stock, 'StockMaster', []);
    console.log('✅ stock_master.xlsx created');
  }

  if (!fs.existsSync(FILES.settings)) {
    const hash = await bcrypt.hash('admin123', 10);
    const rows = [
      { key: 'companyName',    value: 'My Business' },
      { key: 'currency',       value: 'INR' },
      { key: 'currencySymbol', value: '₹' },
      { key: 'passwordHash',   value: hash },
      { key: 'username',       value: 'admin' },
      { key: 'lastBackup',     value: '' },
    ];
    writeSheet(FILES.settings, 'Settings', rows);
    console.log('✅ settings.xlsx created');
  }
}

// ── Accounts CRUD ─────────────────────────────────────────────────────────────
function getAllAccounts() { return readSheet(FILES.accounts, 'Accounts'); }

function addAccount(entry) {
  const data = getAllAccounts();
  const row  = { id: uuidv4(), ...entry };
  data.push(row);
  if (!writeSheet(FILES.accounts, 'Accounts', data)) throw new Error('Database write failed. File might be open in Excel.');
  return row;
}

function updateAccount(id, updates) {
  const data = getAllAccounts();
  const idx  = data.findIndex(r => r.id === id);
  if (idx === -1) return null;
  data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
  if (!writeSheet(FILES.accounts, 'Accounts', data)) throw new Error('Database write failed. File might be open in Excel.');
  return data[idx];
}

function deleteAccount(id) {
  let data = getAllAccounts();
  const before = data.length;
  data = data.filter(r => r.id !== id);
  if (data.length === before) return false;
  if (!writeSheet(FILES.accounts, 'Accounts', data)) throw new Error('Database write failed. File might be open in Excel.');
  return true;
}

// ── Stock CRUD ────────────────────────────────────────────────────────────────
function getAllStock() { return readSheet(FILES.stock, 'StockMaster'); }

function addStock(item) {
  const data = getAllStock();
  const now  = new Date().toISOString();
  const row  = { id: uuidv4(), stockName: item.stockName, purchaseRate: parseFloat(item.purchaseRate), createdAt: now, updatedAt: now };
  data.push(row);
  if (!writeSheet(FILES.stock, 'StockMaster', data)) throw new Error('Database write failed. File might be open in Excel.');
  return row;
}

function updateStock(id, updates) {
  const data = getAllStock();
  const idx  = data.findIndex(r => r.id === id);
  if (idx === -1) return null;
  data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
  if (!writeSheet(FILES.stock, 'StockMaster', data)) throw new Error('Database write failed. File might be open in Excel.');
  return data[idx];
}

function deleteStock(id) {
  let data = getAllStock();
  const before = data.length;
  data = data.filter(r => r.id !== id);
  if (data.length === before) return false;
  if (!writeSheet(FILES.stock, 'StockMaster', data)) throw new Error('Database write failed. File might be open in Excel.');
  return true;
}

// ── Settings ──────────────────────────────────────────────────────────────────
function getSettings() {
  const rows = readSheet(FILES.settings, 'Settings');
  const obj  = {};
  rows.forEach(r => { obj[r.key] = r.value; });
  return obj;
}

function updateSettings(updates) {
  const rows   = readSheet(FILES.settings, 'Settings');
  const map    = {};
  rows.forEach(r => { map[r.key] = r.value; });
  Object.assign(map, updates);
  const newRows = Object.keys(map).map(k => ({ key: k, value: map[k] }));
  if (!writeSheet(FILES.settings, 'Settings', newRows)) throw new Error('Database write failed. File might be open in Excel.');
  return map;
}

module.exports = {
  initializeExcelFiles, FILES,
  getAllAccounts, addAccount, updateAccount, deleteAccount,
  getAllStock, addStock, updateStock, deleteStock,
  getSettings, updateSettings,
  readSheet, writeSheet
};
