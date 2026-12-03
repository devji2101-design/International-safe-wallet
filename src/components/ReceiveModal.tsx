import { Copy, Check, QrCode, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { CHAINS } from '../lib/config';
import type { useWallet } from '../lib/useWallet';

export default function ReceiveModal({ w, onClose }: { w: ReturnType<typeof useWallet>; onClose: () => void }) {
  const { address } = w;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold">Receive crypto</h3>
        <p className="mt-1 text-sm text-slate-400">
          Share your wallet address to receive ETH, BNB, MATIC or USDT on any supported chain.
        </p>

        <div className="mt-5 flex flex-col items-center rounded-xl bg-slate-800/60 border border-white/10 p-6">
          <div className="w-40 h-40 rounded-xl bg-white p-3 flex items-center justify-center">
            {address && (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(address)}`}
                alt="Wallet QR code"
                className="w-full h-full"
              />
            )}
          </div>
          <QrCode className="hidden" />
          <p className="mt-4 text-center text-xs font-mono text-slate-300 break-all leading-relaxed">
            {address}
          </p>
        </div>

        <button
          onClick={copy}
          className="mt-4 w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 transition-colors active:scale-[0.98]"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Address copied' : 'Copy address'}
        </button>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {Object.values(CHAINS).map((c) => (
            <div key={c.id} className="rounded-lg bg-white/5 border border-white/10 px-2 py-2 text-center">
              <p className="text-xs font-semibold">{c.name}</p>
              <a
                href={`${c.explorer}/address/${address}`}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] text-emerald-400 hover:text-emerald-300"
              >
                View explorer <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
