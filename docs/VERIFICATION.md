# Verification record

## Settlement Passport · 5 December 2026

- The release adds passport export/import and read-only record verification without changing deployed contracts or the signing workflow.
- TypeScript strict checking and the frontend suite pass: **55 tests**, including passport tampering, substituted commits and recipients, wrong deployments, oversized files, missing events, wrong event origins, duplicate attributes, failed transactions, cross-transaction event assembly, reply substitution, the actual browser-exported file and unavailable network/historical data.
- An opt-in integration test read milestone #2, its live project, Onyx block **1,616,475**, and the independently deployed Threads receipt **#3**. All five required chain checks passed: terms, accepted revision, completed record, atomic transfer/publication events and original external receipt.
- The historical transaction contains a **10,000 ugnot** transfer to the recorded contributor, the external Threads `Post` and Bagley's `MilestoneSettled` event in the same successful result. The public data used for deterministic regression tests is included in `src/milestones/__fixtures__/settlement-2.json`.
- Current GitHub status is reported separately and does not replace or invalidate historical approval. No new wallet transaction, deposit or signature is needed for a passport.
- The production build was served on localhost and checked in the browser. Downloading the real passport and importing that file returned all five verified chain checks. Importing an altered amount was rejected before live verification. Empty-verifier navigation and recovery to the live example were checked after fixing a routing issue. The narrow viewport measured 286 CSS pixels with no document overflow; the checked passport page emitted no browser warnings or errors.
- [Full passport screenshot](images/settlement-passport.jpg), [transaction checks](images/settlement-atomic-checks.jpg), [tamper rejection](images/settlement-tamper-rejected.jpg), and the [actual browser-exported passport](evidence/settlement-passport-2.json) are included for review. The production build, formatting checks and production dependency audit passed; the audit reported no known production vulnerabilities at the time of this check.

Reproduce using the commands in the [passport specification](SETTLEMENT-PASSPORT.md). Public RPC records are trusted observations, not validator-signature proofs. Earlier contract and wallet verification below describes the pre-existing deployed workflow.

Observed on 4 December 2026 using Node 24.16.0, Gno v1.8.1, and the configured Onyx testnet. These results describe this release, not an independent security audit.

## Contracts and real transactions

- All 12 Gno unit tests pass using the unmodified official toolchain.
- The isolated local-node scenario creates three fresh signing identities, broadcasts funding and independent approvals, revokes consent, proves execution rejection, then reapproves and executes successfully.
- A deliberately under-gassed **broadcast** transaction fails on the local node. The agreement remains unexecuted and funded, the role remains unchanged, and publication remains absent. The subsequent valid execution succeeds. Failed transaction fees are outside the rollback guarantee.
- The same signed success/revocation/replay scenario passes on **Onyx v3**, agreement 1, execution block **1615366**. Permission and publication are queried after execution.
- The five original agreement source files match the deployed source byte for byte. See [agreement source verification](evidence/source-verification.json) and the separate [milestone source and deployment record](evidence/milestone-onyx-submission.json).

Reproduce with `gno test -p 1 -v ./contracts/...`, `npm run test:chain`, and `npm run verify:deployment`. The isolated scenario needs `gno`, `gnokey`, `gnodev`, and `GNOROOT`; it needs no funded external account. Deployment and public testnet replay instructions are in `DEPLOYMENT.md`.

## Browser and interface

- TypeScript strict checking and 32 tests cover agreement and milestone amounts and hashes, GitHub link validation, evidence revision checks, stale wallet state, Adena reconnect, RPC decoding, and rehearsal lifecycle rules.
- Production build completes. The homepage and agreement workspace were reviewed in the in-app browser at desktop and mobile breakpoints. The effective narrow viewport was 298 CSS pixels; neither view produced horizontal document overflow.
- Browser walkthrough: create an agreement, review exact terms, reserve the deposit, switch through the three participants, approve, simulate a failed final effect, verify unchanged readiness, and execute all three effects.
- Homepage illustration: toggle each independent promise, commit only after all approve, and reset. It is explicitly labeled as an illustration with no transactions.
- The live workspace reads Onyx agreement 1, verifies its displayed manifest hash, and shows the confirmed execution block. No browser console warnings or errors were observed in that walkthrough.
- Dialog controls are named, keyboard focus enters the native modal, and mobile navigation and layouts remain usable. Reduced-motion styles are included. This is manual accessibility review, not a full assistive-technology certification.

Static screenshots are in `images/`.

## Security and delivery limits

Chrome with the Adena extension connected to the public judge preview and imported a GitHub issue. Adena signed milestone 2 creation, the exact 0.01 testnet GNOT deposit, and settlement. Separate dedicated `gnokey` accounts signed contributor acceptance, submission, a requested change, resubmission, and reviewer approval. A reload exposed Adena's documented `ALREADY_CONNECTED` response, and the patched preview reconnected and settled after a hard refresh. RPC checks confirmed a 10,000 ugnot recipient balance increase and one external Threads receipt. [Browser replay transaction evidence](evidence/milestone-adena-2.json).

The lockfile is committed. Production dependency audit reports no known vulnerabilities at the time checked. The judge preview serves the static build over HTTPS. Its host omits the response headers declared in `public/_headers`; use a host that supports those headers for production. No paid service, API key, seed phrase, or private signing key is part of the frontend or source delivery.

The GitHub release run passed the frontend build, production dependency audit, 12 Gno unit tests, and isolated-node broadcast scenario. See the [release CI run](https://github.com/isharik/Bagley/actions/runs/47308397652). Entrant submission actions are listed in [SUBMISSION.md](SUBMISSION.md).
