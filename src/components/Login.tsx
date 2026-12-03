import { useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { ShieldCheck, Fingerprint, Mail, Smartphone, Globe } from 'lucide-react';

export default function Login() {
  const { login } = usePrivy();
  const [hovered, setHovered] = useState(false);

  const methods = [
    { icon: Mail, label: 'Email' },
    { icon: Smartphone, label: 'Phone / SMS' },
    { icon: Globe, label: 'Google' },
    { icon: Fingerprint, label: 'Passkey (Face / Fingerprint)' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-sm text-center">
        <div
          className={`mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 transition-transform duration-300 ${hovered ? 'scale-105 rotate-3' : ''}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <ShieldCheck className="w-10 h-10 text-white" strokeWidth={2.2} />
        </div>

        <h1 className="mt-6 text-3xl font-bold text-white leading-tight">
          International Safe Wallet
        </h1>
        <p className="mt-3 text-slate-400 text-[15px] leading-relaxed">
          Your secure, global, multi-chain crypto wallet. Hold, swap, send and receive ETH, BNB,
          Polygon and USDT — in your currency.
        </p>

        <div className="mt-8 space-y-2.5 text-left">
          {methods.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-2.5"
            >
              <Icon className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-slate-200">{label}</span>
            </div>
          ))}
        </div>

        <button
          onClick={() => login()}
          className="mt-8 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold py-3.5 transition-all duration-150 shadow-lg shadow-emerald-500/30"
        >
          Sign in / Create wallet
        </button>

        <p className="mt-5 text-xs text-slate-500">
          A secure embedded wallet is created automatically for new users.
        </p>
      </div>
    </div>
  );
}
