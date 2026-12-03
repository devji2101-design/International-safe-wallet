import { useCallback, useEffect, useState } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import {
  CHAINS,
  TOKENS,
  TOKEN_PRICES_USD,
  FIAT_CURRENCIES,
  type ChainId,
  type FiatCurrency,
} from './config';

export interface BalanceRow {
  chain: ChainId;
  token: string;
  amount: number;
}

export interface SwapRow {
  id: string;
  from_token: string;
  to_token: string;
  from_amount: number;
  to_amount: number;
  fee_percent: number;
  fee_amount: number;
  fee_receiver: string;
  created_at: string;
}

const FIAT_RATES: Record<FiatCurrency, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.67,
  INR: 83.2,
};

const API_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/wallet-api`;

export function useWallet() {
  const { user, authenticated, ready, logout, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const [balances, setBalances] = useState<BalanceRow[]>([]);
  const [swaps, setSwaps] = useState<SwapRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState<FiatCurrency>('USD');

  const wallet = wallets.find((w) => w.walletClientType === 'privy') ?? wallets[0];
  const address = (user?.wallet?.address ?? wallet?.address ?? null)?.toLowerCase() ?? null;

  const apiCall = useCallback(
    async (path: string, body?: unknown) => {
      const token = await getAccessToken();
      const res = await fetch(`${API_BASE}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Request failed');
      }
      return data;
    },
    [getAccessToken]
  );

  const applyState = useCallback((data: { balances: BalanceRow[]; swaps: SwapRow[] }) => {
    setBalances(
      (data.balances ?? []).map((b) => ({ chain: b.chain, token: b.token, amount: Number(b.amount) }))
    );
    setSwaps(
      (data.swaps ?? []).map((s) => ({
        ...s,
        from_amount: Number(s.from_amount),
        to_amount: Number(s.to_amount),
        fee_amount: Number(s.fee_amount),
        fee_percent: Number(s.fee_percent),
      }))
    );
  }, []);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiCall('/state');
      applyState(data);
    } catch (e) {
      console.error('Failed to load wallet state', e);
    } finally {
      setLoading(false);
    }
  }, [apiCall, applyState]);

  useEffect(() => {
    if (authenticated && address) loadState();
    if (!authenticated) {
      setBalances([]);
      setSwaps([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, address]);

  const totalUsd = balances.reduce(
    (sum, b) => sum + b.amount * (TOKEN_PRICES_USD[b.token] ?? 0),
    0
  );

  const fiatRate = FIAT_RATES[currency];

  const formatFiat = useCallback(
    (usd: number, opts?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
        ...opts,
      }).format(usd * fiatRate),
    [currency, fiatRate]
  );

  const getTokenBalance = useCallback(
    (token: string) => balances.filter((b) => b.token === token).reduce((s, b) => s + b.amount, 0),
    [balances]
  );

  const getBalanceForChain = useCallback(
    (token: string, chain: ChainId) =>
      balances.find((b) => b.token === token && b.chain === chain)?.amount ?? 0,
    [balances]
  );

  // All mutations go through the verified server function; it recomputes
  // amounts and fees server-side and returns fresh balances.
  const executeSwap = useCallback(
    async (args: { fromToken: string; toToken: string; amount: number }) => {
      const data = await apiCall('/swap', args);
      applyState(data);
      return data.swap as { feeAmount: number; toAmount: number; fromAmount: number };
    },
    [apiCall, applyState]
  );

  const executeTrade = useCallback(
    async (args: { mode: 'buy' | 'sell'; token: string; amount: number }) => {
      const data = await apiCall('/trade', args);
      applyState({ balances: data.balances, swaps });
    },
    [apiCall, applyState, swaps]
  );

  const executeSend = useCallback(
    async (args: { token: string; amount: number; recipient: string }) => {
      const data = await apiCall('/send', args);
      applyState({ balances: data.balances, swaps });
    },
    [apiCall, applyState, swaps]
  );

  return {
    user,
    authenticated,
    ready,
    logout,
    address,
    wallet,
    balances,
    swaps,
    loading,
    currency,
    setCurrency,
    totalUsd,
    formatFiat,
    getTokenBalance,
    getBalanceForChain,
    executeSwap,
    executeTrade,
    executeSend,
    chains: CHAINS,
    tokens: TOKENS,
    fiatCurrencies: FIAT_CURRENCIES,
  };
}
