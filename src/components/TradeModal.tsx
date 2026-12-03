import { useState } from 'react';
import { Loader2, CheckCircle2, ShoppingBag, Download, AlertTriangle } from 'lucide-react';
import { TOKENS, TOKEN_PRICES_USD } from '../lib/config';
import type { useWallet } from '../lib/useWallet';

export default function TradeModal({
  w,
  mode,
  onClose,
}: {
  w: ReturnType<typeof useWallet>;
  mode: 'buy' | 'sell';
  onClose: () => void;
}) {
  const { formatFiat, executeTrade, getTokenBalance } = w;
  const [token, setToken] = useState('USDT');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numAmount = Number(amount) || 0;
  const usd = numAmount * (TOKEN_PRICES_USD[token] ?? 0);
  const balance = getTokenBalance(token);

  const valid = mode === 'buy' ? numAmount > 0 : numAmount > 0 && numAmount <= balance;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await executeTrade({ mode, token, amount: numAmount });
      setDone(true);
    } catch (e) {
      console.error(e);
      setError(mode === 'buy' ? 'The purchase could not be completed.' : 'The sale could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const Icon = mode === 'buy' ? ShoppingBag : Download;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
            <h3 className="mt-4 text-lg font-semibold">{mode === 'buy' ? 'Purchase complete' : 'Sale complete'}</h3>
            <p className="mt-2 text-sm text-slate-400">
              {mode === 'buy'
                ? `${numAmount} ${token} has been added to your wallet.`
                : `${numAmount} ${token} has been sold for ${formatFiat(usd)}.`}
            </p>
            <button onClick={onClose} className="mt-6 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${mode === 'buy' ? 'bg-emerald-500/15' : 'bg-amber-500/15'}`}>
                <Icon className={`w-4.5 h-4.5 w-[18px] h-[18px] ${mode === 'buy' ? 'text-emerald-400' : 'text-amber-400'}`} />
              </div>
              <h3 className="text-lg font-semibold">{mode === 'buy' ? 'Buy crypto' : 'Sell crypto'}</h3>
            </div>

            <label className="mt-4 block text-xs text-slate-400">
              {mode === 'buy' ? 'Amount to buy' : 'Amount to sell'}
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 min-w-0 rounded-xl bg-slate-800/60 border border-white/10 px-4 py-3 text-sm outline-none focus:border-emerald-500/50 transition-colors"
              />
              <select
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="rounded-xl bg-slate-800 border border-white/10 px-3 text-sm font-semibold outline-none"
              >
                {Object.keys(TOKENS).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="mt-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex justify-between text-sm">
              <span className="text-slate-400">{mode === 'buy' ? 'You pay' : 'You receive'}</span>
              <span className="font-semibold">{formatFiat(usd)}</span>
            </div>

            {mode === 'sell' && (
              <p className="mt-2 text-xs text-slate-500">
                Balance: {balance.toFixed(6)} {token}
              </p>
            )}

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-sm text-red-400">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={submit}
              disabled={!valid || busy}
              className={`mt-5 w-full rounded-xl font-semibold py-3.5 transition-all active:scale-[0.98] ${
                valid && !busy
                  ? mode === 'buy'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                </span>
              ) : mode === 'buy' ? (
                `Buy ${numAmount > 0 ? numAmount : ''} ${token}`.trim()
              ) : (
                `Sell ${numAmount > 0 ? numAmount : ''} ${token}`.trim()
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
