# Verification record

## Browser connection recovery · 12 December 2026

The primary Onyx endpoint responded to server-side POST queries but its browser CORS preflight timed out during investigation. The Adena-configured Onbloc endpoint responded to preflight with `Access-Control-Allow-Origin: *`, allowed POST and `content-type`, reported `onyx-1`, and returned the original work realm as live with the expected creator.

Browser reads now use bounded transport failover to `https://onyx.rpc.onbloc.xyz`, verifying the backup chain before realm reads. Vercel and static-host CSP allow that exact additional origin. Application errors, aborted requests and transaction broadcasts are not retried; arbitrary configured endpoints and mainnet cannot use the Onyx fallback. Wallet requests use the verified active route. Connecting Adena no longer depends on index availability; live contribution and milestone actions retain their activation/verified-state guards. The connection indicator turns gray when live reads are unavailable.

**84 application tests**, seven agent tests and five deployment-tool tests pass. New cases cover transport recovery, wrong-chain backup rejection, mainnet isolation, untrusted endpoints, application errors, cancellation, no broadcast retry and one wallet request using the verified recovery route. No contract source changed.

Chrome loaded the built application on localhost with live project spaces, all eight current milestones and reconciled accounting. Adena initially required local unlocking and then correctly rejected a mainnet/Onyx mismatch. After selecting the existing Onyx network, the workspace showed the deployment account connected and enabled New project. No signing or value transfer was requested.

## Mainnet preparation · 12 December 2026

Mainnet deployment is pending funding. The prepared source bundle passed 16 Gno unit tests and 66 signed checks on an isolated **local dev chain**, using 55 hash-pinned source files from 19 live mainnet dependencies. No mainnet transaction was sent. All 78 application tests, seven agent tests and five deployment-tool checks pass; the production build, formatting and production dependency audit pass. The original Agreements/milestone/work regression scenario also passed using the offline test dependency snapshot. Frontend checks cover chain-bound digests/passports, rejection of cross-network imports, matching actual local mainnet-Threads payout/Post events, and inactive signing for absent/inert packages.

The first mainnet CI rehearsal exposed a dependency layout collision: on-chain `_filetest.gno` files are serialized flat, while Gno expects the canonical `filetests/` directory on disk. Dependency staging now preserves all 55 pinned sources in that layout and removes an earlier flat duplicate only when its hash matches the pinned source. A regression test rejects removal of modified files. This fixes the rehearsal without removing the signed workflow check or changing the deployed Onyx contracts.

