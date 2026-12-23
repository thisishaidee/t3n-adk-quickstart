import {
  T3nClient,
  setEnvironment,
  loadWasmComponent,
  resolveTrustAnchor,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
} from "@terminal3/t3n-sdk";

setEnvironment("testnet");

// This value is an Ethereum signing key, not a plain API key. Keep it secret.
// T3N_API_KEY is accepted only as a legacy fallback from the original submission.
const signingKey = process.env.T3N_SIGNING_KEY ?? process.env.T3N_API_KEY;
if (!signingKey) {
  throw new Error(
    "Missing T3N_SIGNING_KEY. Copy .env.example to .env, set your signing key there, and run: node --env-file=.env --import tsx quickstart.ts (or export T3N_SIGNING_KEY in your shell and run npm start).",
  );
}

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(signingKey);

const t3n = new T3nClient({
  wasmComponent,
  // Hosted testnet node: verify the trust anchor properly.
  // Never use { unsafe_trust_server: true } against a hosted node;
  // that opt-out is for local dev nodes only.
  trustAnchor: await resolveTrustAnchor("testnet"),
  handlers: {
    EthSign: metamask_sign(address, undefined, signingKey),
  },
});

await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
const tenantDid = did.value;

console.log("Connected as:", tenantDid);
