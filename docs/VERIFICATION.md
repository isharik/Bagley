# Verification record

Observed on 4 December 2026 using Node 24.16.0, Gno v1.8.1, and the configured Onyx testnet. These results describe this release, not an independent security audit.

## Contracts and real transactions

- All 12 Gno unit tests pass using the unmodified official toolchain.
- The isolated local-node scenario creates three fresh signing identities, broadcasts funding and independent approvals, revokes consent, proves execution rejection, then reapproves and executes successfully.
- A deliberately under-gassed **broadcast** transaction fails on the local node. The agreement remains unexecuted and funded, the role remains unchanged, and publication remains absent. The subsequent valid execution succeeds. Failed transaction fees are outside the rollback guarantee.
- The same signed success/revocation/replay scenario passes on **Onyx v3**, agreement 1, execution block **1615366**. Permission and publication are queried after execution.
- All five production Gno files match the deployed source **byte for byte**. See `evidence/source-verification.json` for hashes and observation height.

Reproduce with `gno test -p 1 -v ./contracts/...`, `npm run test:chain`, and `npm run verify:deployment`. The isolated scenario needs `gno`, `gnokey`, `gnodev`, and `GNOROOT`; it needs no funded external account. Deployment and public testnet replay instructions are in `DEPLOYMENT.md`.

## Browser and interface

- TypeScript strict checking and 22 browser-logic tests cover exact amounts, canonical hashing against a real Gno fixture, forged manifest rejection, RPC response decoding, wallet account/network changes, and rehearsal lifecycle rules.
- Production build completes. The homepage and agreement workspace were reviewed in the in-app browser at desktop and mobile breakpoints. The effective narrow viewport was 298 CSS pixels; neither view produced horizontal document overflow.
- Browser walkthrough: create an agreement, review exact terms, reserve the deposit, switch through the three participants, approve, simulate a failed final effect, verify unchanged readiness, and execute all three effects.
- Homepage illustration: toggle each independent promise, commit only after all approve, and reset. It is explicitly labeled as an illustration with no transactions.
- The live workspace reads Onyx agreement 1, verifies its displayed manifest hash, and shows the confirmed execution block. No browser console warnings or errors were observed in that walkthrough.
- Dialog controls are named, keyboard focus enters the native modal, and mobile navigation and layouts remain usable. Reduced-motion styles are included. This is manual accessibility review, not a full assistive-technology certification.

Screenshots are in `images/`. The annotated video uses actual captured product states; it distinguishes the local rehearsal from the confirmed Onyx record.

## Security and delivery limits

The Adena API boundary is checked against its documented interface and tested for account/network changes. An actual Adena extension signing flow was **not** exercised in this browser; the full signing scenario uses native `gnokey` instead. Public RPC reads do not provide light-client verification of every state claim.

The lockfile is committed. Production dependency audit reports no known vulnerabilities at the time checked. Host-specific `_headers` enforcement must be verified when hosting changes. No paid service, API key, seed phrase, or private signing key is part of the frontend or source delivery.

The GitHub CI workflow is included with pinned action revisions. It has not run on GitHub because the user deferred the repository push. Public repository publication and entrant submission actions remain open in `REQUIREMENTS.md`.
