import React from 'react';
import { Printer, Download, X } from 'lucide-react';
import { CurrencyCode, TransactionInvoice, WorkspaceSettings } from '../types/business';
import { formatCurrencyPrecise, formatShortDate } from '../utils/formatters';

interface PrintableInvoiceModalProps {
  invoice: TransactionInvoice | null;
  settings: WorkspaceSettings;
  currency: CurrencyCode;
  onClose: () => void;
}

export function PrintableInvoiceModal({
  invoice,
  settings,
  currency,
  onClose,
}: PrintableInvoiceModalProps) {
  if (!invoice) return null;

  const gstPercent = Math.round(invoice.gstRate * 100);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const rowsHtml = invoice.items
      .map(
        (item) => `
          <tr>
            <td style="padding:12px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;">${item.description}</td>
            <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-size:13px;">${item.quantity}</td>
            <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-size:13px;">${formatCurrencyPrecise(item.unitPrice, currency)}</td>
            <td style="padding:12px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:600;font-size:13px;">${formatCurrencyPrecise(item.quantity * item.unitPrice, currency)}</td>
          </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${invoice.id} - ${settings.companyName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 40px; background: #ffffff; }
    .sheet { max-width: 780px; margin: 0 auto; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 28px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; border-bottom: 2px solid #0f172a; padding-bottom: 10px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="row" style="border-bottom:1px solid #e2e8f0;padding-bottom:24px;">
      <div>
        <div style="font-size:22px;font-weight:700;color:#4f46e5;">${settings.companyName}</div>
        <div style="font-size:12px;color:#475569;margin-top:6px;">${settings.billingAddress}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;">GST / Tax ID: <strong>${settings.gstTaxId}</strong> · ${settings.billingEmail}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:12px;font-weight:600;color:#64748b;letter-spacing:0.08em;">TAX INVOICE (GST)</div>
        <div style="font-size:20px;font-weight:700;font-family:monospace;margin-top:4px;">${invoice.id}</div>
        <div style="font-size:12px;margin-top:4px;color:#0f172a;">Status: <strong>${invoice.status}</strong></div>
      </div>
    </div>

    <div class="row" style="margin-top:24px;">
      <div>
        <div style="font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;">Billed To</div>
        <div style="font-size:15px;font-weight:600;margin-top:6px;">${invoice.clientName}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;">${invoice.clientEmail}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;">GST / Tax ID: ${invoice.clientGstId || 'On file'}</div>
      </div>
      <div style="text-align:right;font-size:12px;color:#475569;">
        <div>Issue Date: <strong style="color:#0f172a;font-family:monospace;">${formatShortDate(invoice.issueDate)}</strong></div>
        <div style="margin-top:4px;">Due Date: <strong style="color:#0f172a;font-family:monospace;">${formatShortDate(invoice.dueDate)}</strong></div>
        <div style="margin-top:4px;">Payment Method: <strong style="color:#0f172a;">${invoice.paymentMethod}</strong></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align:right;">Qty</th>
          <th style="text-align:right;">Rate</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div style="margin-top:24px;margin-left:auto;max-width:290px;font-size:13px;">
      <div class="row" style="padding:6px 0;color:#475569;"><span>Subtotal</span><span style="font-family:monospace;">${formatCurrencyPrecise(invoice.subtotal, currency)}</span></div>
      <div class="row" style="padding:6px 0;color:#475569;"><span>GST / Tax (${gstPercent}%)</span><span style="font-family:monospace;">${formatCurrencyPrecise(invoice.gstAmount, currency)}</span></div>
      <div class="row" style="padding:12px 0 0;margin-top:8px;border-top:2px solid #0f172a;font-size:16px;font-weight:700;"><span>Grand Total (${currency})</span><span style="font-family:monospace;">${formatCurrencyPrecise(invoice.totalAmount, currency)}</span></div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoice.id}-GST-Invoice.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Printable GST Invoice ${invoice.id}`}
    >
      <div
        className="no-print fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 print-only-sheet">
        {/* Top Action Bar (hidden during print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tax Invoice Preview
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Print directly to PDF or download a clean printable copy
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Invoice</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Crisp Paper Sheet (always high-contrast light paper for PDF/print fidelity) */}
        <div className="bg-white p-6 sm:p-10 text-slate-900">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                    <path
                      d="M5 17.5V6.5L12 13.5L19 6.5V17.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  {settings.companyName}
                </span>
              </div>
              <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-slate-600">
                {settings.billingAddress}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-600">
                GST / Tax ID: <span className="font-semibold text-slate-900">{settings.gstTaxId}</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {settings.billingEmail}
                {settings.billingPhone ? ` · ${settings.billingPhone}` : ''}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-semibold tracking-wider text-indigo-600">
                GST TAX INVOICE
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {invoice.id}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Status:{' '}
                <span className="font-semibold text-slate-900">{invoice.status}</span>
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Billed To</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">{invoice.clientName}</p>
              <p className="mt-0.5 text-xs text-slate-600">{invoice.clientIndustry}</p>
              <p className="mt-0.5 text-xs text-slate-600">{invoice.clientEmail}</p>
              <p className="mt-1 font-mono text-xs text-slate-600">
                GST / Tax ID: {invoice.clientGstId || 'Registered Account'}
              </p>
            </div>

            <dl className="space-y-1.5 text-xs sm:text-right">
              <div className="flex justify-between sm:justify-end sm:gap-4">
                <dt className="text-slate-500">Issue Date</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatShortDate(invoice.issueDate)}
                </dd>
              </div>
              <div className="flex justify-between sm:justify-end sm:gap-4">
                <dt className="text-slate-500">Due Date</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatShortDate(invoice.dueDate)}
                </dd>
              </div>
              <div className="flex justify-between sm:justify-end sm:gap-4">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-900">{invoice.category}</dd>
              </div>
              <div className="flex justify-between sm:justify-end sm:gap-4">
                <dt className="text-slate-500">Payment Method</dt>
                <dd className="font-medium text-slate-900">{invoice.paymentMethod}</dd>
              </div>
            </dl>
          </div>

          {/* Line Items */}
          <div className="mt-8 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-slate-900 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 pr-4">Line Item Description</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Rate</th>
                  <th className="py-2.5 pl-4 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {invoice.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-4 text-slate-900">{item.description}</td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatCurrencyPrecise(item.unitPrice, currency)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-sm font-medium text-slate-900 tabular-nums">
                      {formatCurrencyPrecise(item.quantity * item.unitPrice, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-6 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrencyPrecise(invoice.subtotal, currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <dt>GST / Tax ({gstPercent}%)</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrencyPrecise(invoice.gstAmount, currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t-2 border-slate-900 pt-2.5 text-base font-bold text-slate-900">
                <dt>Grand Total ({currency})</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrencyPrecise(invoice.totalAmount, currency)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500 flex flex-wrap justify-between gap-2">
            <span>Generated by NexusBiz OS Billing Engine</span>
            <span>Remittance inquiries: {settings.billingEmail}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
