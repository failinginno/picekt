# Current coupon runtime (2026-12-01)

New draws spend wallet-bound site credits, never project tokens. Every confirmed
0.05 BNB Funded event generates one total credit, allocated fractionally using
historical holdings / full totalSupply at the preceding block. Contract and burn
address shares are not redistributed. Historical RPC access is required.

Reward shares are 0.5%, 5%, 10%, 30%, 60%, computed sequentially from remaining
available funds. Existing reservations and legacy paid orders retain their amounts.
Both DRAW_LIVE_ENABLED and DRAW_REWARD_POLICY_APPROVED default false; keep them
false until reward economics and launch configuration have been reviewed.
See COUPON-ECONOMICS.zh-CN.md. Earlier payment instructions below are legacy only.

# Current unified runtime (2026-11-30)

Use `npm run start:full` to serve the frontend, vault admin and API from one Node 24 process.
See `DEPLOY.zh-CN.md` for the current operational guide. Mainnet addresses are now pinned.
New payments require DRAW_LIVE_ENABLED=true plus verified contracts, signer, gas and funding.
The earlier notes below are historical where they conflict with this update.

# Trusted draw service

Node 24 + SQLite + an existing RewardVault. No VRF and no additional draw contract.
This is a trusted issuer system: the operator controls randomness and allocations.
It does not prove fairness or guarantee a return on token spending.

## Run

From the project root: `npm ci`, copy `backend/.env.example` to `backend/.env`,
configure it locally, then `npm run start:api`. Without full configuration the API
starts disabled and accepts no payments. Never commit or share the populated file.
`npm start` serves the separate static frontend on port 4174.

For deployment, build with `docker build -f backend/Dockerfile .`, mount a persistent
volume at `/data`, provide secrets through the host's secret settings, and put HTTPS
in front of port 4175. Run exactly ONE replica on ONE machine with a local SQLite
volume. Do not use network filesystems, serverless ephemeral disks or shared issuer
keys. This Node service is separate from the static Sites deployment; publishing
the website does not deploy this API. The supplied Dockerfile is deployable on a
container host, but no host/account or actual addresses have yet been configured.

## Required configuration

- RPC and chain ID must match the deployed token and RewardVault. Initial validation
  checks contract code, token decimals and the vault's configured issuer.
- The token payment recipient must be a separate nonzero wallet, not the BNB vault.
- The issuer key belongs to a dedicated wallet with native BNB for gas. Set it as the
  vault's issuer using the vault's existing administration flow. Do not use it for
  unrelated transactions; the service owns its nonce sequence.
- Set the deployment block to exclude earlier payments; use a new DB for changes
  to chain, vault, token, recipient or payment rules. Preserve the old service/DB
  until its pending payments are settled. Existing on-chain rewards remain claimable.
- Set `DRAW_MAX_PAYMENT_TAX_BPS` only after verifying the actual token's direct-transfer
  behavior. Default 0 requires the recipient to receive the full payment. A value
  500 permits up to 5% transfer tax; the user's gross payment remains 100K per card.
  Unsupported tax/rebasing/nonstandard tokens require an adapter and testing first.
- Use appropriate RPC finality confirmations (default 12). Confirmation depth reduces,
  but cannot eliminate, deep-reorg risk. Use an authenticated production RPC.
- Update frontend `dist/app-config.js`: vaultAddress, chain/network, paymentRecipient,
  deploymentBlock, and drawApiUrl pointing to the HTTPS API origin. Token configuration
  stays on the server until ready; `/api/config` exposes its public address when enabled.
  Public addresses are not secrets. Never place DRAW_ISSUER_KEY in the frontend.

## Flow and guarantees

1. Wallet signs a one-use five-minute sign-in message, bound to origin, account and
   chain. Session lasts 24 hours; session tokens are held in browser memory only.
2. API creates a 30-minute order with the 1-card or 5-card choice locked. Website
   sends a direct token `transfer` of 100K or 500K to the recipient. No unlimited
   token approval is requested. Wallet signing is still required for real payment.
