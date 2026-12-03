import type { PublicClient } from 'viem';

export const PRIVY_APP_ID = import.meta.env.VITE_PRIVY_APP_ID as string;

export const FEE_BPS = 100; // 1% platform fee on every swap
export const FEE_RECEIVER = '0x000000000000000000000000000000000000dEaD';

export type ChainId = 'ethereum' | 'bsc' | 'polygon';

export interface ChainInfo {
  id: ChainId;
  name: string;
  short: string;
  explorer: string;
}

export const CHAINS: Record<ChainId, ChainInfo> = {
  ethereum: { id: 'ethereum', name: 'Ethereum', short: 'ETH', explorer: 'https://etherscan.io' },
  bsc: { id: 'bsc', name: 'BNB Chain', short: 'BSC', explorer: 'https://bscscan.com' },
  polygon: { id: 'polygon', name: 'Polygon', short: 'POL', explorer: 'https://polygonscan.com' },
};

export interface TokenInfo {
  symbol: string;
  name: string;
  chains: ChainId[];
  icon: string;
  color: string;
}

export const TOKENS: Record<string, TokenInfo> = {
  ETH: { symbol: 'ETH', name: 'Ethereum', chains: ['ethereum'], icon: 'Ξ', color: '#627EEA' },
  BNB: { symbol: 'BNB', name: 'BNB', chains: ['bsc'], icon: '◆', color: '#F3BA2F' },
  MATIC: { symbol: 'MATIC', name: 'Polygon', chains: ['polygon'], icon: '⬡', color: '#8247E5' },
  USDT: { symbol: 'USDT', name: 'Tether', chains: ['ethereum', 'bsc', 'polygon'], icon: '₮', color: '#26A17B' },
};

export const FIAT_CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'INR'] as const;
export type FiatCurrency = (typeof FIAT_CURRENCIES)[number];

export const FIAT_META: Record<FiatCurrency, { symbol: string; label: string }> = {
  USD: { symbol: '$', label: 'US Dollar' },
  EUR: { symbol: '€', label: 'Euro' },
  GBP: { symbol: '£', label: 'British Pound' },
  AED: { symbol: 'د.إ', label: 'UAE Dirham' },
  INR: { symbol: '₹', label: 'Indian Rupee' },
};

// USD prices used for fiat conversion and swap quoting (mock market rates)
export const TOKEN_PRICES_USD: Record<string, number> = {
  ETH: 3400,
  BNB: 610,
  MATIC: 0.9,
  USDT: 1,
};

// Mock token balances used to seed a new wallet
export const SEED_BALANCES: Record<string, Record<ChainId, number>> = {
  ETH: { ethereum: 1.25, bsc: 0, polygon: 0 },
  BNB: { ethereum: 0, bsc: 3.4, polygon: 0 },
  MATIC: { ethereum: 0, bsc: 0, polygon: 520 },
  USDT: { ethereum: 1250, bsc: 400, polygon: 2100 },
};

export const SUPPORTED_SWAP_PAIRS = ['ETH', 'BNB', 'MATIC', 'USDT'];
