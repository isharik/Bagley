# Bagley

**Independent promises. One shared outcome.**

Bagley is a working Gno-native mutual commitment protocol. A sponsor's payment, a project owner's permission change, and a curator's collaboration record execute in one transaction. Every participant approves exact terms, and each application validates its own authorization again at execution.

In the contributor workspace, a team can fund a public GitHub issue, review a pull request at an exact commit, and pay the contributor while publishing an independent Gno Threads receipt in the same transaction.

This repository contains the homepage, responsive agreement workspace, reusable Gno library, four realms, tests, deployment tools, and recorded chain evidence. It is independent of Gno.land and is not an official Gno.land product.

## Try it

- **Judge preview:** [Open the settled contributor milestone](https://bagley-judge-preview.gab-evals-pa-8563.chatgpt.site/#/milestones/2)
- **Contributor milestones:** [Workflow and integrations](docs/MILESTONES.md), [Onyx walkthrough video](docs/milestone-demo.mp4), and [Adena replay evidence](docs/evidence/milestone-adena-2.json)
- **Public protocol:** [Bagley on Onyx](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/coordinator/v3)
- **Public source:** [deployed coordinator source](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/coordinator/v3$source)
- **Demo:** [annotated product walkthrough](docs/demo.mp4)
- **Reproducible evidence:** [deployment transactions](docs/evidence/deployment-transactions.json), [Onyx walkthrough](docs/evidence/onyx-1-demo.json), [local rollback test](docs/evidence/dev-demo.json), [source parity](docs/evidence/source-verification.json)

The web interface opens on a dedicated homepage. **Open workspace** reads live Onyx state. **Explore the rehearsal** opens an explicitly labeled local simulation; its identities, sample data, and effects are not blockchain activity. The homepage illustration also sends no transactions.

## What it does

1. The project owner registers a project in the permissions realm.
2. The sponsor creates an agreement specifying the contributor, owner, curator, exact native-coin amount, project role, and expiry.
3. The sponsor reserves the exact deposit in the funding realm.
4. All three named approvers consent to the whole agreement. The owner and curator also authorize their precise effects directly in their respective application realms. The UI requests the local authorization and overall approval in one wallet transaction.
5. Any caller can execute when the current approvals, exact deposit, and application snapshots remain valid.
6. The funding transfer, role grant, and publication all commit together, or the transaction aborts. Transaction fees may still be charged on failure.

Approvals can be revoked before execution. Revising an unfunded agreement creates a new hash and clears its approvals. Funded agreements must be cancelled and refunded before replacing terms. After cancellation or expiry, only the sponsor can withdraw the deposit. Expiry withdrawal does not depend on the coordinator remaining available.

## Run the interface

Node **24.16 or newer in the Node 24 line** and npm are recommended; the native Vite config loader uses Node's TypeScript support.

```sh
npm ci
npm run check
npm run dev
```

For a production preview:

```sh
npm run build
npm run preview
```

No API key, backend database, hosted indexer, or paid subscription is needed. The live workspace reads the configured public Onyx RPC. Adena is required to sign in the browser; connect an account funded with testnet GNOT, select `onyx-1`, and review every wallet request. Browser keys are never collected or stored by Bagley. Rehearsal needs no wallet.

The UI is responsive on mobile; wallet signing depends on the extension's available platforms. `gnokey` remains the supported CLI signing path.

## Gno toolchain and tests

Production code was built and deployed against Gno **v1.8.1**, matching the code line used by Onyx **v1.8.1-rc.1**. Check the [network upgrade ledger](https://github.com/gnolang/gno/blob/chain/mainnet/misc/deployments/onyx.gno.land/UPGRADES.md) before deploying on a changed network.

Install the official toolchain using the [Gno installation guide](https://docs.gno.land/builders/install/). Keep `GNOROOT` pointed at the same source version as the binaries. All test helpers are included in this workspace; unit tests do not download third-party on-chain packages.

```sh
gno test -p 1 -v ./contracts/p/... ./contracts/r/coordinator ./contracts/r/escrow ./contracts/r/publications ./contracts/r/roles
```

The suite covers manifest boundary separation, JSON escaping, address checksums, changed terms, foreign approval attempts, exact payment envelopes, phantom payments, deposit preemption, cancellation, refund replay, project state changes, curator revocation, and curator epochs. Unit tests use the Gno test VM. The separate real-node scenario broadcasts transactions, including an intentionally under-gassed execution, and checks that failed execution did not commit its application effects.

For a fully isolated local test with fresh identities, install `gnokey` and `gnodev` alongside `gno` and set `GNOROOT` to the pinned source. Run `node scripts/stage-threads.mjs`, then `npm run test:chain`. The test creates and cleans up its own encrypted keys and local node.

For manual local chain testing, start `gnodev ./contracts` in one terminal with three dedicated accounts funded using its `-add-account` flags. In another terminal, set the variables listed in [deployment and demo instructions](docs/DEPLOYMENT.md), then run:

```sh
node scripts/demo.mjs
```

The driver generates a unique project, uses the dedicated signing accounts, proves consent revocation and execution replay rejection, and writes a JSON evidence record. On the local `dev` chain it also broadcasts an out-of-gas execution before the successful execution. It refuses real-funds chains.

## Verify the live source

```sh
npm run verify:deployment
```

This read-only check confirms the chain ID and compares every production `.gno` source file with `vm/qfile` **byte for byte**. It writes the verified hashes and observation height to `docs/evidence/source-verification.json`. Public RPC availability is required.

## Structure

```text
contracts/p/terms/             Canonical hashing, encoding, and validation
contracts/r/coordinator/       Agreement lifecycle and fixed execution
contracts/r/escrow/            Exact native deposits and independent refunds
contracts/r/roles/             Project ownership and authorized role changes
contracts/r/publications/      Curator approvals and collaboration records
contracts/testsupport/         Local-only assertions; never deployed
src/components/HomePage.tsx    Dedicated homepage and interactive illustration
src/components/               Agreement UI and accessible dialogs
src/hooks/useWorkspace.ts     Reads, wallet actions, and rehearsal control
src/client.ts                 RPC decoding, manifest verification, wallet boundary
src/domain.ts                 Exact amount parsing and lifecycle rules
scripts/                      Deployment, demo, and source verification
docs/                         Architecture, threat model, integration, submission
```

The chain package generation is `v3`; the product release is `0.1.0`. Earlier testnet iterations are not used by the interface. Stored approvals are bound to the exact coordinator path and cannot carry between generations.

## Security and limits

Read [SECURITY.md](SECURITY.md) and the [threat model](docs/THREAT-MODEL.md). This is an independently built, tested **testnet release**, not a claim of a professional security audit or a proof of complete correctness.

Bagley enforces specified **on-chain changes**. It does not prove future work, off-chain delivery, real-world identity, or permanent access. Project owners retain their ordinary management powers after execution. Only the three shipped integrations are supported; arbitrary callbacks, user-supplied executors, and arbitrary target contracts are deliberately absent.

Build and test costs are zero using the local node, public testnet, and faucet. Mainnet deployment and use would require real GNOT and an additional security review. Retention prizes and future adoption thresholds are not represented as achieved.

## License and attribution

Original Bagley code and identity: MIT. React, Vite, TypeScript, Lucide, and Fontsource retain their respective licenses. DM Sans and Manrope are self-hosted under their font licenses. Gno is a separate project with its own licensing and network interaction terms. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
