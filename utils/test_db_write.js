const { addAccount, getAllAccounts } = require('./excel');
const { calculateEntry } = require('./calculations');

try {
  console.log('Current accounts count before write:', getAllAccounts().length);

  const entry = calculateEntry({
    date: '2026-07-05',
    time: '12:00',
    stockName: 'Milk',
    stockRate: 38,
    sellingRate: 45,
    quantity: 10,
    salary: 50,
    diesel: 20,
    ebBill: 10,
    snacks: 5,
    vehicle: 0,
    other: 0,
    otherDesc: '',
    notes: 'Test entry',
  });

  const saved = addAccount(entry);
  console.log('Saved entry returned:', saved);
  
  const accountsAfter = getAllAccounts();
  console.log('Current accounts count after write:', accountsAfter.length);
  console.log('Last saved account:', accountsAfter[accountsAfter.length - 1]);
} catch (e) {
  console.error('Error during database write test:', e);
}
