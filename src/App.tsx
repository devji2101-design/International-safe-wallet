import { usePrivy } from '@privy-io/react-auth';
import PrivyAuthProvider from './lib/PrivyAuthProvider';
import Login from './components/Login';
import WalletHome from './components/WalletHome';
import { useWallet } from './lib/useWallet';
import { Loader2 } from 'lucide-react';

function WalletApp() {
  const { ready, authenticated } = usePrivy();
  const w = useWallet();

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  if (!authenticated) return <Login />;
  return <WalletHome w={w} />;
}

export default function App() {
  return (
    <PrivyAuthProvider>
      <WalletApp />
    </PrivyAuthProvider>
  );
}