3. API verifies chain, mined successful receipt, confirmations, canonical block,
   time window, transaction sender, canonical token contract, exact transfer calldata,
   recipient and actual Transfer logs. One transaction pays one order, enforced by
   a unique database constraint. It does not accept arbitrary event-emitting contracts.
4. A single serialized writer uses Node crypto.randomInt (rejection sampling),
   fixes outcomes and amounts in SQLite, and then registers each reward on-chain.
   Current weights: 74%, 18%, 6%, 1.5%, 0.5%; at most one gold in a five-pack.
   Amounts are 50/80/120/200/300 ppm of draw-time available BNB (after existing
   reservations). Five-pack maximum is 1,100 ppm. No rounds or inventory limit.
5. Signed allocation transactions are durably saved BEFORE broadcasting. Recovery
   rebroadcasts the same signed transaction and reconciles existing reward IDs.
   It never rerolls saved outcomes or consumes the payment twice. A pending order
   blocks new payment creation until recovery succeeds. Already created orders may
   still pay and are queued; there is no atomic token-to-BNB swap.
6. Only fully reserved packs become ready. API omits rarity, art and amount until
   the owner requests reveal. The user can reveal individually or all, then claim
   from RewardVault using the connected wallet. Amounts are nevertheless public
   on-chain before the animation; this visual concealment is not cryptographic secrecy.

## Operational limits

Direct token payments and reward allocation are separate transactions. If funding,
gas, RPC, tax assumptions or permissions fail after payment, settlement stays pending.
Users must retry their ORIGINAL order, never pay again. Operators must restore
funding/issuer/gas or arrange a reviewed manual token refund from the recipient wallet;
there is no automatic token-refund or trustless exchange guarantee. For atomic
payment/refund guarantees a payment contract would be needed.

Keep SQLite and WAL files on the persistent volume. Back up safely while using
SQLite's online backup tooling or stop the process first. Losing the database can lose
unsettled payments/results. On-chain registered rewards remain protected. SQLite exclusive OS locks are released on process exit; no PID lock is used.
Do not restore an old backup and resume issuing without reconciling transactions.

HTTP applies exact-origin CORS, bounded JSON bodies and an in-process request limit.
At launch configure host-level rate limits/DDoS controls and monitoring for stuck
orders, issuer gas and funding. No admin HTTP endpoint or private key is exposed.
Contract and backend still require an independent security review before real funds.

`npm test` checks preview and wallet/vault behavior. `npm run test:backend` uses a
real local EVM for token receipt verification, reservations, claims and restart recovery.
Browser preview can be tested without real wallet signing; real BSC/Flap integration
has not been verified because the token, addresses and production server are unset.
## Spirit artwork and collectible fusion

- 69 new original spirit illustrations: Common 30, Uncommon 20, Rare 10, Epic 6, Legendary 3. Five tier atlases are mapped in `dist/art-catalog.js`; old art IDs 0-8 retain their original appearance.
- Fusion consumes exactly five distinct, same-grade cards. Success is 50%; success creates one collectible of the next grade, failure creates none. Both outcomes consume all five materials. Legendary cannot be upgraded.
- Original draw materials must be revealed and have their BNB reward claimed on-chain with configured confirmations. Fusion cards carry no BNB reward and may be fused again.
- `GET /api/fusion` returns the authenticated wallet's eligible materials, consumed IDs and latest results; `POST /api/fusion` accepts `ids` and a 32-character hexadecimal `requestId`.
- Outcomes use server CSPRNG, not VRF. A unique wallet/request key and atomic SQLite transaction prevent duplicate consumption, retries from rerolling, or repeated reward creation. Materials are site collection records, not transferable NFTs or on-chain token burns.
- Preview fusion uses simulated local state; it does not affect the live wallet collection. Live fusion uses the same persistent Railway `/data` database as paid orders. No new vault deployment is needed, and fusion does not reserve or pay BNB.
