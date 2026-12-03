import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

import { json, verifyPrivyToken, getOrCreateWallet, quoteSwap, homeChain, VALID_TOKENS, FEE_BPS, FEE_RECEIVER } from './shared.ts';

export function cors(req: Request) {
  if (req.method === 'OPTIONS') {
    return json({});
  }
  return null;
}

Deno.serve(async (req: Request) => {
  const pre = cors(req);
  if (pre) return pre;

  try {
    const claims = await verifyPrivyToken(req);
    if (!claims) return json({ error: 'Unauthorized' }, 401);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const url = new URL(req.url);
    const route = url.pathname.split('/').pop();
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

    // GET /wallet-api/state — balances + swap history
    if (req.method === 'GET' && route === 'state') {
      const balances = await getOrCreateWallet(admin, claims.address);
      const { data: swaps } = await admin
        .from('swaps')
        .select('*')
        .eq('wallet_address', claims.address)
        .order('created_at', { ascending: false })
        .limit(25);
      return json({ balances, swaps: swaps ?? [] });
    }

    // POST /wallet-api/swap — apply 1% fee, execute, record
    if (req.method === 'POST' && route === 'swap') {
      const { fromToken, toToken, amount } = body as { fromToken?: string; toToken?: string; amount?: number };
      if (!fromToken || !toToken || !VALID_TOKENS.includes(fromToken) || !VALID_TOKENS.includes(toToken)) {
        return json({ error: 'Invalid token' }, 400);
      }
      if (fromToken === toToken) return json({ error: 'Pick different tokens' }, 400);
      if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0 || amount > 1e9) {
        return json({ error: 'Invalid amount' }, 400);
      }

      const balances = await getOrCreateWallet(admin, claims.address);
      const chain = homeChain(fromToken);
      const row = balances.find((b) => b.token === fromToken && b.chain === chain);
      const available = row?.amount ?? 0;
      if (available < amount) return json({ error: 'Insufficient balance' }, 400);

      const q = quoteSwap(fromToken, toToken, amount);
      const toChain = homeChain(toToken);

      const fromBal = balances.find((b) => b.token === fromToken && b.chain === chain)!;
      const { error: e1 } = await admin
        .from('wallet_balances')
        .update({ amount: fromBal.amount - amount, updated_at: new Date().toISOString() })
        .eq('wallet_address', claims.address)
        .eq('token', fromToken)
        .eq('chain', chain);
      if (e1) throw e1;

      const { data: existingTo } = await admin
        .from('wallet_balances')
        .select('id, amount')
        .eq('wallet_address', claims.address)
        .eq('token', toToken)
        .eq('chain', toChain)
        .maybeSingle();

      if (existingTo) {
        const { error: e2 } = await admin
          .from('wallet_balances')
          .update({ amount: Number(existingTo.amount) + q.netOut, updated_at: new Date().toISOString() })
          .eq('id', existingTo.id);
        if (e2) throw e2;
      } else {
        const { error: e2 } = await admin.from('wallet_balances').insert({
          wallet_address: claims.address,
          chain: toChain,
          token: toToken,
          amount: q.netOut,
        });
        if (e2) throw e2;
      }

      const { error: e3 } = await admin.from('swaps').insert({
        wallet_address: claims.address,
        from_token: fromToken,
        to_token: toToken,
        from_amount: amount,
        to_amount: q.netOut,
        fee_percent: FEE_BPS / 100,
        fee_amount: q.feeAmount,
        fee_receiver: FEE_RECEIVER,
        status: 'completed',
      });
      if (e3) throw e3;

      const fresh = await getOrCreateWallet(admin, claims.address);
      return json({ balances: fresh, swap: { fromToken, toToken, fromAmount: amount, toAmount: q.netOut, feeAmount: q.feeAmount } });
    }

    // POST /wallet-api/trade — buy or sell (no fee; fees apply to swaps only)
    if (req.method === 'POST' && route === 'trade') {
      const { mode, token, amount } = body as { mode?: string; token?: string; amount?: number };
      if (mode !== 'buy' && mode !== 'sell') return json({ error: 'Invalid mode' }, 400);
      if (!token || !VALID_TOKENS.includes(token)) return json({ error: 'Invalid token' }, 400);
      if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0 || amount > 1e9) {
        return json({ error: 'Invalid amount' }, 400);
      }

      const balances = await getOrCreateWallet(admin, claims.address);
      const chain = homeChain(token);
      const row = balances.find((b) => b.token === token && b.chain === chain);

      if (mode === 'sell' && (row?.amount ?? 0) < amount) {
        return json({ error: 'Insufficient balance' }, 400);
      }

      if (row) {
        const next = mode === 'buy' ? row.amount + amount : row.amount - amount;
        const { error: e1 } = await admin
          .from('wallet_balances')
          .update({ amount: next, updated_at: new Date().toISOString() })
          .eq('wallet_address', claims.address)
          .eq('token', token)
          .eq('chain', chain);
        if (e1) throw e1;
      } else if (mode === 'buy') {
        const { error: e1 } = await admin.from('wallet_balances').insert({
          wallet_address: claims.address,
          chain,
          token,
          amount,
        });
        if (e1) throw e1;
      }

      const fresh = await getOrCreateWallet(admin, claims.address);
      return json({ balances: fresh });
    }

    // POST /wallet-api/send — deduct balance for outgoing transfer
    if (req.method === 'POST' && route === 'send') {
      const { token, amount, recipient } = body as { token?: string; amount?: number; recipient?: string };
      if (!token || !VALID_TOKENS.includes(token)) return json({ error: 'Invalid token' }, 400);
      if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0 || amount > 1e9) {
        return json({ error: 'Invalid amount' }, 400);
      }
      if (!recipient || !/^0x[a-fA-F0-9]{40}$/.test(recipient)) {
        return json({ error: 'Invalid recipient' }, 400);
      }

      const balances = await getOrCreateWallet(admin, claims.address);
      const chain = homeChain(token);
      const row = balances.find((b) => b.token === token && b.chain === chain);
      if ((row?.amount ?? 0) < amount) return json({ error: 'Insufficient balance' }, 400);

      const { error: e1 } = await admin
        .from('wallet_balances')
        .update({ amount: row!.amount - amount, updated_at: new Date().toISOString() })
        .eq('wallet_address', claims.address)
        .eq('token', token)
        .eq('chain', chain);
      if (e1) throw e1;

      const fresh = await getOrCreateWallet(admin, claims.address);
      return json({ balances: fresh });
    }

    return json({ error: 'Not found' }, 404);
  } catch (err) {
    console.error('wallet-api error', err);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
