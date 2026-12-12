# Bagley

**Back the work. Review the exact revision. Carry the proof.**

**Mainnet preparation — 12 December 2026:** all eight Onyx modules have public GPAS “passed” verdicts. Mainnet sources, network-aware UI and deployment checks are prepared; deployment is awaiting GNOT at the original deployer address. The default remains Onyx. [Mainnet readiness and deployment guide](docs/MAINNET.md) · [Dated preflight](docs/evidence/mainnet-preflight.json).

**Original testnet deployer · organizer deployment-funding destination**

```text
g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz
```

Under the organizers' announced funding procedure, deployment GNOT is sent to the original testnet deployer on **Gno mainnet (`gnoland-1`)**. This is Bagley's original deployer address, also visible in its [Onyx work realm path](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1). Listing this public address does not confirm grant approval or receipt; it is not a donation request or a change to any prize-payout address.

**Resilient review:** if the Onyx public nodes are unavailable, the workspace offers locally validated, read-only settlement exports recorded on 5 December. It labels them as historical, clears stale live balances and disables live transactions. Recheck uses the public nodes when they return; archived evidence never substitutes for current chain verification.

**Connection recovery:** public Onyx reads automatically try the pinned Onbloc endpoint if the primary transport fails. The backup must report `onyx-1` before any realm read; mainnet never falls back to Onyx. Adena connection remains available during an outage, while funded actions still require verified live state. Wallet requests use the verified active RPC and are never automatically rebroadcast.

Bagley is a contribution workspace on Gno Onyx. Teams create project spaces, pool funding for public GitHub work, select a contributor from signed applications, and review the exact submitted commit. Review councils and separate arbitration councils follow the policy everyone accepted before funding. Settlement pays the agreed allocation and publishes an external Gno Threads receipt in one transaction.

The highlight is the **Settlement Passport**: a portable, wallet-free check of the complete outcome—project policy, backing shares, accepted revision, decision quorum, payout and original external publication. Shared funding and dispute resolution are part of that same evidence trail.

