export type UserRole = 'Admin' | 'Manager' | 'Staff';

export type CurrencyCode =
  | 'USD'
  | 'INR'
  | 'GBP'
  | 'EUR'
  | 'AED'
  | 'SAR'
  | 'AUD'
  | 'CAD'
  | 'SGD'
  | 'JPY';

export type NavSectionId =
  | 'dashboard'
  | 'clients'
  | 'invoices'
  | 'payments'
  | 'inventory'
  | 'team'
  | 'billing'
  | 'settings';

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';

export type ClientStatus = 'Active' | 'Lead';

export type ExpenseCategory =
  | 'Cloud & Infrastructure'
  | 'Payroll & Contractors'
  | 'Office & Operations'
  | 'Software & SaaS'
  | 'Marketing & Sales'
  | 'Logistics & Supply';

export type TransferMethod = 'Bank Transfer' | 'UPI' | 'Wire' | 'Stripe';

export type TransferRecipientType = 'Vendor' | 'Contractor' | 'Bank Account';

export type TransferStatus = 'Completed' | 'Processing' | 'Scheduled';

export type SubscriptionPlanId = 'starter' | 'pro' | 'enterprise';

export type BillingCycle = 'monthly' | 'yearly';

export type TimeframeOption = '6M' | '12M';

export type ChartMode = 'bar' | 'area';

export interface MonthlyFinancialPoint {
  month: string;
  fullMonth: string;
  revenue: number;
  expenses: number;
  invoicesIssued: number;
}

export interface TransactionLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface TransactionInvoice {
  id: string;
  clientId?: string;
  clientName: string;
  clientIndustry: string;
  clientEmail: string;
  clientGstId?: string;
  category: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  paymentMethod: string;
  assignedManager: string;
  items: TransactionLineItem[];
}

export interface ClientAccount {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  gstTaxId: string;
  industry: string;
  status: ClientStatus;
  createdAt: string;
  historicalBilled: number;
}

export interface BusinessExpense {
  id: string;
  description: string;
  vendor: string;
  category: ExpenseCategory;
  date: string;
  amount: number;
  paymentMethod: string;
  recordedBy: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unitCost: number;
  stockQty: number;
  reorderLevel: number;
  supplier: string;
  lastRestocked: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  status: 'Active' | 'Invited';
  lastActive: string;
}

export interface WorkspaceSettings {
  companyName: string;
  gstTaxId: string;
  billingEmail: string;
  billingPhone?: string;
  billingAddress: string;
  defaultGstRate: number;
  invoicePrefix: string;
}

export interface RoleProfile {
  role: UserRole;
  title: string;
  department: string;
  accessSummary: string;
  canApproveInvoices: boolean;
  canExportData: boolean;
  canManageSettings: boolean;
  canViewProfit: boolean;
  canDeleteRecords: boolean;
  canManageTeam: boolean;
}

export interface TransferRecord {
  id: string;
  receiptNumber: string;
  recipientName: string;
  recipientType: TransferRecipientType;
  accountIdentifier: string;
  method: TransferMethod;
  amount: number; // Stored in USD base currency
  category: ExpenseCategory;
  date: string;
  note: string;
  status: TransferStatus;
  initiatedBy: string;
  linkedExpenseId?: string;
}

export interface SubscriptionPlanSpec {
  id: SubscriptionPlanId;
  name: string;
  audience: string;
  tagline: string;
  monthlyPriceUsd: number;
  seatLimit: number | null; // null = Unlimited
  invoiceLimit: number | null; // null = Unlimited
  aiCreditsLimit: number | null; // null = Unlimited
  supportSla: string;
  features: string[];
  highlighted?: boolean;
}

export interface SubscriptionState {
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
  aiCreditsUsed: number;
  renewsOn: string;
  cardBrand: string;
  lastFourCard: string;
  billingContact: string;
}

export type AuthProvider = 'Google' | 'Email' | 'Demo';

export interface AuthSession {
  name: string;
  email: string;
  organization: string;
  avatarInitials: string;
  avatarUrl?: string;
  role: UserRole;
  authProvider: AuthProvider;
  signedInAt: string;
}
