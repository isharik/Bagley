# Deployment and repeatable demo

For the new mainnet requirement, use [MAINNET.md](MAINNET.md). The historical helpers below intentionally remain restricted to dev/Onyx. Do not weaken those guards or use their faucet-funded demo settings for mainnet. The mainnet tool prepares an isolated source bundle, verifies dependencies and prints simulation-first commands; it does not sign or broadcast.

## Complete work release

Work v1 is deployed at gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1 with its pure workrules v1 package. [Source/deployment record](evidence/work-deployment.json). The static frontend requires no environment variables or API keys: Vercel preset **Vite**, root **./**, build **npm run build**, output **dist**. Node 24.16+ in the Node 24 line is recommended. New GitHub main pushes rebuild the connected Vercel project. Confirm its deployment status independently after a push.

Run **npm run check**, **npm run build**, **npm run verify:deployment** and the isolated **npm run test:chain** before release. Set GNOROOT to pinned Gno v1.8.1 and place gno, gnokey and gnodev on PATH for contract checks. The local driver creates seven funded direct test roles plus a separately created native session key; it cleans up its encrypted temporary keybase.

For a new public testnet deployment use **node scripts/deploy-work.mjs** with the dedicated environment below. It only accepts the pinned Onyx chain/RPC, deploys rules before work, persists transaction metadata and compares source bytes. Never replace existing immutable paths: a source change requires a new version and matching frontend digest domains.

The work replay additionally requires BAGLEY_REVIEWER2, BAGLEY_ARBITER, BAGLEY_ARBITER2, BAGLEY_BACKER2 and each corresponding _ADDRESS variable. Work-demo maps SPONSOR to project owner, OWNER to reviewer one, and CURATOR to contributor. Public testnet replay spends faucet GNOT for gas/storage. The recorded showcase driver is deliberately restricted to the maintainer-controlled baseline; it is not a general data seeding command.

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

## Verify the published release

Use the [public frontend](https://bagley-ebon.vercel.app/#/milestones/2), the [milestone realm on Onyx](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1), and the [agreement coordinator on Onyx](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/coordinator/v3). The [verification record](VERIFICATION.md) links the deployed source checks, browser replay, and transaction evidence.

## Publish a new agreement deployment

Choose unused immutable module paths before deploying. In a separate checkout, run `node scripts/configure-namespace.mjs <your-address>` to rewrite Bagley package references under your namespace. Set `public/deployment.json` field `realm` to the exact module path declared in `contracts/r/coordinator/gnomod.toml`. The namespace helper seeds a `v1` frontend path, so check this against your selected generation. Review all paths before signing.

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

`500000000` is the deployment gas limit. Review the estimate before broadcasting. Native gas fees and storage deposits use faucet funds on Onyx. The agreement scenario reserves 1 testnet GNOT.

## Deploy a new milestones realm

The agreement deployment helper publishes the terms library and four agreement realms. The milestone realm is deployed separately.

1. Select an unused milestone module path and make its `gnomod.toml` and `Path` constant agree. Ensure its terms library import is deployed. Confirm the pinned Threads realm exists on the target testnet.
2. Publish `contracts/r/milestones` with the official `gnokey maketx addpkg` command on Onyx. Use a funded testnet key and inspect the transaction result and realm source before proceeding.
3. Point `src/milestones/model.ts` and any CLI scenario you run at your deployed module. Build the frontend and verify a complete funding, review, and settlement run against the new path.

For local reproduction, the [milestone guide](MILESTONES.md) explains how to stage the hash-pinned external Threads dependencies. The [deployed milestone evidence](evidence/milestone-onyx-submission.json) includes the live release's transaction and source hash.

## Static hosting

Run `npm run build` and host `dist/` on an HTTPS static host. Set `deployment.json` to revalidate so a changed chain target reaches clients. Confirm the homepage loads without cookies, hashed JS and CSS assets resolve, the public Onyx RPC permits JSON POST requests from the hosted origin, and `#/milestones/2` opens the expected state.

The public judge preview is built and deployed to GitHub Pages by `.github/workflows/pages.yml` when changes land on `main`. Relative asset and configuration URLs let the static build load under the `/Bagley/` project path. Adena treats the new host as a separate origin, so connect the wallet there before signing.

GitHub Pages omits the headers declared in `public/_headers`. For production, use a host that honors those rules and verify the actual response headers and Adena behavior at the deployed origin.
