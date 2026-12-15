import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Landmark,
  Lock,
  Printer,
  Receipt,
  Search,
  Send,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  ExpenseCategory,
  TransferMethod,
  TransferRecipientType,
  TransferRecord,
  UserRole,
  WorkspaceSettings,
} from '../types/business';
import {
  CURRENCY_CONFIGS,
  convertToUsd,
  formatCurrency,
  formatCurrencyPrecise,
  formatShortDate,
} from '../utils/formatters';
import { TransferSubmissionPayload } from './TransferMoneyModal';

interface PaymentsTransfersViewProps {
  transfers: TransferRecord[];
  availableBalanceUsd: number;
  currency: CurrencyCode;
  currentRole: UserRole;
  settings: WorkspaceSettings;
  onSubmitTransfer: (payload: TransferSubmissionPayload) => TransferRecord | null;
}

const METHODS: { id: TransferMethod; label: string; placeholder: string }[] = [
  { id: 'Bank Transfer', label: 'Bank Transfer', placeholder: 'Routing & Account # (ACH)' },
  { id: 'UPI', label: 'UPI', placeholder: 'vendor.ops@okhdfcbank' },
  { id: 'Wire', label: 'Wire', placeholder: 'SWIFT / IBAN (DE89 3704...)' },
  { id: 'Stripe', label: 'Stripe', placeholder: 'acct_1N8mQp... or email' },
];

const RECIPIENT_TYPES: TransferRecipientType[] = ['Vendor', 'Contractor', 'Bank Account'];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Payroll & Contractors',
  'Cloud & Infrastructure',
  'Office & Operations',
  'Software & SaaS',
  'Marketing & Sales',
  'Logistics & Supply',
];

const QUICK_RECIPIENTS: {
  name: string;
  type: TransferRecipientType;
  account: string;
  method: TransferMethod;
  category: ExpenseCategory;
}[] = [
  {
    name: 'CloudScale Infrastructure',
    type: 'Vendor',
    account: 'US-ACH •••• 7419',
    method: 'Bank Transfer',
    category: 'Cloud & Infrastructure',
  },
  {
    name: 'Northbridge Technical Partners',
    type: 'Contractor',
    account: 'DE89 3704 0044 0532 0130 00',
    method: 'Wire',
    category: 'Payroll & Contractors',
  },
  {
    name: 'Kestrel India Fulfillment Ops',
    type: 'Vendor',
    account: 'kestrel.ops@okhdfcbank',
    method: 'UPI',
    category: 'Logistics & Supply',
  },
];

