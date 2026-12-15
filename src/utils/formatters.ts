import { CurrencyCode } from '../types/business';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  rateFromUsd: number;
  label: string;
  decimals: number;
  spaceAfterSymbol?: boolean;
}

export const CURRENCY_LIST: CurrencyCode[] = [
  'USD',
  'INR',
  'GBP',
  'EUR',
  'AED',
  'SAR',
  'AUD',
  'CAD',
  'SGD',
  'JPY',
];

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
    rateFromUsd: 1,
    label: '$ USD',
    decimals: 2,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN',
    rateFromUsd: 84.5,
    label: '₹ INR',
    decimals: 2,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    locale: 'en-GB',
    rateFromUsd: 0.79,
    label: '£ GBP',
    decimals: 2,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    locale: 'en-IE',
    rateFromUsd: 0.92,
    label: '€ EUR',
    decimals: 2,
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    name: 'UAE Dirham',
    locale: 'en-US',
    rateFromUsd: 3.67,
    label: 'د.إ AED',
    decimals: 2,
    spaceAfterSymbol: true,
  },
  SAR: {
    code: 'SAR',
    symbol: '﷼',
    name: 'Saudi Riyal',
    locale: 'en-US',
    rateFromUsd: 3.75,
    label: '﷼ SAR',
    decimals: 2,
    spaceAfterSymbol: true,
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    locale: 'en-AU',
    rateFromUsd: 1.54,
    label: 'A$ AUD',
    decimals: 2,
  },
  CAD: {
    code: 'CAD',
    symbol: 'C$',
    name: 'Canadian Dollar',
    locale: 'en-CA',
    rateFromUsd: 1.4,
    label: 'C$ CAD',
    decimals: 2,
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    locale: 'en-SG',
    rateFromUsd: 1.34,
    label: 'S$ SGD',
    decimals: 2,
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    locale: 'ja-JP',
    rateFromUsd: 153,
    label: '¥ JPY',
    decimals: 0,
  },
};

export function convertFromUsd(amountUsd: number, currency: CurrencyCode = 'USD'): number {
  const cfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  return amountUsd * cfg.rateFromUsd;
}

export function convertToUsd(amountInCurrency: number, currency: CurrencyCode = 'USD'): number {
  const cfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  return cfg.rateFromUsd > 0 ? amountInCurrency / cfg.rateFromUsd : amountInCurrency;
}

function formatNumberWithSymbol(
  value: number,
  config: CurrencyConfig,
  minFractionDigits: number,
  maxFractionDigits: number
): string {
  const isNeg = value < 0;
  const absVal = Math.abs(value);
  const formattedNumber = new Intl.NumberFormat(config.locale, {
    minimumFractionDigits: minFractionDigits,
    maximumFractionDigits: maxFractionDigits,
  }).format(absVal);
  const gap = config.spaceAfterSymbol ? ' ' : '';
  return `${isNeg ? '-' : ''}${config.symbol}${gap}${formattedNumber}`;
}

export function formatCurrency(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const config = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const converted = amountUsd * config.rateFromUsd;
  return formatNumberWithSymbol(converted, config, 0, 0);
}

export function formatCurrencyPrecise(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const config = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const converted = amountUsd * config.rateFromUsd;
  return formatNumberWithSymbol(converted, config, config.decimals, config.decimals);
}

export function formatCompactCurrency(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const config = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const val = amountUsd * config.rateFromUsd;
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  const gap = config.spaceAfterSymbol ? ' ' : '';

  if (currency === 'INR') {
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(1)}Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(1)}L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${Math.round(abs / 1_000)}k`;
    }
    return `${sign}₹${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) {
    return `${sign}${config.symbol}${gap}${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${config.symbol}${gap}${Math.round(abs / 1_000)}k`;
  }
  return `${sign}${config.symbol}${gap}${Math.round(abs)}`;
}

export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
}
