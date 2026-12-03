import { useState } from 'react';
import { Send as SendIcon, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { TOKENS } from '../lib/config';
import type { useWallet } from '../lib/useWallet';

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

export default function SendModal({ w, onClose }: { w: ReturnType<typeof useWallet>; onClose: () => void }) {
  const { getTokenBalance, executeSend, address } = w;
  const [token, setToken] = useState('USDT');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numAmount = Number(amount) || 0;
  const balance = getTokenBalance(token);

  const valid =
    ADDRESS_RE.test(recipient) &&
    numAmount > 0 &&
    numAmount <= balance &&
    recipient.toLowerCase() !== (address ?? '').toLowerCase();

  const send = async () => {
    if (!valid || !address) return;
    setBusy(true);
    setError(null);
    try {
      await executeSend({ token, amount: numAmount, recipient });
      setDone(true);
    } catch (e) {
      console.error(e);
      setError('The transfer could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
            <h3 className="mt-4 text-lg font-semibold">Sent</h3>
            <p className="mt-2 text-sm text-slate-400">
              {numAmount} {token} is on its way to <span className="font-mono text-xs">{recipient.slice(0, 10)}...{recipient.slice(-6)}</span>.
            </p>
            <button onClick={onClose} className="mt-6 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className="text-lg font-semibold">Send crypto</h3>

            <label className="mt-4 block text-xs text-slate-400">Recipient address</label>
            <input
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="0x..."
              className="mt-1.5 w-full rounded-xl bg-slate-800/60 border border-white/10 px-4 py-3 text-sm font-mono outline-none focus:border-emerald-500/50 transition-colors"
            />
            {recipient.length > 0 && !ADDRESS_RE.test(recipient) && (
              <p className="mt-1.5 text-xs text-amber-400">Enter a valid 0x wallet address</p>
            )}

            <label className="mt-4 block text-xs text-slate-400">Amount</label>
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
            <div className="mt-1.5 flex justify-between text-xs text-slate-500">
              <span>Balance: {balance.toFixed(6)} {token}</span>
              {balance > 0 && (
                <button onClick={() => setAmount(String(balance))} className="text-emerald-400 hover:text-emerald-300 font-medium">
                  MAX
                </button>
              )}
            </div>

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-sm text-red-400">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={send}
              disabled={!valid || busy}
              className={`mt-5 w-full rounded-xl font-semibold py-3.5 transition-all active:scale-[0.98] ${
                valid && !busy
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <SendIcon className="w-4 h-4" /> Send {numAmount > 0 ? `${numAmount} ${token}` : ''}
                </span>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