export function PaymentsTransfersView({
  transfers,
  availableBalanceUsd,
  currency,
  currentRole,
  settings,
  onSubmitTransfer,
}: PaymentsTransfersViewProps) {
  // Transfer form state
  const [recipientType, setRecipientType] = useState<TransferRecipientType>('Vendor');
  const [recipientName, setRecipientName] = useState('');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [method, setMethod] = useState<TransferMethod>('Bank Transfer');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Payroll & Contractors');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // History filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | TransferMethod>('All');
  const [activeReceipt, setActiveReceipt] = useState<TransferRecord | null>(null);

  const currCfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const canSendTransfers = currentRole !== 'Staff';

  const parsedAmountInCurrency = useMemo(() => {
    const num = parseFloat(amountInput);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [amountInput]);

  const parsedAmountUsd = useMemo(
    () => convertToUsd(parsedAmountInCurrency, currency),
    [parsedAmountInCurrency, currency]
  );

  const totalDisbursedUsd = useMemo(
    () => transfers.reduce((sum, t) => sum + t.amount, 0),
    [transfers]
  );

  const decemberOutflowUsd = useMemo(
    () =>
      transfers
        .filter((t) => t.date.startsWith('2026-12'))
        .reduce((sum, t) => sum + t.amount, 0),
    [transfers]
  );

  const filteredTransfers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transfers.filter((item) => {
      const matchesMethod = methodFilter === 'All' || item.method === methodFilter;
      const matchesSearch =
        !q ||
        item.recipientName.toLowerCase().includes(q) ||
        item.accountIdentifier.toLowerCase().includes(q) ||
        item.receiptNumber.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);
      return matchesMethod && matchesSearch;
    });
  }, [transfers, searchQuery, methodFilter]);

  const handleQuickFill = (preset: (typeof QUICK_RECIPIENTS)[number]) => {
    if (!canSendTransfers) return;
    setRecipientType(preset.type);
    setRecipientName(preset.name);
    setAccountIdentifier(preset.account);
    setMethod(preset.method);
    setCategory(preset.category);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSendTransfers) {
      setFormError('Staff accounts cannot initiate payouts. Switch to Manager or Admin.');
      return;
    }
    if (!recipientName.trim() || !accountIdentifier.trim()) {
      setFormError('Recipient Name and Account / UPI / IBAN are required.');
      return;
    }
    if (parsedAmountUsd <= 0) {
      setFormError('Enter a transfer amount greater than zero.');
      return;
    }
    if (parsedAmountUsd > availableBalanceUsd) {
      setFormError(
        `Insufficient Available Balance. Maximum transferable is ${formatCurrencyPrecise(
          availableBalanceUsd,
          currency
        )}.`
      );
      return;
    }

    const created = onSubmitTransfer({
      recipientName: recipientName.trim(),
      recipientType,
      accountIdentifier: accountIdentifier.trim(),
      method,
      amount: Number(parsedAmountUsd.toFixed(2)),
      category,
      note: note.trim() || `${method} payout to ${recipientName.trim()}`,
    });

    if (created) {
      setFormError('');
      setSuccessMessage(
        `Dispatched ${formatCurrencyPrecise(created.amount, currency)} to ${created.recipientName} (${created.receiptNumber}). Dashboard expenses & balance updated.`
      );
      setRecipientName('');
      setAccountIdentifier('');
      setAmountInput('');
      setNote('');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Transfer ID',
      'Receipt Number',
      'Date',
      'Recipient',
      'Type',
      'Account / UPI / IBAN',
      'Method',
      'Category',
      `Amount (${currency})`,
      'Status',
      'Note',
    ];
    const rows = filteredTransfers.map((t) => [
      t.id,
      t.receiptNumber,
      t.date,
      `"${t.recipientName.replace(/"/g, '""')}"`,
      t.recipientType,
      `"${t.accountIdentifier.replace(/"/g, '""')}"`,
      t.method,
      t.category,
      (t.amount * currCfg.rateFromUsd).toFixed(currCfg.decimals),
      t.status,
      `"${t.note.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexusbiz-transfers-${currency.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadReceiptText = (record: TransferRecord) => {
    const lines = [
      `${settings.companyName} — OFFICIAL PAYOUT RECEIPT`,
      '======================================================',
      `Receipt Number : ${record.receiptNumber}`,
      `Transfer ID    : ${record.id}`,
      `Date           : ${record.date}`,
      `Status         : ${record.status}`,
      '------------------------------------------------------',
      `Recipient      : ${record.recipientName} (${record.recipientType})`,
      `Destination    : ${record.accountIdentifier}`,
      `Payment Method : ${record.method}`,
      `Ledger Category: ${record.category}`,
      `Amount Sent    : ${formatCurrencyPrecise(record.amount, currency)} (${currency})`,
      `Initiated By   : ${record.initiatedBy}`,
      `Reference Note : ${record.note}`,
      '======================================================',
      `Sender GST/Tax : ${settings.gstTaxId}`,
      `Sender Address : ${settings.billingAddress}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.receiptNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getMethodIcon = (m: TransferMethod) => {
    if (m === 'Bank Transfer') return Landmark;
    if (m === 'UPI') return Smartphone;
    if (m === 'Wire') return Building2;
    return CreditCard;
  };

  const selectedMethodMeta = METHODS.find((m) => m.id === method) ?? METHODS[0];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Payments &amp; Transfers
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Disburse funds to vendors, contractors, and corporate bank accounts with live cashflow sync
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Export Transfer Ledger CSV</span>
        </button>
      </div>

      {/* Treasury & Payout KPI Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Available Business Balance
            </p>
            <Wallet className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {formatCurrencyPrecise(availableBalanceUsd, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Primary Operating Account · •••• 4829 · Live treasury sync
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Payouts Disbursed
            </p>
            <ArrowUpRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {formatCurrency(totalDisbursedUsd, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {transfers.length} logged payouts across Bank, UPI, Wire &amp; Stripe
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              December Cashflow Outflow
            </p>
            <Receipt className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {formatCurrency(decemberOutflowUsd, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Automatically reflected in Dashboard Expenses &amp; Net Profit
          </p>
        </div>
      </div>

      {/* Main Split: Transfer Money Composer + Saved Beneficiaries / Rails */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Transfer Money / Payouts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Send funds immediately — deducts from your available balance and logs an expense receipt
            </p>
          </div>

          {/* Quick-fill saved recipients */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
              Quick fill:
            </span>
            {QUICK_RECIPIENTS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                disabled={!canSendTransfers}
                onClick={() => handleQuickFill(preset)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
              >
                {preset.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {!canSendTransfers && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              Transfer initiation is restricted for the Staff role. Switch to Manager or Admin in the top bar to disburse funds.
            </span>
          </div>
        )}

        {formError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
            {formError}
          </div>
        )}

        {successMessage && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setSuccessMessage('')}
              aria-label="Dismiss notification"
              className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Recipient Type */}
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recipient Type
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {RECIPIENT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={!canSendTransfers}
                    onClick={() => {
                      setRecipientType(type);
                      if (type === 'Contractor') setCategory('Payroll & Contractors');
                      else if (type === 'Bank Account') setCategory('Office & Operations');
                    }}
                    className={`h-10 rounded-lg border px-1.5 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${
                      recipientType === type
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type === 'Bank Account' ? 'Bank' : type}
                  </button>
                ))}
              </div>
            </div>

            {/* Recipient Name */}
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recipient Name *
              </label>
              <input
                type="text"
                required
                disabled={!canSendTransfers}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Vendor, contractor, or account name"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
            </div>

            {/* Account / UPI / IBAN */}
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Account / UPI / IBAN *
              </label>
              <input
                type="text"
                required
                disabled={!canSendTransfers}
                value={accountIdentifier}
                onChange={(e) => setAccountIdentifier(e.target.value)}
                placeholder={selectedMethodMeta.placeholder}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Payment Method */}
            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Payment Method
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {METHODS.map((item) => {
                  const Icon = getMethodIcon(item.id);
                  const active = method === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canSendTransfers}
                      onClick={() => setMethod(item.id)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.id === 'Bank Transfer' ? 'Bank' : item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount */}
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Amount ({currCfg.code}) *
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {currCfg.symbol}
                </span>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  required
                  disabled={!canSendTransfers}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 font-mono text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>
            </div>

            {/* Ledger Category */}
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Expense / Cashflow Category
              </label>
              <select
                disabled={!canSendTransfers}
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note + Submit row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Payment Note / Memo
              </label>
              <input
                type="text"
                disabled={!canSendTransfers}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add invoice reference, milestone note, or transfer memo..."
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {parsedAmountUsd > 0 && parsedAmountUsd <= availableBalanceUsd && (
                <div className="hidden lg:block text-right">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Balance after</p>
                  <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrencyPrecise(availableBalanceUsd - parsedAmountUsd, currency)}
                  </p>
                </div>
              )}
              <button
                type="submit"
                disabled={!canSendTransfers}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                <span>Send Funds</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Searchable Transfer History Table */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Transfer History &amp; Receipts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredTransfers.length} of {transfers.length} disbursement records
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipient, IBAN, UPI, receipt..."
                className="h-10 w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'All' | TransferMethod)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="All">All Methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="Wire">Wire</option>
              <option value="Stripe">Stripe</option>
            </select>
          </div>
        </div>

        {filteredTransfers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No transfers match your current filters
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Clear your search query or submit a new transfer above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-3">Receipt &amp; Date</th>
                  <th className="px-3 py-3">Recipient &amp; Destination</th>
                  <th className="px-3 py-3">Method</th>
                  <th className="px-3 py-3">Note &amp; Category</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
                {filteredTransfers.map((tx) => {
                  const statusClasses =
                    tx.status === 'Completed'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : tx.status === 'Processing'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {tx.receiptNumber}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatShortDate(tx.date)} · {tx.id}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {tx.recipientName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {tx.recipientType} · {tx.accountIdentifier}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                        {tx.method}
                      </td>
                      <td className="px-3 py-3.5 max-w-xs">
                        <div className="truncate text-xs text-slate-700 dark:text-slate-200">
                          {tx.note}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tx.category} · by {tx.initiatedBy}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        -{formatCurrencyPrecise(tx.amount, currency)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${statusClasses}`}
                        >
                          {tx.status === 'Completed' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          <span>{tx.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(tx)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Transfer Receipt Modal */}
      {activeReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Transfer Receipt Details"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setActiveReceipt(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {activeReceipt.receiptNumber}
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Payment Confirmation Receipt
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                aria-label="Close receipt modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/70">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Amount Disbursed</p>
                  <p className="mt-0.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatCurrencyPrecise(activeReceipt.amount, currency)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{activeReceipt.status}</span>
                </span>
              </div>

              <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Sender Account</dt>
                  <dd className="text-xs font-semibold text-slate-900 dark:text-slate-100 text-right">
                    {settings.companyName}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Beneficiary</dt>
                  <dd className="text-xs font-semibold text-slate-900 dark:text-slate-100 text-right">
                    {activeReceipt.recipientName} ({activeReceipt.recipientType})
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Account / UPI / IBAN</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 text-right">
                    {activeReceipt.accountIdentifier}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Payment Rail</dt>
                  <dd className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    {activeReceipt.method}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Transfer Date</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatShortDate(activeReceipt.date)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Category &amp; Initiator</dt>
                  <dd className="text-xs text-slate-700 dark:text-slate-300 text-right">
                    {activeReceipt.category} · {activeReceipt.initiatedBy}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400 shrink-0">Reference Note</dt>
                  <dd className="text-xs text-slate-700 dark:text-slate-300 text-right">
                    {activeReceipt.note}
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptText(activeReceipt)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
