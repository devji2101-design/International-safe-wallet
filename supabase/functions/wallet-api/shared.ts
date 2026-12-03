export const FEE_BPS = 100; // 1% platform fee on every swap
export const FEE_RECEIVER = '0x000000000000000000000000000000000000dEaD';

export const TOKEN_PRICES_USD: Record<string, number> = {
  ETH: 3400,
  BNB: 610,
  MATIC: 0.9,
  USDT: 1,
};

export const SEED_BALANCES: Record<string, Record<ChainId, number>> = {
  ETH: { ethereum: 1.25, bsc: 0, polygon: 0 },
  BNB: { ethereum: 0, bsc: 3.4, polygon: 0 },
  MATIC: { ethereum: 0, bsc: 0, polygon: 520 },
  USDT: { ethereum: 1250, bsc: 400, polygon: 2100 },
};

export const TOKENS: Record<string, { chains: ChainId[] }> = {
  ETH: { chains: ['ethereum'] },
  BNB: { chains: ['bsc'] },
  MATIC: { chains: ['polygon'] },
  USDT: { chains: ['ethereum', 'bsc', 'polygon'] },
};

export const VALID_CHAINS: ChainId[] = ['ethereum', 'bsc', 'polygon'];
export type ChainId = 'ethereum' | 'bsc' | 'polygon';

export const VALID_TOKENS = ['ETH', 'BNB', 'MATIC', 'USDT'];

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
    },
  });
}

const INTROSPECTION_URL = 'https://auth.privy.io/api/v1/token/verify';
const PRIVY_APP_ID = Deno.env.get('PRIVY_APP_ID') ?? 'cmx7w5e3000250hjtgl';

export interface PrivyClaims {
  address: string;
  subject: string;
}

export async function verifyPrivyToken(req: Request): Promise<PrivyClaims | null> {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;

  try {
    const res = await fetch(INTROSPECTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'privy-app-id': PRIVY_APP_ID,
        'Authorization': `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const body = await res.json();
    const address: string | undefined = body?.wallet?.address ?? body?.user?.wallet?.address ?? undefined;
    const subject: string | undefined = body?.user?.id ?? body?.sub ?? undefined;
    if (!address || !subject) return null;
    return { address: address.toLowerCase(), subject };
  } catch {
    return null;
  }
}

export async function getOrCreateWallet(
  admin: ReturnType<typeof import('npm:@supabase/supabase-js@2').createClient>,
  address: string
) {
  let { data } = await admin
    .from('wallet_balances')
    .select('chain, token, amount')
    .eq('wallet_address', address);

  if (!data || data.length === 0) {
    const rows = Object.entries(SEED_BALANCES).flatMap(([token, perChain]) =>
      Object.entries(perChain)
        .filter(([, amt]) => amt > 0)
        .map(([chain, amt]) => ({
          wallet_address: address,
          chain,
          token,
          amount: amt,
        }))
    );
    const { error: insertError } = await admin.from('wallet_balances').insert(rows);
    if (insertError) throw insertError;
    data = rows;
  }

  return data.map((r) => ({ chain: r.chain as ChainId, token: r.token, amount: Number(r.amount) }));
}

export function quoteSwap(fromToken: string, toToken: string, amount: number) {
  const priceIn = TOKEN_PRICES_USD[fromToken] ?? 0;
  const priceOut = TOKEN_PRICES_USD[toToken] ?? 0;
  const usdIn = amount * priceIn;
  const grossOut = priceOut > 0 ? usdIn / priceOut : 0;
  const feeAmount = amount * (FEE_BPS / 100);
  const netOut = grossOut * (1 - FEE_BPS / 100);
  return { usdIn, grossOut, feeAmount, netOut, priceIn, priceOut };
}

export function homeChain(token: string): ChainId {
  return TOKENS[token].chains[0];
}

export { FEE_BPS, FEE_RECEIVER };
