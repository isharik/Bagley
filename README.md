# Bagley

**Exact-commit payments. Independently verifiable receipts.**

Bagley helps open-source teams fund a public GitHub issue and review the work at an exact pull request commit. One transaction on Gno Onyx pays the contributor and publishes an independently inspectable Gno Threads receipt.

The Agreements workspace also coordinates three independently authorized changes in one transaction. A sponsor releases funding, a project owner grants a role inside Bagley's Gno realm, and a curator publishes a collaboration record.

Bagley is an independent testnet project.

## Settlement Passport · The evidence travels with the work

A completed milestone becomes a portable JSON passport connecting its funded terms, approved GitHub revision, contributor payment and independent Threads receipt. Open the [live passport for milestone #2](https://bagley-ebon.vercel.app/#/passport/2), inspect the checks, download it, and import the file again to recheck public records. No wallet, account, API key or subscription is required.

The verifier checks the **exact ugnot transfer, external publication and milestone settlement event in the same successful Onyx transaction**. It also compares the passport with the live milestone and the original Threads post. A modified file fails validation; missing network or historical data is marked unavailable. GitHub's current PR status is a separate observation, so later changes cannot silently replace the approved commit.

The SHA-256 fingerprint detects file changes; it is not a signature. Chain checks rely on the pinned public RPC rather than validator-signature verification. Read the [verification specification and trust boundaries](docs/SETTLEMENT-PASSPORT.md).

![Settlement Passport in Chrome showing the real Onyx settlement](docs/images/passport-chrome-overview.jpg)

![Live checks of the payout, publication and approved revision](docs/images/passport-chrome-checks.jpg)

[Download the actual browser-exported example](docs/evidence/settlement-passport-2.json), then import it in the live verifier. [Transaction checks](docs/images/settlement-atomic-checks.jpg) · [Tampered-file rejection](docs/images/settlement-tamper-rejected.jpg).

## Core use case and supporting capabilities

**Core workflow:** import a GitHub issue → reserve funding → contributor submits a PR → reviewer approves the exact revision → pay and publish atomically.

| Capability                  | Practical benefit                                                                            | Status                                     |
| --------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Settlement Passport         | Share an inspectable record of paid work outside the original dashboard                      | Live Onyx reads + local JSON export/import |
| Independent record checks   | Recheck funded terms, accepted revision, exact transfer and external receipt without signing | Live, read only                            |
| Exact-revision approval     | Identify the particular code revision the reviewer accepted                                  | Deployed milestones v1                     |
| Atomic external publication | A failed Threads publication aborts settlement effects                                       | Deployed; rollback tested on a local node  |
| Reciprocal agreements       | Coordinate funding, a Bagley role grant and publication across separately authorized realms  | Deployed coordinator v3                    |
| Agreements rehearsal        | Explore consent, revocation and failure recovery without a wallet                            | Explicitly local simulation                |

The distinction is the connection between work, money and independently inspectable publication—not a claim that escrow or portable JSON is new. See [the comparison with related submissions](docs/RESEARCH.md#related-gnome-tavern-submissions).

## Try it

- **Judge preview:** [Verify Settlement Passport #2](https://bagley-ebon.vercel.app/#/passport/2) or [open the settled contributor milestone](https://bagley-ebon.vercel.app/#/milestones/2)
- **Contributor milestones:** [Workflow and integrations](docs/MILESTONES.md) and [Adena replay evidence](docs/evidence/milestone-adena-2.json)
- **Live Onyx records:** [Milestone #2](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1:2), [Threads receipt #3](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0:thread/3), and [agreements coordinator](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/coordinator/v3)
- **For developers and judges:** [Architecture](docs/ARCHITECTURE.md), [verification record](docs/VERIFICATION.md), [deployment guide](docs/DEPLOYMENT.md), and [submission links](docs/SUBMISSION.md)

The web interface opens on a dedicated homepage. **Open workspace** reads live Onyx state. **Explore the rehearsal** opens an explicitly labeled local simulation; its identities, sample data, and effects are not blockchain activity. The homepage illustration also sends no transactions.

## Contributor milestones

1. Import a public GitHub issue and select a project space with a nominated reviewer.
2. The sponsor sets the contributor, deliverable, exact testnet GNOT amount, and deadlines, then reserves the deposit.
3. The contributor accepts the funded terms and attaches a public pull request. Bagley records the exact commit and a digest for that submission revision.
4. The reviewer requests changes or approves that revision. The browser refreshes the PR before requesting an approval signature.
5. Any connected wallet can settle accepted work. The signed transaction pays the pinned recipient and writes the Threads receipt. The milestone exposes the receipt link and settlement block.

Judges can inspect the settled sample without connecting a wallet. To sign your own testnet transactions, install [Adena](https://docs.adena.app/user-guide/download), select Onyx (`onyx-1`), and fund your test account through the [Gno faucet](https://faucet.gno.land/). The contributor needs a separate account from the sponsor and reviewer. See the [milestone guide](docs/MILESTONES.md) for cancellations, refunds, and role details.

## Reciprocal agreements

1. The project owner registers a project in the permissions realm.
2. The sponsor creates an agreement specifying the contributor, owner, curator, exact native-coin amount, project role, and expiry.
3. The sponsor reserves the exact deposit in the funding realm.
4. All three named approvers consent to the whole agreement. The owner and curator also authorize their precise effects directly in their respective application realms. The UI requests the local authorization and overall approval in one wallet transaction.
5. Any caller can execute when the current approvals, exact deposit, and application snapshots remain valid.
6. The funding transfer, role grant, and publication all commit together, or the transaction aborts. Transaction fees may still be charged on failure.

Approvals can be revoked before execution. Revising an unfunded agreement creates a new hash and clears its approvals. Funded agreements must be cancelled and refunded before replacing terms. After cancellation or expiry, only the sponsor can withdraw the deposit. Expiry withdrawal does not depend on the coordinator remaining available.

[Signed Onyx agreement record](docs/evidence/onyx-1-demo.json)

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

This command reads Onyx and compares the five original agreement package and realm source files with `vm/qfile` byte for byte. It writes the hashes and observation height to `docs/evidence/source-verification.json`. Milestones v1 has its own [deployment and source record](docs/evidence/milestone-onyx-submission.json).

## Structure

```text
contracts/p/terms/             Canonical hashing, encoding, and validation
contracts/r/coordinator/       Agreement lifecycle and fixed execution
contracts/r/escrow/            Exact native deposits and independent refunds
contracts/r/roles/             Project ownership and authorized role changes
contracts/r/publications/      Curator approvals and collaboration records
contracts/r/milestones/        Contributor review, escrow, and Threads settlement
contracts/testsupport/         Local-only assertions; never deployed
src/components/HomePage.tsx    Dedicated homepage and interactive illustration
src/components/               Agreement UI and accessible dialogs
src/hooks/useWorkspace.ts     Reads, wallet actions, and rehearsal control
src/client.ts                 RPC decoding, manifest verification, wallet boundary
src/domain.ts                 Exact amount parsing and lifecycle rules
src/milestones/               GitHub evidence, contributor workspace, and digest checks
src/milestones/passport.ts    Versioned passport validation and public-record verification
src/milestones/PassportPage.tsx Read-only passport inspection, JSON import and export
scripts/                      Deployment, demo, and source verification
docs/                         Architecture, threat model, integration, submission
```

The frontend release is `0.2.0`. The agreements coordinator is `v3`, and the contributor milestones realm is `v1`. Their deposits and consent records are separate. Agreement approvals bind the coordinator path and milestone evidence binds the terms and submission revision.

## Security and limits

Read [SECURITY.md](SECURITY.md) and the [threat model](docs/THREAT-MODEL.md). This is an independently built, tested **testnet release**, not a claim of a professional security audit or a proof of complete correctness.

GitHub provides public issue and commit metadata. The nominated reviewer attests whether the work meets the deliverable. Bagley enforces that signature, the escrow rules, and atomic settlement on-chain. Agreement role changes apply to Bagley's own Gno permissions realm. Project owners retain their ordinary management powers after execution.

Build and test costs are zero using the local node, public testnet, and faucet. Mainnet deployment and use would require real GNOT and an additional security review. Retention prizes and future adoption thresholds are not represented as achieved.

## Contributors

[@isharik](https://github.com/isharik)

## License and attribution

Original Bagley code and identity: MIT. React, Vite, TypeScript, Lucide, and Fontsource retain their respective licenses. DM Sans and Manrope are self-hosted under their font licenses. Gno is a separate project with its own licensing and network interaction terms. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
