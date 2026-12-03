import { PRIVY_APP_ID } from './config';
import { PrivyProvider } from '@privy-io/react-auth';
import type { ReactNode } from 'react';

export default function PrivyAuthProvider({ children }: { children: ReactNode }) {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        // Automatically create an embedded wallet for every new user
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
          showWalletUIs: true,
        },
        loginMethods: ['email', 'sms', 'google', 'wallet'],
        loginMethodsAndOptional: ['passkey'],
        passkeyConfig: {
          passkeyBeforeCreation: 'optional',
        },
        appearance: {
          theme: 'dark',
          accentColor: '#10b981',
          logo: 'https://cdn-icons-png.flaticon.com/512/825/825588.png',
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
