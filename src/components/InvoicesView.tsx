import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  X,
  Download,
  Printer,
  Trash2,
  Lock,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  ClientAccount,
  CurrencyCode,
  InvoiceStatus,
  TransactionInvoice,
  TransactionLineItem,
  UserRole,
  WorkspaceSettings,
} from '../types/business';
import { ROLE_PROFILES, USER_PROFILE } from '../data/sampleData';
import {
  CURRENCY_CONFIGS,
  convertFromUsd,
  convertToUsd,
  formatCurrency,
  formatCurrencyPrecise,
  formatShortDate,
} from '../utils/formatters';

interface InvoicesViewProps {
  invoices: TransactionInvoice[];
  clients: ClientAccount[];
  settings: WorkspaceSettings;
  currentRole: UserRole;
  currency: CurrencyCode;
  onUpdateInvoiceStatus: (invoiceId: string, status: InvoiceStatus) => void;
  onCreateInvoice: (invoice: TransactionInvoice) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onOpenPrintPreview: (invoice: TransactionInvoice) => void;
}

type StatusFilter = 'All' | InvoiceStatus;

const STATUS_OPTIONS: StatusFilter[] = ['All', 'Paid', 'Pending', 'Overdue'];
const INVOICE_CATEGORIES = [
  'Enterprise License',
  'Managed Services',
  'Platform Subscription',
  'Inventory & ERP',
  'Compliance & Tax',
  'CRM & Pipeline',
];

