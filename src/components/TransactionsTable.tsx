import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  ChevronRight,
  Lock,
  Printer,
} from 'lucide-react';
import { CurrencyCode, InvoiceStatus, TransactionInvoice, UserRole } from '../types/business';
import { ROLE_PROFILES } from '../data/sampleData';
import { convertFromUsd, formatCurrencyPrecise, formatShortDate } from '../utils/formatters';

interface TransactionsTableProps {
  transactions: TransactionInvoice[];
  currentRole: UserRole;
  currency: CurrencyCode;
  onUpdateStatus: (invoiceId: string, status: InvoiceStatus) => void;
  onOpenPrintPreview: (invoice: TransactionInvoice) => void;
}

type StatusFilter = 'All' | InvoiceStatus;
type SortField = 'issueDate' | 'totalAmount' | 'status';
type SortDirection = 'asc' | 'desc';

const STATUS_OPTIONS: StatusFilter[] = ['All', 'Paid', 'Pending', 'Overdue'];

function StatusBadge({ status }: { status: InvoiceStatus }) {
  if (status === 'Paid') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Paid</span>
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Overdue</span>
    </span>
  );
}

export function TransactionsTable({
  transactions,
  currentRole,
  currency,
  onUpdateStatus,
  onOpenPrintPreview,
}: TransactionsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [sortField, setSortField] = useState<SortField>('issueDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const roleProfile = ROLE_PROFILES[currentRole];

  const statusCounts = useMemo(() => {
    return transactions.reduce(
      (acc, tx) => {
        acc[tx.status] += 1;
        return acc;
      },
      { All: transactions.length, Paid: 0, Pending: 0, Overdue: 0 } as Record<StatusFilter, number>
    );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matches = transactions.filter((tx) => {
      const matchesStatus = statusFilter === 'All' || tx.status === statusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;

      return (
        tx.id.toLowerCase().includes(query) ||
        tx.clientName.toLowerCase().includes(query) ||
        tx.category.toLowerCase().includes(query) ||
        tx.clientIndustry.toLowerCase().includes(query) ||
        tx.assignedManager.toLowerCase().includes(query)
      );
    });

    return [...matches].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'issueDate') {
        comparison = a.issueDate.localeCompare(b.issueDate);
      } else if (sortField === 'totalAmount') {
        comparison = a.totalAmount - b.totalAmount;
      } else if (sortField === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [transactions, searchQuery, statusFilter, sortField, sortDirection]);

  const selectedInvoice = useMemo(
    () => transactions.find((tx) => tx.id === selectedInvoiceId) ?? null,
    [transactions, selectedInvoiceId]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleExportCsv = () => {
    if (!roleProfile.canExportData) return;

    const header = [
      'Invoice ID',
      'Client',
      'Category',
      'Issue Date',
      'Due Date',
      `Subtotal (${currency})`,
      `GST (${currency})`,
      `Total (${currency})`,
      'Status',
    ];
    const rows = filteredTransactions.map((tx) => [
      tx.id,
      `"${tx.clientName}"`,
      `"${tx.category}"`,
      tx.issueDate,
      tx.dueDate,
      convertFromUsd(tx.subtotal, currency).toFixed(2),
      convertFromUsd(tx.gstAmount, currency).toFixed(2),
      convertFromUsd(tx.totalAmount, currency).toFixed(2),
      tx.status,
    ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexusbiz-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportFeedback(`Exported ${filteredTransactions.length} rows`);
    window.setTimeout(() => setExportFeedback(null), 2600);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
  };

  return (
    <section
      aria-label="Recent Transactions and Invoices"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header & Controls */}
      <div className="border-b border-slate-200 p-5 sm:px-6 dark:border-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Recent Transactions &amp; Invoices
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredTransactions.length} of {transactions.length} invoices · Select any row to inspect GST breakdown
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {exportFeedback && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {exportFeedback}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!roleProfile.canExportData}
              title={
                roleProfile.canExportData
                  ? 'Download filtered transactions as CSV'
                  : 'CSV export requires Manager or Admin role'
              }
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                roleProfile.canExportData
                  ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500'
              }`}
            >
              {roleProfile.canExportData ? (
                <Download className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice ID, client, or category..."
              aria-label="Search invoices and transactions"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Segmented Status Filter */}
          <div
            className="inline-flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Filter invoices by status"
          >
            {STATUS_OPTIONS.map((status) => {
              const isActive = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive
                        ? 'text-indigo-600 dark:text-indigo-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table Content */}
      {filteredTransactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <Search className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No matching invoices found
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Try adjusting your search query or switching the status filter to view all records.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="py-3 pl-6 pr-3">Invoice ID</th>
                <th className="px-3 py-3">Client</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('issueDate')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Issue Date</span>
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="py-3 pl-3 pr-6 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('totalAmount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Amount (incl. GST)</span>
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
              {filteredTransactions.map((tx) => (
                <tr
                  key={tx.id}
                  onClick={() => setSelectedInvoiceId(tx.id)}
                  className="group cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3.5 pl-6 pr-3 font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap tabular-nums">
                    {tx.id}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {tx.clientName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {tx.clientIndustry} · {tx.paymentMethod}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {tx.category}
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <div className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                      {formatShortDate(tx.issueDate)}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      Due {formatShortDate(tx.dueDate)}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrencyPrecise(tx.totalAmount, currency)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-slate-600 dark:group-hover:text-slate-400" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoice Detail Slide-Over Drawer */}
      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Invoice ${selectedInvoice.id} details`}
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setSelectedInvoiceId(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {selectedInvoice.id}
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {selectedInvoice.clientName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoiceId(null)}
                aria-label="Close invoice details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div className="flex items-center justify-between">
                <StatusBadge status={selectedInvoice.status} />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Owner: <strong className="font-medium text-slate-700 dark:text-slate-200">{selectedInvoice.assignedManager}</strong>
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-4 border-y border-slate-100 py-4 text-xs dark:border-slate-800">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Issue Date</dt>
                  <dd className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatShortDate(selectedInvoice.issueDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Due Date</dt>
                  <dd className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatShortDate(selectedInvoice.dueDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Billing Email</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100 truncate">
                    {selectedInvoice.clientEmail}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Payment Method</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {selectedInvoice.paymentMethod}
                  </dd>
                </div>
              </dl>

              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Line Items
                </h4>
                <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                  {selectedInvoice.items.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-4 py-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {item.description}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.quantity} × {formatCurrencyPrecise(item.unitPrice, currency)}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                        {formatCurrencyPrecise(item.quantity * item.unitPrice, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPrecise(selectedInvoice.subtotal, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>GST ({Math.round(selectedInvoice.gstRate * 100)}%)</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPrecise(selectedInvoice.gstAmount, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-50">
                  <span>Total Due</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPrecise(selectedInvoice.totalAmount, currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  onOpenPrintPreview(selectedInvoice);
                  setSelectedInvoiceId(null);
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Printer className="h-4 w-4" />
                <span>Download / Print PDF Invoice</span>
              </button>

              {roleProfile.canApproveInvoices ? (
                <div className="grid grid-cols-3 gap-2">
                  {(['Paid', 'Pending', 'Overdue'] as InvoiceStatus[]).map((statusOption) => (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => onUpdateStatus(selectedInvoice.id, statusOption)}
                      className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                        selectedInvoice.status === statusOption
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {statusOption}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    Switch role to <strong>Manager</strong> or <strong>Admin</strong> to change invoice status.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
