import { useMemo, useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import {
  ArrowLeftRight,
  Send,
  Download,
  ShoppingBag,
  LogOut,
  ChevronDown,
  Copy,
  Check,
  Wallet as WalletIcon,
} from 'lucide-react';
import {
  CHAINS,
  TOKENS,
  TOKEN_PRICES_USD,
  FIAT_CURRENCIES,
  FIAT_META,
  type ChainId,
  type FiatCurrency,
} from '../lib/config';
import type { useWallet } from '../lib/useWallet';
import SwapModal from './SwapModal';
import SendModal from './SendModal';
import ReceiveModal from './ReceiveModal';
import TradeModal from './TradeModal';

type ModalKind = 'swap' | 'send' | 'receive' | 'buy' | 'sell' | null;

export default function WalletHome({ w }: { w: ReturnType<typeof useWallet> }) {
  const { logout } = usePrivy();
  const [modal, setModal] = useState<ModalKind>(null);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { address, balances, currency, setCurrency, formatFiat, totalUsd } = w;

  const grouped = useMemo(() => {
    const byToken = new Map<string, { symbol: string; total: number; perChain: { chain: ChainId; amount: number }[] }>();
    for (const b of balances) {
      if (b.amount <= 0 && !byToken.has(b.token)) continue;
      const entry = byToken.get(b.token) ?? {
        symbol: b.token,
        total: 0,
        perChain: [],
      };
      entry.total += b.amount;
      entry.perChain.push({ chain: b.chain, amount: b.amount });
      byToken.set(b.token, entry);
    }
    return Array.from(byToken.values()).sort(
      (a, b) => b.total * TOKEN_PRICES_USD[b.symbol] - a.total * TOKEN_PRICES_USD[a.symbol]
    );
  }, [balances]);

  const copyAddress = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const actions: { kind: Exclude<ModalKind, null>; label: string; icon: typeof Send; primary?: boolean }[] = [
    { kind: 'buy', label: 'Buy', icon: ShoppingBag, primary: true },
    { kind: 'sell', label: 'Sell', icon: Download },
    { kind: 'swap', label: 'Swap', icon: ArrowLeftRight },
    { kind: 'send', label: 'Send', icon: Send },
    { kind: 'receive', label: 'Receive', icon: Download },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* header */}
      <header className="sticky top-0 z-20 bg-slate-950/90 backdrop-blur border-b border-white/5">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
              <WalletIcon className="w-4.5 h-4.5 w-[18px] h-[18px] text-white" />
            </div>
            <span className="font-semibold text-sm tracking-tight">International Safe Wallet</span>
          </div>
          <div className="flex items-center gap-2">
            {/* currency selector */}
            <div className="relative">
              <button
                onClick={() => setCurrencyOpen((v) => !v)}
                className="flex items-center gap-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-xs font-medium transition-colors"
              >
                {currency}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {currencyOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setCurrencyOpen(false)} />
                  <div className="absolute right-0 mt-2 w-40 z-20 rounded-xl bg-slate-900 border border-white/10 shadow-2xl overflow-hidden">
                    {FIAT_CURRENCIES.map((c: FiatCurrency) => (
                      <button
                        key={c}
                        onClick={() => {
                          setCurrency(c);
                          setCurrencyOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm transition-colors hover:bg-white/5 ${c === currency ? 'text-emerald-400' : 'text-slate-200'}`}
                      >
                        <span>{FIAT_META[c].symbol} {c}</span>
                        <span className="text-[10px] text-slate-500">{FIAT_META[c].label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button
              onClick={logout}
              className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 p-1.5 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4 text-slate-300" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pb-28">
        {/* balance card */}
        <section className="mt-6 rounded-2xl bg-gradient-to-br from-emerald-900/60 via-slate-900 to-slate-900 border border-emerald-500/20 p-6 shadow-xl shadow-emerald-950/50">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total balance</p>
          <p className="mt-1.5 text-4xl font-bold tracking-tight">{formatFiat(totalUsd)}</p>
          <button
            onClick={copyAddress}
            className="mt-3 flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <span className="font-mono">
              {address ? `${address.slice(0, 10)}...${address.slice(-8)}` : '...'}
            </span>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied && <span className="text-emerald-400">Copied</span>}
          </button>
        </section>

        {/* action buttons */}
        <section className="mt-5 grid grid-cols-5 gap-2">
          {actions.map(({ kind, label, icon: Icon, primary }) => (
            <button
              key={kind}
              onClick={() => setModal(kind)}
              className={`flex flex-col items-center gap-1.5 rounded-xl py-3 transition-all duration-150 active:scale-95 ${
                primary
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20'
                  : 'bg-white/5 border border-white/10 hover:bg-white/10 text-slate-100'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          ))}
        </section>

        {/* assets */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Assets</h2>
          <div className="mt-3 space-y-2">
            {grouped.length === 0 && (
              <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-6 text-center text-sm text-slate-400">
                No assets yet — buy or receive crypto to get started.
              </div>
            )}
            {grouped.map((t) => {
              const meta = TOKENS[t.symbol];
              const usd = t.total * TOKEN_PRICES_USD[t.symbol];
              return (
                <div
                  key={t.symbol}
                  className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-4 py-3.5 hover:bg-white/[0.07] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.icon}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{meta.name}</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {t.perChain.map((pc) => (
                          <span
                            key={pc.chain}
                            className="text-[10px] text-slate-400 bg-white/5 rounded px-1.5 py-0.5"
                          >
                            {CHAINS[pc.chain].short} {pc.amount >= 0.0001 ? pc.amount.toFixed(4).replace(/\.?0+$/, '') : '<0.0001'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatFiat(usd)}</p>
                    <p className="text-xs text-slate-400">
                      {t.total.toFixed(6).replace(/\.?0+$/, '')} {t.symbol}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {modal === 'swap' && <SwapModal w={w} onClose={() => setModal(null)} />}
      {modal === 'send' && <SendModal w={w} onClose={() => setModal(null)} />}
      {modal === 'receive' && <ReceiveModal w={w} onClose={() => setModal(null)} />}
      {(modal === 'buy' || modal === 'sell') && (
        <TradeModal w={w} mode={modal} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