export function InvoicesView({
  invoices,
  clients,
  settings,
  currentRole,
  currency,
  onUpdateInvoiceStatus,
  onCreateInvoice,
  onDeleteInvoice,
  onOpenPrintPreview,
}: InvoicesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  // Builder state
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id ?? '');
  const [category, setCategory] = useState<string>(INVOICE_CATEGORIES[0]);
  const [issueDate, setIssueDate] = useState<string>('2026-12-13');
  const [dueDate, setDueDate] = useState<string>('2026-12-27');
  const [initialStatus, setInitialStatus] = useState<InvoiceStatus>('Pending');
  const [paymentMethod, setPaymentMethod] = useState<string>('ACH Wire Transfer');
  const [lineItems, setLineItems] = useState<TransactionLineItem[]>([
    { description: 'NexusBiz Enterprise Platform License', quantity: 1, unitPrice: 12000 },
  ]);
  const [builderError, setBuilderError] = useState<string | null>(null);

  const roleProfile = ROLE_PROFILES[currentRole];
  const gstRateDecimal = (settings.defaultGstRate || 18) / 100;

  const summary = useMemo(() => {
    const paid = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.totalAmount, 0);
    const pending = invoices
      .filter((i) => i.status === 'Pending')
      .reduce((s, i) => s + i.totalAmount, 0);
    const overdue = invoices
      .filter((i) => i.status === 'Overdue')
      .reduce((s, i) => s + i.totalAmount, 0);
    const gstCollected = invoices
      .filter((i) => i.status === 'Paid')
      .reduce((s, i) => s + i.gstAmount, 0);
    return { paid, pending, overdue, gstCollected };
  }, [invoices]);

  const statusCounts = useMemo(() => {
    return invoices.reduce(
      (acc, inv) => {
        acc[inv.status] += 1;
        return acc;
      },
      { All: invoices.length, Paid: 0, Pending: 0, Overdue: 0 } as Record<StatusFilter, number>
    );
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        inv.category.toLowerCase().includes(q) ||
        (inv.clientGstId && inv.clientGstId.toLowerCase().includes(q))
      );
    });
  }, [invoices, searchQuery, statusFilter]);

  const builderTotals = useMemo(() => {
    const subtotal = lineItems.reduce(
      (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice),
      0
    );
    const gstAmount = subtotal * gstRateDecimal;
    const grandTotal = subtotal + gstAmount;
    return { subtotal, gstAmount, grandTotal };
  }, [lineItems, gstRateDecimal]);

  const nextInvoiceNumber = useMemo(() => {
    const maxNum = invoices.reduce((max, inv) => {
      const match = inv.id.match(/(\d+)$/);
      const num = match ? parseInt(match[1], 10) : 1084;
      return Math.max(max, num);
    }, 1084);
    return `${settings.invoicePrefix}-${maxNum + 1}`;
  }, [invoices, settings.invoicePrefix]);

  const openBuilder = () => {
    setSelectedClientId(clients[0]?.id ?? '');
    setCategory(INVOICE_CATEGORIES[0]);
    setIssueDate('2026-12-13');
    setDueDate('2026-12-27');
    setInitialStatus('Pending');
    setPaymentMethod('ACH Wire Transfer');
    setLineItems([
      { description: 'NexusBiz Enterprise Annual Seat Pack', quantity: 1, unitPrice: 12000 },
    ]);
    setBuilderError(null);
    setBuilderOpen(true);
  };

  const updateLineItem = (
    index: number,
    field: keyof TransactionLineItem,
    value: string | number
  ) => {
    setLineItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addLineItemRow = () => {
    setLineItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeLineItemRow = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const buildInvoiceObject = (): TransactionInvoice | null => {
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client) {
      setBuilderError('Please select a client account.');
      return null;
    }

    const cleanedItems = lineItems
      .filter(
        (item) => item.description.trim().length > 0 && item.quantity > 0 && item.unitPrice >= 0
      )
      .map((item) => ({
        ...item,
        unitPrice: Number(convertToUsd(item.unitPrice, currency).toFixed(2)),
      }));

    if (cleanedItems.length === 0) {
      setBuilderError('Add at least one valid line item with a description and quantity.');
      return null;
    }

    const subtotal = cleanedItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const gstAmount = Number((subtotal * gstRateDecimal).toFixed(2));
    const totalAmount = Number((subtotal + gstAmount).toFixed(2));

    return {
      id: nextInvoiceNumber,
      clientId: client.id,
      clientName: client.companyName,
      clientIndustry: client.industry,
      clientEmail: client.email,
      clientGstId: client.gstTaxId,
      category,
      issueDate,
      dueDate,
      subtotal,
      gstRate: gstRateDecimal,
      gstAmount,
      totalAmount,
      status: initialStatus,
      paymentMethod,
      assignedManager: USER_PROFILE.name,
      items: cleanedItems,
    };
  };

  const handleSaveInvoice = (andPrint: boolean) => {
    const created = buildInvoiceObject();
    if (!created) return;
    onCreateInvoice(created);
    setBuilderOpen(false);
    if (andPrint) {
      onOpenPrintPreview(created);
    }
  };

  const handleExportCsv = (rowsToExport: TransactionInvoice[] = filteredInvoices) => {
    if (!roleProfile.canExportData) return;

    const header = [
      'Invoice ID',
      'Client',
      'Client GST ID',
      'Category',
      'Issue Date',
      'Due Date',
      `Subtotal (${currency})`,
      'GST Rate (%)',
      `GST Amount (${currency})`,
      `Grand Total (${currency})`,
      'Status',
    ];
    const rows = rowsToExport.map((inv) => [
      inv.id,
      `"${inv.clientName}"`,
      `"${inv.clientGstId ?? ''}"`,
      `"${inv.category}"`,
      inv.issueDate,
      inv.dueDate,
      convertFromUsd(inv.subtotal, currency).toFixed(2),
      Math.round(inv.gstRate * 100),
      convertFromUsd(inv.gstAmount, currency).toFixed(2),
      convertFromUsd(inv.totalAmount, currency).toFixed(2),
      inv.status,
    ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexusbiz-gst-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportMessage(`Exported ${rowsToExport.length} invoice${rowsToExport.length === 1 ? '' : 's'}`);
    window.setTimeout(() => setExportMessage(null), 2600);
  };

  const selectedClientObj = clients.find((c) => c.id === selectedClientId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Invoices &amp; GST
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage GST billing, toggle payment status live, and generate printable tax invoices
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {exportMessage && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {exportMessage}
            </span>
          )}
          <button
            type="button"
            onClick={() => handleExportCsv(filteredInvoices)}
            disabled={!roleProfile.canExportData}
            title={
              roleProfile.canExportData
                ? 'Export filtered invoices to CSV'
                : 'CSV export requires Manager or Admin role'
            }
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
              roleProfile.canExportData
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500'
            }`}
          >
            {roleProfile.canExportData ? (
              <Download className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={openBuilder}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create GST Invoice</span>
          </button>
        </div>
      </div>

      {/* Live Billing Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Settled Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatCurrency(summary.paid, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Balance</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
            {formatCurrency(summary.pending, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overdue AR</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
            {formatCurrency(summary.overdue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            GST Collected ({settings.defaultGstRate}%)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {formatCurrency(summary.gstCollected, currency)}
          </p>
        </div>
      </div>

      {/* Invoice Manager Table */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:px-6 md:flex-row md:items-center md:justify-between dark:border-slate-800">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice ID, client, or GST ID..."
              aria-label="Search GST invoices"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear invoice search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {STATUS_OPTIONS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{status}</span>
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              No invoices found
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Adjust your search or create a new GST invoice.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-3">Invoice ID</th>
                  <th className="px-3 py-3">Client &amp; GST ID</th>
                  <th className="px-3 py-3">Dates</th>
                  <th className="px-3 py-3 text-right">Subtotal</th>
                  <th className="px-3 py-3 text-right">GST</th>
                  <th className="px-3 py-3 text-right">Grand Total</th>
                  <th className="px-3 py-3">Status Toggle</th>
                  <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
                {filteredInvoices.map((inv) => {
                  const statusClasses =
                    inv.status === 'Paid'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : inv.status === 'Pending'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300';

                  return (
                    <tr
                      key={inv.id}
                      className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 pl-6 pr-3 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap tabular-nums">
                        {inv.id}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {inv.clientName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {inv.clientGstId || inv.category}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {formatShortDate(inv.issueDate)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          Due {formatShortDate(inv.dueDate)}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {formatCurrencyPrecise(inv.subtotal, currency)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatCurrencyPrecise(inv.gstAmount, currency)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {formatCurrencyPrecise(inv.totalAmount, currency)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {roleProfile.canApproveInvoices ? (
                          <select
                            aria-label={`Change status for ${inv.id}`}
                            value={inv.status}
                            onChange={(e) =>
                              onUpdateInvoiceStatus(inv.id, e.target.value as InvoiceStatus)
                            }
                            className={`h-8 rounded-md border px-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer ${statusClasses}`}
                          >
                            <option value="Paid" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                              Paid
                            </option>
                            <option value="Pending" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                              Pending
                            </option>
                            <option value="Overdue" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                              Overdue
                            </option>
                          </select>
                        ) : (
                          <span
                            title="Switch to Manager or Admin to change invoice status"
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${statusClasses}`}
                          >
                            {inv.status === 'Paid' && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {inv.status === 'Pending' && <Clock className="h-3.5 w-3.5" />}
                            {inv.status === 'Overdue' && <AlertCircle className="h-3.5 w-3.5" />}
                            <span>{inv.status}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenPrintPreview(inv)}
                            title="Print / Download PDF Invoice"
                            aria-label={`Print or download PDF for ${inv.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>PDF</span>
                          </button>

                          {roleProfile.canDeleteRecords ? (
                            <button
                              type="button"
                              onClick={() => onDeleteInvoice(inv.id)}
                              title="Delete invoice"
                              aria-label={`Delete ${inv.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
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
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create GST Invoice Builder Slide-Over Drawer */}
      {builderOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Create GST Invoice"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setBuilderOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {nextInvoiceNumber}
                </p>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Create GST Tax Invoice
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBuilderOpen(false)}
                aria-label="Close invoice builder"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {builderError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {builderError}
                </div>
              )}

              {/* Client Selector */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Select Enterprise Client
                  </label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.companyName}
                      </option>
                    ))}
                  </select>
                  {selectedClientObj && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      GST ID: {selectedClientObj.gstTaxId} · {selectedClientObj.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Billing Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {INVOICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dates & Payment */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Initial Status
                  </label>
                  <select
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value as InvoiceStatus)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Payment Terms / Method
                </label>
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Multi-line Items Builder */}
              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Invoice Line Items
                  </h3>
                  <button
                    type="button"
                    onClick={addLineItemRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Line Item</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="col-span-12 sm:col-span-6">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                          placeholder="Item or service description"
                          aria-label={`Line item ${idx + 1} description`}
                          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateLineItem(idx, 'quantity', Math.max(1, Number(e.target.value) || 1))
                          }
                          aria-label={`Line item ${idx + 1} quantity`}
                          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </div>
                      <div className="col-span-6 sm:col-span-3">
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateLineItem(idx, 'unitPrice', Math.max(0, Number(e.target.value) || 0))
                          }
                          aria-label={`Line item ${idx + 1} unit rate`}
                          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeLineItemRow(idx)}
                          disabled={lineItems.length <= 1}
                          aria-label={`Remove line item ${idx + 1}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Auto-Calculation Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Entered rates calculated in {CURRENCY_CONFIGS[currency].label}
                </p>
                <dl className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <dt>Subtotal</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrencyPrecise(convertToUsd(builderTotals.subtotal, currency), currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <dt>GST / Tax ({settings.defaultGstRate}%)</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrencyPrecise(convertToUsd(builderTotals.gstAmount, currency), currency)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900 dark:border-slate-700 dark:text-slate-50">
                    <dt>Grand Total</dt>
                    <dd className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatCurrencyPrecise(convertToUsd(builderTotals.grandTotal, currency), currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setBuilderOpen(false)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveInvoice(false)}
                  className="h-10 rounded-lg border border-indigo-200 bg-indigo-50 px-4 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  Save Invoice
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveInvoice(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Download / Print PDF Invoice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
