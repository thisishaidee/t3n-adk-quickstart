# Terminal3 ADK Quickstart Submission

## What this is
First authenticated connection to the Terminal3 testnet using the ADK SDK, following the official Quickstart guide, plus a compiled TEE contract and a registration attempt — all built entirely on Android via Termux, no laptop used.

## Result
- Successfully authenticated and received tenant DID: `did:t3n:9e7100b4886ccd61d321527d77af6df755f57fff`
- Successfully compiled the reference `z-tenant-flight` contract to a WASM component (`wasm32-wasip2`, 206KB release build)
- Contract registration currently blocked by a server-side bug (see Bug 3 below)

See screenshots in this repo for proof of each step:
[connected tenant DID](screenshots/connected-tenant-did.jpg) and
[TEE contract WASM build](screenshots/tee-contract-wasm-build.jpg).

## Status (December 2026)

- Bug 1: fixed in the official docs (November 2026). The Quickstart now states
  `trustAnchor` is required and shows `resolveTrustAnchor(env)`.
- Bug 2: fixed in the official docs (November 2026). Set Up Dev Env now shows
  `tenant.tenant.me()` with a note that `me()` lives on the sub-namespace.
- Bug 3: unverified. The reference still documents
  `register({ tail, version, wasm })`, the same shape that failed here. Whether
  the server now accepts it has not been retested.

## Run it

Requires Node.js 20 or newer. Get a key and test credits from the
[Terminal3 claim page](https://docs.terminal3.io/developers/adk/get-started/prerequisites/request-test-tokens),
then follow the official
[ADK Quickstart](https://docs.terminal3.io/developers/adk/get-started/quickstart).

```bash
npm install
cp .env.example .env   # set T3N_SIGNING_KEY in .env, never commit it
node --env-file=.env --import tsx quickstart.ts
```

Or export the key in your shell and run `npm start`. The legacy variable name
`T3N_API_KEY` is still accepted as a fallback, but the value is an Ethereum
signing key, so the clearer name is `T3N_SIGNING_KEY`. A successful run prints
`Connected as: did:t3n:...`.

Typecheck with `npm run typecheck`.

## Bugs found

### 1. `T3nClient` requires an undocumented `trustAnchor` parameter
- **Expected:** the Quickstart code sample (no `trustAnchor` field) runs as published
- **Actual:** throws `T3nConfigError [CONFIG_ERROR]: trustAnchor is required...`
- **Fix applied at the time:** added `trustAnchor: { unsafe_trust_server: true }`, per the SDK's own error message. Current docs say that opt-out is for local dev nodes only, never a hosted node, so `quickstart.ts` now uses `await resolveTrustAnchor("testnet")` instead
- **Impact:** blocks every developer following the Quickstart exactly as written

### 2. `tenant.me()` does not exist on `TenantClient`
- **Expected:** "Set Up Dev Env" docs show `await tenant.me();` to confirm the client works
- **Actual:** `TypeError: tenant.me is not a function`
- **Root cause confirmed by inspection:** `Object.getOwnPropertyNames(TenantClient.prototype)` shows no `me` method. The real instance properties are `config`, `tenant`, `maps`, `contracts`, `token`
- **Impact:** blocks the documented verification step for every developer setting up their dev environment

### 3. `tenant.contracts.register()` payload rejected by server — missing `script_name`
- **Expected:** `register({ tail, version, wasm })` succeeds, per the "Register your TEE contract" docs
- **Actual:** `RpcError: Invalid action request: missing field 'script_name'`
- **Investigation:** inspected the live `register()` method source directly — it only reads `tail`, `version`, and `wasm` from its input and does not construct or send a `script_name` field anywhere. Manually adding `script_name` to the call input had no effect, since the function doesn't forward unrecognized fields. Confirmed this isn't a funding/balance issue: `tenant.token.getUsage()` shows a healthy available balance (20,000,000,000, credit_exhausted: false)..
- **Conclusion:** this is a server/SDK version mismatch, not fixable from the client side. Reported in Terminal3's dev Telegram.
- **Impact:** blocks contract registration for every developer following the walkthrough exactly as written — meaning Invoke and Test (steps 4–5) are also blocked downstream

## Setup
Built and tested entirely on Android via Termux (no laptop required), including compiling Rust to a `wasm32-wasip2` WASM component on-device — required installing TUR's `rustc-nightly` and `rust-nightly-std-wasm32-wasip2` packages, plus `wasm-component-ld` via cargo, since Termux's default `rust` package has no WASM target support.
