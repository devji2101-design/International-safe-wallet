import { useMemo, useState } from 'react';
import { ArrowDown, Flame, Info, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  TOKENS,
  TOKEN_PRICES_USD,
  FEE_BPS,
  FEE_RECEIVER,
} from '../lib/config';
import type { useWallet } from '../lib/useWallet';

interface Props {
  w: ReturnType<typeof useWallet>;
  onClose: () => void;
}

export default function SwapModal({ w, onClose }: Props) {
  const { getTokenBalance, formatFiat, executeSwap, address } = w;
  const symbols = Object.keys(TOKENS);

  const [fromToken, setFromToken] = useState('USDT');
  const [toToken, setToToken] = useState('ETH');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ fromAmount: number; toAmount: number; feeAmount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const numAmount = Number(amount) || 0;
  const fromBalance = getTokenBalance(fromToken);

  // Quote: from_amount -> USD (shared via USDT peg) -> to_amount, minus 1% fee
  const quote = useMemo(() => {
    const priceIn = TOKEN_PRICES_USD[fromToken] ?? 0;
    const priceOut = TOKEN_PRICES_USD[toToken] ?? 0;
    const usdIn = numAmount * priceIn;
    const grossOut = priceOut > 0 ? usdIn / priceOut : 0;
    const feeAmount = numAmount * (FEE_BPS / 100);       // fee taken in from_token
    const feeUsd = feeAmount * priceIn;
    const netOut = grossOut * (1 - FEE_BPS / 100);
    return { usdIn, grossOut, feeAmount, feeUsd, netOut, priceIn, priceOut };
  }, [fromToken, toToken, numAmount]);

  const valid = numAmount > 0 && numAmount <= fromBalance && fromToken !== toToken;

  const switchSide = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setAmount('');
  };

  const doSwap = async () => {
    if (!valid || !address) return;
    setBusy(true);
    setError(null);
    try {
      const result = await executeSwap({
        fromToken,
        toToken,
        amount: numAmount,
      });
      setDone({
        fromAmount: numAmount,
        toAmount: result.toAmount,
        feeAmount: result.feeAmount,
      });
    } catch (e) {
      console.error(e);
      setError('The swap could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const Select = ({ value, onChange, exclude }: { value: string; onChange: (v: string) => void; exclude: string }) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-lg pl-2 pr-7 py-1.5 text-sm font-semibold cursor-pointer outline-none transition-colors"
      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center' }}
    >
      {symbols.filter((s) => s !== exclude).map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl p-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
            <h3 className="mt-4 text-lg font-semibold">Swap complete</h3>
            <p className="mt-2 text-sm text-slate-400">
              You swapped {done.fromAmount} {fromToken} for {done.toAmount.toFixed(6)} {toToken}.
              The 1% fee ({done.feeAmount.toPrecision(4)} {fromToken}) was routed to the platform
              fee receiver.
            </p>
            <button
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Swap</h3>
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-1">
                <Flame className="w-3 h-3" /> 1% platform fee
              </span>
            </div>

            {/* from */}
            <div className="mt-4 rounded-xl bg-slate-800/60 border border-white/10 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">You pay</span>
                <span className="text-xs text-slate-400">
                  Balance: {fromBalance.toFixed(6)} {fromToken}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-2xl font-semibold outline-none placeholder:text-slate-600"
                />
                <Select value={fromToken} onChange={setFromToken} exclude={toToken} />
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xs text-slate-500">≈ {formatFiat(quote.usdIn)}</span>
                {fromBalance > 0 && (
                  <button
                    onClick={() => setAmount(String(fromBalance))}
                    className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    MAX
                  </button>
                )}
              </div>
            </div>

            <div className="relative h-2 flex justify-center items-center -my-1">
              <button
                onClick={switchSide}
                className="z-10 w-9 h-9 rounded-lg bg-slate-700 hover:bg-slate-600 border-4 border-slate-900 flex items-center justify-center transition-all active:rotate-180 duration-200"
              >
                <ArrowDown className="w-4 h-4 text-slate-200" />
              </button>
            </div>

            {/* to */}
            <div className="rounded-xl bg-slate-800/60 border border-white/10 p-4">
              <span className="text-xs text-slate-400">You receive (after 1% fee)</span>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="flex-1 min-w-0 text-2xl font-semibold text-emerald-400 truncate">
                  {quote.netOut > 0 ? quote.netOut.toFixed(6) : '0.00'}
                </span>
                <Select value={toToken} onChange={setToToken} exclude={fromToken} />
              </div>
              <span className="mt-1 block text-xs text-slate-500">
                ≈ {formatFiat(quote.netOut * (TOKEN_PRICES_USD[toToken] ?? 0))}
              </span>
            </div>

            {/* fee breakdown */}
            <div className="mt-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Info className="w-3.5 h-3.5" /> Fee breakdown
              </div>
              <div className="mt-2.5 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>You send</span>
                  <span>{numAmount || '0'} {fromToken}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Platform fee (1%)</span>
                  <span className="text-amber-400">
                    −{quote.feeAmount > 0 ? quote.feeAmount.toPrecision(4) : '0'} {fromToken}
                    <span className="text-slate-500 ml-1">({formatFiat(quote.feeUsd)})</span>
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Rate</span>
                  <span>1 {fromToken} ≈ {(quote.priceOut > 0 ? quote.priceIn / quote.priceOut : 0).toFixed(6)} {toToken}</span>
                </div>
                <div className="border-t border-white/10 pt-2 flex justify-between font-semibold">
                  <span>You receive</span>
                  <span className="text-emerald-400">{quote.netOut > 0 ? quote.netOut.toFixed(6) : '0'} {toToken}</span>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                The 1% fee is collected on every exchange and sent directly to the platform fee
                receiver at <span className="font-mono break-all">{FEE_RECEIVER}</span>.
              </p>
            </div>

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-sm text-red-400">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={doSwap}
              disabled={!valid || busy}
              className={`mt-4 w-full rounded-xl font-semibold py-3.5 transition-all duration-150 active:scale-[0.98] ${
                valid && !busy
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Swapping...
                </span>
              ) : numAmount > fromBalance && fromBalance >= 0
                ? 'Insufficient balance'
                : fromToken === toToken
                  ? 'Pick different tokens'
                  : numAmount <= 0
                    ? 'Enter an amount'
                    : `Swap ${fromToken} for ${toToken}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
