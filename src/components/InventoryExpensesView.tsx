import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  X,
  Trash2,
  Lock,
  Receipt,
  Package,
  AlertTriangle,
  CheckCircle2,
  Minus,
} from 'lucide-react';
import {
  BusinessExpense,
  CurrencyCode,
  ExpenseCategory,
  InventoryItem,
  UserRole,
} from '../types/business';
import { ROLE_PROFILES, USER_PROFILE } from '../data/sampleData';
import {
  CURRENCY_CONFIGS,
  convertToUsd,
  formatCurrency,
  formatCurrencyPrecise,
  formatShortDate,
} from '../utils/formatters';

interface InventoryExpensesViewProps {
  expenses: BusinessExpense[];
  inventory: InventoryItem[];
  currentRole: UserRole;
  currency: CurrencyCode;
  onAddExpense: (expense: Omit<BusinessExpense, 'id' | 'recordedBy'>) => void;
  onDeleteExpense: (expenseId: string) => void;
  onAdjustStock: (itemId: string, delta: number) => void;
  onAddInventoryItem: (item: Omit<InventoryItem, 'id' | 'lastRestocked'>) => void;
  onDeleteInventoryItem: (itemId: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Cloud & Infrastructure',
  'Payroll & Contractors',
  'Office & Operations',
  'Software & SaaS',
  'Marketing & Sales',
  'Logistics & Supply',
];

export function InventoryExpensesView({
  expenses,
  inventory,
  currentRole,
  currency,
  onAddExpense,
  onDeleteExpense,
  onAdjustStock,
  onAddInventoryItem,
  onDeleteInventoryItem,
}: InventoryExpensesViewProps) {
  const [activeTab, setActiveTab] = useState<'expenses' | 'inventory'>('expenses');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [stockModalOpen, setStockModalOpen] = useState(false);

  // Add Expense form state
  const [expDesc, setExpDesc] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Cloud & Infrastructure');
  const [expDate, setExpDate] = useState('2026-12-13');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState('Corporate Card');
  const [expError, setExpError] = useState<string | null>(null);

  // Add Stock Item form state
  const [stkSku, setStkSku] = useState('');
  const [stkName, setStkName] = useState('');
  const [stkCategory, setStkCategory] = useState('POS Hardware');
  const [stkCost, setStkCost] = useState('');
  const [stkQty, setStkQty] = useState('25');
  const [stkReorder, setStkReorder] = useState('15');
  const [stkSupplier, setStkSupplier] = useState('');
  const [stkError, setStkError] = useState<string | null>(null);

  const roleProfile = ROLE_PROFILES[currentRole];
  const canModifyOperations = currentRole === 'Admin' || currentRole === 'Manager';

  const summary = useMemo(() => {
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalStockValue = inventory.reduce((sum, i) => sum + i.unitCost * i.stockQty, 0);
    const lowStockCount = inventory.filter((i) => i.stockQty <= i.reorderLevel).length;
    return {
      totalExpenses,
      expenseCount: expenses.length,
      skuCount: inventory.length,
      totalStockValue,
      lowStockCount,
    };
  }, [expenses, inventory]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        e.description.toLowerCase().includes(q) ||
        e.vendor.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q)
      );
    });
  }, [expenses, searchQuery, categoryFilter]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.filter((item) => {
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q)
      );
    });
  }, [inventory, searchQuery]);

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(expAmount);
    if (!expDesc.trim() || !expVendor.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setExpError('Enter a valid description, vendor, and positive amount.');
      return;
    }
    onAddExpense({
      description: expDesc.trim(),
      vendor: expVendor.trim(),
      category: expCategory,
      date: expDate,
      amount: Number(convertToUsd(numericAmount, currency).toFixed(2)),
      paymentMethod: expMethod,
    });
    setExpDesc('');
    setExpVendor('');
    setExpAmount('');
    setExpError(null);
    setExpenseModalOpen(false);
  };

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Number(stkCost);
    const qty = Number(stkQty);
    const reorder = Number(stkReorder);
    if (!stkSku.trim() || !stkName.trim() || Number.isNaN(cost) || cost < 0) {
      setStkError('Provide a valid SKU, item name, and unit cost.');
      return;
    }
    onAddInventoryItem({
      sku: stkSku.trim().toUpperCase(),
      name: stkName.trim(),
      category: stkCategory.trim() || 'Hardware',
      unitCost: Number(convertToUsd(cost, currency).toFixed(2)),
      stockQty: Math.max(0, Number.isNaN(qty) ? 0 : qty),
      reorderLevel: Math.max(0, Number.isNaN(reorder) ? 10 : reorder),
      supplier: stkSupplier.trim() || 'Primary Vendor',
    });
    setStkSku('');
    setStkName('');
    setStkCost('');
    setStkQty('25');
    setStkReorder('15');
    setStkSupplier('');
    setStkError(null);
    setStockModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Inventory &amp; Expenses
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Log operating expenses that recalculate Dashboard Net Profit and monitor stock thresholds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {activeTab === 'inventory' && (
            <button
              type="button"
              disabled={!canModifyOperations}
              onClick={() => {
                setStkError(null);
                setStockModalOpen(true);
              }}
              title={
                canModifyOperations
                  ? 'Add a new inventory SKU'
                  : 'Adding SKUs requires Manager or Admin role'
              }
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                canModifyOperations
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500'
              }`}
            >
              {canModifyOperations ? <Plus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              <span>Add Stock Item</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setExpError(null);
              setExpenseModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Logged Expenses</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Expense Entries</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {summary.expenseCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Inventory Valuation</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {formatCurrency(summary.totalStockValue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Low / Out of Stock</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
            {summary.lowStockCount} <span className="text-xs font-sans font-normal text-slate-400">of {summary.skuCount} SKUs</span>
          </p>
        </div>
      </div>

      {/* Main Tabbed Table Card */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          {/* Sub-section Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 self-start">
            <button
              type="button"
              onClick={() => {
                setActiveTab('expenses');
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'expenses'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>Business Expenses</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('inventory');
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'inventory'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              <span>Stock Levels ({inventory.length})</span>
            </button>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'expenses'
                    ? 'Search expense or vendor...'
                    : 'Search SKU, item, or supplier...'
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {activeTab === 'expenses' && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter expenses by category"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* EXPENSES TABLE */}
        {activeTab === 'expenses' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-3">ID &amp; Date</th>
                  <th className="px-3 py-3">Description &amp; Vendor</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Payment Method</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
                {filteredExpenses.map((exp) => (
                  <tr
                    key={exp.id}
                    className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {exp.id}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {formatShortDate(exp.date)}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {exp.description}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {exp.vendor} · Recorded by {exp.recordedBy}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {exp.category}
                    </td>
                    <td className="px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {exp.paymentMethod}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                      -{formatCurrencyPrecise(exp.amount, currency)}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      {roleProfile.canDeleteRecords ? (
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          aria-label={`Delete expense ${exp.id}`}
                          title="Delete expense"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span
                          title="Delete actions require Admin role"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 dark:text-slate-600"
                        >
                          <Lock className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* INVENTORY TABLE */
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-3">SKU</th>
                  <th className="px-3 py-3">Item Name &amp; Supplier</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Unit Cost</th>
                  <th className="px-3 py-3 text-center">On-Hand Stock</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
                {filteredInventory.map((item) => {
                  const isOut = item.stockQty === 0;
                  const isLow = item.stockQty > 0 && item.stockQty <= item.reorderLevel;

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 pl-6 pr-3 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {item.supplier} · Reorder at {item.reorderLevel} units
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {formatCurrencyPrecise(item.unitCost, currency)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {canModifyOperations && (
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, -1)}
                              disabled={item.stockQty <= 0}
                              aria-label={`Decrease stock for ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                          )}
                          <span className="min-w-[36px] text-center font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {item.stockQty}
                          </span>
                          {canModifyOperations && (
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, 1)}
                              aria-label={`Increase stock for ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Out of Stock</span>
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Low Stock</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>In Stock</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        {roleProfile.canDeleteRecords ? (
                          <button
                            type="button"
                            onClick={() => onDeleteInventoryItem(item.id)}
                            aria-label={`Delete SKU ${item.sku}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <span
                            title="Delete actions require Admin role"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 dark:text-slate-600"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Expense Modal */}
      {expenseModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add business expense"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setExpenseModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Log Business Expense
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Immediately updates Dashboard Net Profit &amp; Monthly Expenses
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                aria-label="Close expense modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-4 p-6">
              {expError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {expError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Expense Description
                </label>
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="e.g., Annual Kubernetes Monitoring License"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Vendor / Payee
                  </label>
                  <input
                    type="text"
                    required
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    placeholder="e.g., Datadog Inc."
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Amount ({CURRENCY_CONFIGS[currency].label})
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="4500"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Date
                  </label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Payment Method
                </label>
                <input
                  type="text"
                  value={expMethod}
                  onChange={(e) => setExpMethod(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Recorded under {USER_PROFILE.name} ({currentRole})
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock Item Modal */}
      {stockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add stock item"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setStockModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Add Inventory SKU
              </h2>
              <button
                type="button"
                onClick={() => setStockModalOpen(false)}
                aria-label="Close stock modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleStockSubmit} className="space-y-4 p-6">
              {stkError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {stkError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    required
                    value={stkSku}
                    onChange={(e) => setStkSku(e.target.value)}
                    placeholder="NB-DOC-500"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <input
                    type="text"
                    value={stkCategory}
                    onChange={(e) => setStkCategory(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={stkName}
                  onChange={(e) => setStkName(e.target.value)}
                  placeholder="Enterprise Dock Station"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Unit Cost ({CURRENCY_CONFIGS[currency].symbol})
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={stkCost}
                    onChange={(e) => setStkCost(e.target.value)}
                    placeholder="199"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Initial Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stkQty}
                    onChange={(e) => setStkQty(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Reorder Pt
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stkReorder}
                    onChange={(e) => setStkReorder(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Supplier
                </label>
                <input
                  type="text"
                  value={stkSupplier}
                  onChange={(e) => setStkSupplier(e.target.value)}
                  placeholder="Pacific Hardware Distributors"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setStockModalOpen(false)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  Add SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