[Open the workspace](https://bagley-ebon.vercel.app/#/work) · [Inspect a settled contribution](https://bagley-ebon.vercel.app/#/work/tasks/1) · [Inspect the arbitration settlement](https://bagley-ebon.vercel.app/#/work/tasks/2) · [Import a passport](https://bagley-ebon.vercel.app/#/work/verify)

## A complete path from issue to inspectable outcome

1. **Define the policy.** Register a public repository and fixed review/arbitration quorums. Split a project into up to 20 independently funded milestones.
2. **Back and apply.** Import a live GitHub issue, write acceptance criteria and deadlines, pool exact native GNOT contributions, and collect signed applications accepting those terms.
3. **Select and submit.** The owner assigns an applicant after full funding. The selected contributor submits a public PR; Bagley pins its exact commit and revision digest.
4. **Decide on that revision.** Named reviewers accept or request changes. Resubmission clears earlier votes. A dispute freezes ordinary review until the separate council reaches a matching allocation quorum.
5. **Settle and recover.** One transaction pays the contributor and publishes to the independent Threads realm. Each backer can claim their unallocated remainder. Cancellation and deadline recovery return funds to the original backers.
6. **Take the proof.** Download a Settlement Passport and re-import it anywhere the verifier runs. Later project milestones, ratings and refund claims do not invalidate its immutable settlement evidence.

## Capabilities embedded in the workflow

| Capability                           | What actually works                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Project spaces and milestone funding | Any wallet can register a repository space; up to 16 backers pool a milestone's exact target                                          |
| Contributor selection                | Up to 16 signed applicants; assignment requires full funding and prior acceptance                                                     |
| Revision-bound council review        | Configurable 1–5 reviewer council and quorum; changes, resubmission and duplicate-vote rejection                                      |
| Separate arbitration                 | Configurable 1–5 arbiter council; matching allocation votes, 0–100% contributor share, exact backer refunds                           |
| Durable contribution evidence        | Passport compares policy, revision, decision, native transfer and independent publication                                             |
| Contributor profiles and standings   | Wallet-owned name/bio; chain-derived earnings, paid-work count, feedback and recent history; standings scoped to loaded work          |
| Action inbox                         | Role-aware next steps from loaded milestones; public state refreshes every minute while visible                                       |
| Agent access                         | Zero-dependency CLI and MCP server for public reads and unsigned transaction plans; never signs or opens keys                         |
| Bounded delegated funding            | Native Gno session credentials may only fund within a fixed project/session budget; all privileged actions require the master account |
| Reciprocal Agreements                | Existing cross-realm funding, Bagley role grant and publication workflow; local rehearsal remains available                           |

These are working mechanisms, rather than separate decorative scores or disconnected dashboard widgets. [Workflow and limits](docs/WORKSPACE.md) · [Agent protocol](docs/AGENT.md) · [Related-build capability review](docs/RESEARCH.md#related-gnome-tavern-submissions).

## Judge inspection route

No wallet, account or API key is needed to inspect these records:

- [Fresh Adena browser verification: settled milestone #7](https://bagley-ebon.vercel.app/#/work/tasks/7)
- [Project policy and milestones](https://bagley-ebon.vercel.app/#/work/projects/1)
- [Open shared funding and signed application](https://bagley-ebon.vercel.app/#/work/tasks/4)
- [One of two required reviews](https://bagley-ebon.vercel.app/#/work/tasks/5)
- [Arbitration awaiting a second matching vote](https://bagley-ebon.vercel.app/#/work/tasks/6)
- [Completed two-reviewer settlement and passport](https://bagley-ebon.vercel.app/#/work/tasks/1)
- [Completed 33.33% arbitration allocation and backer refunds](https://bagley-ebon.vercel.app/#/work/tasks/2)
- [Contributor profile](https://bagley-ebon.vercel.app/#/work/people/g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq)

**These are controlled testnet verification records, not independent adoption or a commissioned contribution to the referenced repository.** Public GitHub metadata is used to exercise the evidence flow. All named test roles in these runs are controlled by the maintainer.

## Development timeline

**Started 28 November 2026.** Bagley developed from a focused contributor workflow into a shared-funding workspace with portable settlement evidence over the following week. All times are **Asia/Kolkata · IST (UTC+05:30)**.

- **28 November 2026 · Project started.** Development began.
- **30 November 2026 · Initial testing began.** Early implementation testing started; this start-of-testing date is supplied by the maintainer.
- **4 December 2026 · 14:48 IST · Contributor workflow release.** GitHub-linked milestones, contribution review, escrow settlement and the external Threads receipt.
- **5 December 2026 · 13:03 IST · Settlement Passport release.** Downloadable evidence and wallet-free public-record verification.
- **5 December 2026 · 14:22 IST · Complete workflow upgrade.** Shared backing, signed applications, configurable review and separate arbitration councils, exact refund allocation, profiles and agent access.
- **5 December 2026 · 15:08 IST · Browser verification recorded.** Adena owner-flow settlement and passport re-import evidence, alongside wallet recovery fixes.

The start and initial-testing dates are maintainer-reported; the later release times are backed by repository history.

**Release discipline:** deployment commits followed the relevant implementation tests and verification checks. The timeline uses recorded release commits; it does not imply that each feature was first written at its commit time. Screenshot captions below identify the recorded interface separately.

---

## Product tour · from the original workflow to portable proof

The original contributor workflow remains available. The current workspace extends that foundation with shared backing, signed applications, fixed councils and a Settlement Passport that carries the complete decision and payment evidence.

All dates below use **Asia/Kolkata · IST (UTC+05:30)**. Screenshot dates identify the recorded screen, not an inferred feature start date. The original contribution release is recorded on **4 December 2026**; the upgraded council workspace and passport are recorded on **5 December 2026**.

### 01 · The original contribution flow

A sponsor scopes a GitHub-linked milestone, a contributor submits a PR revision, and a reviewer decides before settlement. The earlier single-contributor workflow and its records are preserved; the captures below show its simpler funding and review screens before the shared-funding council workspace and upgraded passport.

[Inspect the earlier settled contribution](https://bagley-ebon.vercel.app/#/milestones/2) · [Open its original passport](https://bagley-ebon.vercel.app/#/passport/2)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/contributor-original-funded-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/contributor-original-funded.jpg" alt="Original contributor workspace: a funded milestone awaiting its contributor" width="520" /></a>
</p>

_Original contributor workspace: a funded milestone awaiting its contributor. Compact detail preview; the full app capture is linked. Recorded 4 December 2026 · IST (UTC+05:30). Contributor release checkpoint: 14:48 IST._

<p align="center">
<a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/contributor-original-review-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/contributor-original-review.jpg" alt="Original contributor workspace: one reviewer accepts the submitted revision" width="520" /></a>
</p>

_Original contributor workspace: the accepted PR revision is ready to settle. Recorded 4 December 2026 · IST (UTC+05:30). Contributor release checkpoint: 14:48 IST._

---

### 02 · Shared backing and contributor selection

The upgraded workspace brings repository projects, independently funded milestones and signed applications together. Multiple backers fund the exact target; the owner selects a contributor who has accepted the fixed terms.

[Explore the current workspace](https://bagley-ebon.vercel.app/#/work) · [Inspect open funding](https://bagley-ebon.vercel.app/#/work/tasks/4)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-overview-chrome-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/work-overview-chrome.jpg" alt="Current workspace: shared funding, project policy and visible milestone states" width="520" /></a>
</p>

_Current workspace: shared funding, project policy and visible milestone states. Compact detail preview; the full app capture is linked. Recorded 5 December 2026 · IST (UTC+05:30). Complete workflow release checkpoint: 14:22 IST._

---

### 03 · Review the exact revision

Review votes bind the submitted revision and commit. Requesting changes and resubmitting clears earlier votes; settlement requires the configured approval quorum.

[Inspect the one-of-two review example](https://bagley-ebon.vercel.app/#/work/tasks/5)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-review-chrome-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/work-review-chrome.jpg" alt="Council review: signed selection, the pinned commit and one of two required approvals" width="520" /></a>
</p>

_Council review: signed selection, the pinned commit and one of two required approvals. Compact detail preview; the full app capture is linked. Recorded 5 December 2026 · IST (UTC+05:30). Complete workflow release checkpoint: 14:22 IST._

---

### 04 · Settlement Passport · the complete evidence trail

Five checks connect funded terms, revision and decision quorum, completed allocation, atomic payout/publication, and the original independent Threads receipt. Download JSON, share it and re-import it without a wallet. Current GitHub observations remain separate from the historical settlement.

[Inspect the fresh Adena settlement #7](https://bagley-ebon.vercel.app/#/work/tasks/7) · [Import a passport](https://bagley-ebon.vercel.app/#/work/verify)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-passport-chrome-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/work-passport-chrome.jpg" alt="Upgraded passport: public-record checks across the policy, decision, payment and external receipt" width="520" /></a>
</p>

_Upgraded passport: public-record checks across the policy, decision, payment and external receipt. Compact detail preview; the full app capture is linked. Recorded 5 December 2026 · IST (UTC+05:30). Complete workflow release checkpoint: 14:22 IST._

---

### 05 · Disputes with an exact recovery path

A separate arbiter council must agree on the same contributor allocation. The completed example pays 33.33% to the contributor; the unallocated shares remain claimable by the original backers, including integer rounding.

[Inspect arbitration and refunds](https://bagley-ebon.vercel.app/#/work/tasks/2)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-arbitration-chrome-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/work-arbitration-chrome.jpg" alt="Arbitration: matching council decisions, contributor allocation and verified settlement" width="520" /></a>
</p>

_Arbitration: matching council decisions, contributor allocation and verified settlement. Compact detail preview; the full app capture is linked. Recorded 5 December 2026 · IST (UTC+05:30). Complete workflow release checkpoint: 14:22 IST._

---

### 06 · A contribution history built from paid outcomes

Profiles connect wallet-owned metadata with chain-derived earnings, paid contributions and linked work. Owner feedback is shown as opinion; a profile does not attest ownership of a GitHub identity.

[Inspect the contributor profile](https://bagley-ebon.vercel.app/#/work/people/g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-profile-chrome-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/work-profile-chrome.jpg" alt="Contributor profile: paid-work history, earnings and owner feedback" width="520" /></a>
</p>

_Contributor profile: paid-work history, earnings and owner feedback. Compact detail preview; the full app capture is linked. Recorded 5 December 2026 · IST (UTC+05:30). Complete workflow release checkpoint: 14:22 IST._

---

### 07 · Reciprocal Agreements and local rehearsal

The original Agreements flow combines a funding transfer, a Bagley project role grant and publication. All required effects commit together or execution aborts. These earlier screenshots show the explicitly local rehearsal: it sends no blockchain transactions and moves no real funds.

[Try the local rehearsal](https://bagley-ebon.vercel.app/#/rehearsal) · [Inspect the signed Onyx evidence](https://github.com/isharik/Bagley/blob/main/docs/evidence/onyx-1-demo.json)

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/agreement-ready-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/agreement-ready.jpg" alt="Earlier local rehearsal: all three approvals and the reserved deposit are ready" width="520" /></a>
</p>

_Earlier local rehearsal: all three approvals and the reserved deposit are ready. Compact detail preview; the full app capture is linked. Recorded 4 December 2026 · IST (UTC+05:30)._

<p align="center">
  <a href="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/agreement-rollback-clean.jpg"><img src="https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/previews/agreement-rollback.jpg" alt="Earlier local rehearsal: a rejected final effect leaves the agreement unexecuted" width="520" /></a>
</p>

_Earlier local rehearsal: a rejected final effect leaves the agreement unexecuted. Compact detail preview; the full app capture is linked. Recorded 4 December 2026 · IST (UTC+05:30)._

---

## Architecture

```mermaid
flowchart LR
  G[Public GitHub issue / PR] --> UI[Browser workspace]
  UI --> A[Adena / direct account]
  CLI[CLI / MCP: unsigned plans] --> A
  A --> W[Work realm: policy, backing, selection, review, arbitration]
  S[Native session: capped Fund only] --> W
  W -->|one transaction| P[Contributor payment]
  W -->|same transaction| T[Independent Threads publication]
  W --> R[Backer refund claims]
  W --> V[Portable Settlement Passport]
  P --> V
  T --> V
```

[Live work realm](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1) · [Rules package](https://onyx.testnets.gno.land/p/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/workrules/v1) · [Architecture](docs/ARCHITECTURE.md)

## Evidence and boundaries

The upgrade passed **44 signed Onyx checks**, including co-funding, signed selection, change requests, resubmission, two-reviewer approval, two-arbiter allocation, settlement replay rejection and exact refunds. The isolated local-node run additionally broadcasts a deliberately under-gassed settlement and proves rollback, exercises a real native session credential against its spending cap and privilege restrictions, and verifies deadline recovery. [Onyx evidence](docs/evidence/work-onyx-1-demo.json) · [Local evidence](docs/evidence/work-dev-demo.json) · [Source equality](docs/evidence/work-deployment.json).

The browser suite covers mismatched terms, tampered files, decision quorums, refund rounding, changing post-settlement metadata, forged transaction events and missing services. The new passport was downloaded and re-imported successfully in Chrome. A follow-up live run also signed project creation, issue-based milestone creation, backing, assignment, change request, final review and settlement through Adena; counterparties signed with dedicated test accounts. [Browser replay evidence](docs/evidence/work-adena-upgrade.json) · [Fresh passport #7](docs/evidence/work-passport-7.json). [Browser-exported example](docs/evidence/work-passport-1.json).

Bagley is an independent **testnet** project, not an audited production escrow. Named councils are trusted human decision-makers; ratings are subjective owner feedback. Profiles do not prove ownership of a GitHub identity. The browser verifies public RPC observations rather than validator signatures; GitHub head checks happen in the client and are not an on-chain oracle. A SHA-256 file fingerprint detects modifications but is not a signature. No organic adoption or competitive ranking is claimed. [Threat model](docs/THREAT-MODEL.md).

## Earlier compatible workflows

The original [single-contributor milestone guide](docs/MILESTONES.md), [legacy passport #2](https://bagley-ebon.vercel.app/#/passport/2), and [Adena replay evidence](docs/evidence/milestone-adena-2.json) remain available. Existing immutable deployments and records are preserved. The primary homepage now opens the complete contribution workspace at `#/work`.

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
gno test -p 1 -v ./contracts/p/terms ./contracts/p/workrules ./contracts/r/coordinator ./contracts/r/escrow ./contracts/r/publications ./contracts/r/roles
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

The frontend release is `0.3.0`. The agreements coordinator is `v3`, and the contributor milestones realm is `v1`. Their deposits and consent records are separate. Agreement approvals bind the coordinator path and milestone evidence binds the terms and submission revision.

## Security and limits

Read [SECURITY.md](SECURITY.md) and the [threat model](docs/THREAT-MODEL.md). This is an independently built, tested **testnet release**, not a claim of a professional security audit or a proof of complete correctness.

GitHub provides public issue and commit metadata. The nominated reviewer attests whether the work meets the deliverable. Bagley enforces that signature, the escrow rules, and atomic settlement on-chain. Agreement role changes apply to Bagley's own Gno permissions realm. Project owners retain their ordinary management powers after execution.

Build and test costs are zero using the local node, public testnet, and faucet. Mainnet deployment and use would require real GNOT and an additional security review. Retention prizes and future adoption thresholds are not represented as achieved.

## Contributors

[@isharik](https://github.com/isharik)

## License and attribution

Original Bagley code and identity: MIT. React, Vite, TypeScript, Lucide, and Fontsource retain their respective licenses. DM Sans and Manrope are self-hosted under their font licenses. Gno is a separate project with its own licensing and network interaction terms. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
