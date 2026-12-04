# Deployment and repeatable demo

## Dedicated keys

Use dedicated local/testnet keys only. Never reuse a mainnet key, commit a keybase, or paste a seed phrase into the application. The demo driver accepts only `dev` and `onyx-1`.

Required environment:

```text
GNOKEY_BIN=/absolute/path/to/gnokey
BAGLEY_KEY_HOME=/absolute/path/to/dedicated/keybase
BAGLEY_TEST_PASSWORD=<passphrase supplied through process stdin>
BAGLEY_SPONSOR=<sponsor key name>
BAGLEY_OWNER=<project owner key name>
BAGLEY_CURATOR=<curator key name>
BAGLEY_SPONSOR_ADDRESS=<sponsor g1 address>
BAGLEY_OWNER_ADDRESS=<owner g1 address>
BAGLEY_CURATOR_ADDRESS=<curator g1 address>
```

Names and public addresses default to the dedicated demo identities documented in `scripts/demo.mjs`. Their private material is not included in this repository. To run your own scenario, override all names and addresses. Fund each account on the local node or from the public testnet faucet.

For local testing, leave `BAGLEY_CHAIN_ID` and `BAGLEY_RPC` unset; they default to `dev` and `http://127.0.0.1:26657`. Start `gnodev ./contracts` with three `-add-account <address>=1000000000000ugnot` flags so the independent signers have funds. A fresh node is recommended for reproducible evidence. `-no-watch` prevents an editor save from replaying the chain during a scenario.

## Publish your own copy

Choose unused immutable module paths before deploying. `node scripts/configure-namespace.mjs <your-address>` rewrites Bagley's package paths to your address namespace while retaining the package generation. It updates the interface configuration. Verify all changes before signing. Existing deployed code cannot be overwritten by this script.

```text
BAGLEY_CHAIN_ID=onyx-1
BAGLEY_RPC=https://rpc.onyx.testnets.gno.land:443
```

Then:

```sh
node scripts/deploy.mjs
node scripts/demo.mjs
npm run verify:deployment
npm run check
npm run build
```

The deployment tool publishes the pure package first, then escrow, roles, publications, and coordinator. It records each successful deployment before proceeding. Do not blindly retry a partially successful deployment: inspect its transaction evidence and the chain first. If a package already exists, choose a new generation or deploy only missing packages after reviewing the state.

`500000000` deployment gas is a limit, not a prediction of gas consumed. Simulation must pass. Native gas fees and storage deposits use faucet funds on Onyx. The scenario reserves 1 testnet GNOT.

## Static hosting

The interface builds to `dist/` and requires no server. It can run on a free static host. The bundled Sites deployment is an owner-private preview unless access is explicitly changed. The protocol and its source are publicly accessible through Onyx gnoweb independently of that frontend host.

For a Cloudflare Pages deployment, use `npm run build`, output directory `dist`, and the free `pages.dev` hostname. Free limits observed during research were 500 builds/month, 20,000 files, and 25 MiB per file; verify current provider limits before moving hosts. No custom domain is required.

The `_headers` file applies on supporting hosts. Check the actual deployment headers. `deployment.json` should not be cached permanently. Mainnet operation is outside this deployment procedure and would require new review, configuration, and real GNOT.
