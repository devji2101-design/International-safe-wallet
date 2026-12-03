/*
# Restrict wallet data access to the server-side function

1. Plain-English explanation
Wallet balances and swap history are now only reachable by the trusted server
function, which verifies each caller's Privy identity before touching data.
The browser can no longer read or write these tables directly, which prevents
anyone from forging another user's wallet address.

2. Modified Tables
- `wallet_balances`: all grants to `authenticated` revoked; service_role granted full access.
- `swaps`: all grants to `authenticated` revoked; service_role granted access.

3. Security changes
- Row Level Security stays enabled on both tables (defense in depth).
- The helper function `auth_wallet_address()` is no longer needed; its EXECUTE
  is revoked from PUBLIC.
*/

REVOKE SELECT, INSERT, UPDATE, DELETE ON wallet_balances FROM authenticated;
REVOKE SELECT, INSERT ON swaps FROM authenticated;
REVOKE EXECUTE ON FUNCTION auth_wallet_address() FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON wallet_balances TO service_role;
GRANT SELECT, INSERT ON swaps TO service_role;