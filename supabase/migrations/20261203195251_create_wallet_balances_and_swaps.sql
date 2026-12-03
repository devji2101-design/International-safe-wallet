/*
# Create wallet balances and swaps tables (multi-user, Privy wallet identity)

1. Plain-English explanation
This app is a crypto wallet. Each person who signs in with Privy gets an
embedded wallet with a unique blockchain address. We store two kinds of data:
- `wallet_balances`: how much of each token (ETH, BNB, MATIC/POL, USDT) the
  user holds on each chain (Ethereum, BNB Chain, Polygon).
- `swaps`: a history of every token exchange performed, including the 1%
  platform fee that was taken and the fee receiver address it went to.

2. New Tables
- `wallet_balances`
  - `id` (uuid, primary key)
  - `wallet_address` (text, not null) — the Privy embedded wallet address
  - `chain` (text, not null) — 'ethereum' | 'bsc' | 'polygon'
  - `token` (text, not null) — 'ETH' | 'BNB' | 'MATIC' | 'USDT'
  - `amount` (numeric, not null, default 0) — token amount as a string-safe number
  - `updated_at` (timestamp, auto-updated)
  - Unique constraint on (wallet_address, chain, token) so one row per token per chain.
- `swaps`
  - `id` (uuid, primary key)
  - `wallet_address` (text, not null)
  - `from_token` (text, not null)
  - `to_token` (text, not null)
  - `from_amount` (numeric, not null)
  - `to_amount` (numeric, not null)
  - `fee_percent` (numeric, not null, default 1.00) — the platform fee percent applied
  - `fee_amount` (numeric, not null) — the fee taken, denominated in the from_token
  - `fee_receiver` (text, not null) — admin fee-receiver wallet address
  - `status` (text, not null, default 'completed')
  - `created_at` (timestamp)

3. Modified Tables
- None.

4. Security
- Enable RLS on both tables.
- Grant SELECT / INSERT / UPDATE / DELETE on `wallet_balances` to `authenticated` only.
- Grant SELECT / INSERT on `swaps` to `authenticated` only (history is append-only).
- Policies scope every operation to rows whose `wallet_address` matches the
  signed-in user's linked wallet address (stored in the JWT `public_address`
  claim set by the app after Privy sign-in) OR match the user id. We use the
  simplest robust predicate: a helper `auth_wallet_address()` function marked
  STABLE that reads the claim. Users can only ever see and mutate their own rows.
- `auth_wallet_address()` is SECURITY DEFINER, reads `auth.jwt()->>'public_address'`,
  revoked from PUBLIC/anon, granted to `authenticated`.

5. Important notes
- The app is a crypto wallet; there is no Supabase email/password sign-in.
  Privy handles identity and gives us a wallet address. RLS keys off that
  address so each user only touches their own balances and swap history.
- Amounts are numeric — precise for fractional token amounts.
- `fee_receiver` records the admin address 0x...dEaD on every swap row so the
  fee routing is auditable.
*/

CREATE TABLE IF NOT EXISTS wallet_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  chain text NOT NULL CHECK (chain IN ('ethereum', 'bsc', 'polygon')),
  token text NOT NULL CHECK (token IN ('ETH', 'BNB', 'MATIC', 'USDT')),
  amount numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wallet_address, chain, token)
);

CREATE TABLE IF NOT EXISTS swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  from_token text NOT NULL,
  to_token text NOT NULL,
  from_amount numeric NOT NULL,
  to_amount numeric NOT NULL,
  fee_percent numeric NOT NULL DEFAULT 1.00,
  fee_amount numeric NOT NULL,
  fee_receiver text NOT NULL,
  status text NOT NULL DEFAULT 'completed',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_swaps_wallet ON swaps (wallet_address, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_balances_address ON wallet_balances (wallet_address);

ALTER TABLE wallet_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE swaps ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON wallet_balances TO authenticated;
GRANT SELECT, INSERT ON swaps TO authenticated;

CREATE OR REPLACE FUNCTION auth_wallet_address()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(auth.jwt() ->> 'public_address', '');
$$;

REVOKE EXECUTE ON FUNCTION auth_wallet_address() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION auth_wallet_address() TO authenticated;

DROP POLICY IF EXISTS "select_own_balances" ON wallet_balances;
CREATE POLICY "select_own_balances" ON wallet_balances
FOR SELECT TO authenticated
USING (wallet_address = auth_wallet_address());

DROP POLICY IF EXISTS "insert_own_balances" ON wallet_balances;
CREATE POLICY "insert_own_balances" ON wallet_balances
FOR INSERT TO authenticated
WITH CHECK (wallet_address = auth_wallet_address());

DROP POLICY IF EXISTS "update_own_balances" ON wallet_balances;
CREATE POLICY "update_own_balances" ON wallet_balances
FOR UPDATE TO authenticated
USING (wallet_address = auth_wallet_address())
WITH CHECK (wallet_address = auth_wallet_address());

DROP POLICY IF EXISTS "delete_own_balances" ON wallet_balances;
CREATE POLICY "delete_own_balances" ON wallet_balances
FOR DELETE TO authenticated
USING (wallet_address = auth_wallet_address());

DROP POLICY IF EXISTS "select_own_swaps" ON swaps;
CREATE POLICY "select_own_swaps" ON swaps
FOR SELECT TO authenticated
USING (wallet_address = auth_wallet_address());

DROP POLICY IF EXISTS "insert_own_swaps" ON swaps;
CREATE POLICY "insert_own_swaps" ON swaps
FOR INSERT TO authenticated
WITH CHECK (wallet_address = auth_wallet_address());