During an Onyx node outage, the workspace clears stale live records and accounting and offers the two recorded settlement exports (#7 and #1) as an explicitly historical, read-only archive. Each export passes the normal schema, domain and fingerprint validator offline. No fresh on-chain verification badge is manufactured; signing stays disabled. Automated checks cover offline validation, tampering, cross-network rejection and clear transport errors.

The corrected mainnet-source signed rerun passed 65 checks with zero final escrow liability; the expiry-poll check count varies with local block timing. The earlier 66-check evidence remains unchanged. A browser opened the production build locally, displayed both archived passports during the real Onyx outage and downloaded passport #7 successfully. Switching to mainnet showed the absent-deployment warning, no Onyx archive, disabled Connect/New project and unknown balances. This run made no wallet transaction.

The final read-only preflight reports all eight Onyx GPAS verdicts as passed and a zero mainnet deployer balance. The Onyx RPC became unavailable during final checks, so the report marks fresh Onyx liveness/source checks unavailable; older source verification remains historical. The mainnet browser preview correctly disabled Connect/New project while the work realm was absent. Switching to Onyx preserved the network label but its RPC read failed; no browser settlement replay is claimed for this preparation run. [Runbook](MAINNET.md) · [Local rehearsal](evidence/mainnet-local-rehearsal.json) · [Mainnet source plan](evidence/mainnet-source-plan.json) · [Preflight](evidence/mainnet-preflight.json).

## Complete contribution workflow · 5 December 2026

- Strict TypeScript, **70 frontend/domain tests** and **six Node agent tests** pass. One opt-in historical integration test is skipped in the offline default; live verification was separately exercised in Chrome.
- **44 signed Onyx checks** pass: two backers, signed applicant consent and assignment, change request and resubmission, stale/duplicate/foreign decision rejection, 2-of-2 review settlement, 2-of-2 arbitration with a 33.33% contributor share, exact backer refunds, cancellation and replay rejection. [Public evidence](evidence/work-onyx-1-demo.json).
- The completed public test run deposited **212,348 ugnot**, paid **133,330**, refunded **79,018** and ended at **zero outstanding liability**. Later open inspection examples deliberately hold their backed testnet amounts; the dashboard displays current totals rather than this historical snapshot.
- The full isolated signed-node scenario also checks native session funding: 6,000 + 4,000 ugnot succeeds at a 10,000 cap, the next ugnot fails, and delegated profile mutation fails. Master cancellation/refund recovers funds. Block-time expiry and an intentionally under-gassed settlement broadcast are checked. Failed settlement preserves escrow, approval and absence of a receipt. [Local evidence](evidence/work-dev-demo.json).
- Work realm and rules source match Onyx byte for byte. [Deployment/source hashes](evidence/work-deployment.json). No old deployment is overwritten.
- Chrome opened the production build on localhost and read the real new Onyx records. The settled milestone's five historical checks passed; downloading and importing the resulting JSON passed again. [Actual browser export](evidence/work-passport-1.json). The record is still valid after its owner rating and after additional milestones are created.
- The final isolated replay passed all **65 work checks** plus the original agreement and milestone scenarios. All **16 Gno unit tests** pass with explicit package paths (avoiding recursive workspace/dependency discovery on Windows).
- The new workspace and settled passport were tested at an effective narrow viewport of **286 CSS pixels** with no horizontal document overflow and no captured browser warnings/errors. Chrome search, project/record navigation and profile history were checked; route changes clear filters and stale actions. Five Chrome screenshots are included in images/work-*.jpg.
- The follow-up live Vercel replay created project **2** and milestone **7** using Adena in Chrome. Adena signed project creation, milestone creation, 6,000 ugnot of backing, applicant assignment, a requested change, revision-two approval and settlement. Dedicated gnokey accounts supplied the other 4,000 ugnot backing, application, submissions and second review. The same public PR head was resubmitted under a new submission revision; no new code authorship is claimed.
- The browser showed one approval out of two with no settlement action, then two approvals and the settlement action. Settlement at **Onyx block 1,639,780** paid **10,000 ugnot** and created independent Threads receipt **6**. All five historical passport checks passed, and the downloaded file passed again after import in Chrome. [Signed browser/CLI evidence](evidence/work-adena-upgrade.json) · [Actual browser export](evidence/work-passport-7.json) · [Live result](https://bagley-ebon.vercel.app/#/work/tasks/7).
- This is a mixed-role replay, not an all-role Adena replay: the user's extension had one account. Its owner is also one named reviewer, which is allowed and visible in the fixed project policy. Separate test wallets provide the contributor, second backer, second reviewer and arbiter. All are controlled verification roles, not independent usage.
- The browser replay exposed a nested issue-picker form and a misleading locked-wallet error. Issue discovery now uses a section with an explicit non-submit browse button and Enter handling. A regression test guards against nested forms. Wallet read failure is distinguished from an actual account change, and recovery offers reconnect without discarding the form. The wallet's auto-lock setting was not changed; the user locally unlocked it.
- Dedicated test accounts sign the new protocol replay through gnokey. The prior Adena browser replay below remains separate evidence; this report does not label CLI signatures as Adena signatures. Public examples and all roles are maintainer-controlled verification, not independent adoption.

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

Reproduce with `gno test -p 1 -v ./contracts/p/terms ./contracts/p/workrules ./contracts/r/coordinator ./contracts/r/escrow ./contracts/r/publications ./contracts/r/roles`, `npm run test:chain`, and `npm run verify:deployment`. The isolated scenario needs `gno`, `gnokey`, `gnodev`, and `GNOROOT`; it needs no funded external account. Deployment and public testnet replay instructions are in `DEPLOYMENT.md`.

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
