const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
const files = {
  accounts: path.join(DATA_DIR, 'accounts.xlsx'),
  stock: path.join(DATA_DIR, 'stock_master.xlsx'),
  settings: path.join(DATA_DIR, 'settings.xlsx'),
};

for (const [name, filePath] of Object.entries(files)) {
  console.log(`\n--- Reading ${name} (${filePath}) ---`);
  if (!fs.existsSync(filePath)) {
    console.log('File does not exist!');
    continue;
  }
  try {
    const wb = XLSX.readFile(filePath);
    console.log('Sheet Names:', wb.SheetNames);
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws);
      console.log(`Sheet "${sheetName}" rows count:`, rows.length);
      console.log('First 5 rows:', rows.slice(0, 5));
    }
  } catch (e) {
    console.error(`Error reading ${name}:`, e.message);
  }
}
