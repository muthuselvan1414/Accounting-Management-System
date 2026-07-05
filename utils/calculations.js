/**
 * Auto-calculation utilities for accounting entries
 */

const n = (v) => parseFloat(v) || 0;

function parseSafeDate(d) {
  if (!d) return new Date().toISOString().slice(0, 10);
  if (typeof d === 'number') {
    const date = new Date(Math.round((d - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? new Date().toISOString().slice(0, 10) : date.toISOString().slice(0, 10);
  }
  const dateStr = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.slice(0, 10);
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return dateStr;
}

/** Income = Selling Rate × Quantity */
function calculateIncome(sellingRate, quantity) {
  return parseFloat((n(sellingRate) * n(quantity)).toFixed(2));
}

/** Stock Cost = Purchase Rate × Quantity */
function calculateStockCost(purchaseRate, quantity) {
  return parseFloat((n(purchaseRate) * n(quantity)).toFixed(2));
}

/** Total Expenses = sum of all expense fields */
function calculateTotalExpense({ stockCost=0, salary=0, diesel=0, ebBill=0, snacks=0, vehicle=0, other=0 }) {
  return parseFloat((n(stockCost)+n(salary)+n(diesel)+n(ebBill)+n(snacks)+n(vehicle)+n(other)).toFixed(2));
}

/** Profit = Income - Total Expense */
function calculateProfit(income, totalExpense) {
  return parseFloat((n(income) - n(totalExpense)).toFixed(2));
}

/**
 * Calculate all derived fields for a raw entry object.
 * Returns the entry enriched with: income, stockCost, totalExpense, profit
 */
function calculateEntry(entry) {
  const sellingRate = n(entry.sellingRate);
  const quantity    = n(entry.quantity);
  const stockRate   = n(entry.stockRate);
  const date        = parseSafeDate(entry.date);

  const income      = calculateIncome(sellingRate, quantity);
  const stockCost   = calculateStockCost(stockRate, quantity);
  const salary      = n(entry.salary);
  const diesel      = n(entry.diesel);
  const ebBill      = n(entry.ebBill);
  const snacks      = n(entry.snacks);
  const vehicle     = n(entry.vehicle);
  const other       = n(entry.other);

  const totalExpense = calculateTotalExpense({ stockCost, salary, diesel, ebBill, snacks, vehicle, other });
  const profit       = calculateProfit(income, totalExpense);

  return { ...entry, date, income, stockCost, totalExpense, profit };
}

module.exports = { calculateIncome, calculateStockCost, calculateTotalExpense, calculateProfit, calculateEntry, parseSafeDate };
