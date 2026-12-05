# Threat model

## Work v1 additions

- Caller authority is derived from the crossing frame; arbitrary intermediaries cannot invent a depositor. Fund requires an exact native origin-send envelope. All other mutations reject attached coins.
- Native session credentials are accepted only by Fund within the fixed cumulative project/session cap. Privileged calls require a direct master account. A new session is a separate budget, not an aggregate owner cap.
- Applications bind fixed terms; the worker cannot be owner, reviewer, arbiter or backer. Arbiters are separate from owner/reviewers and cannot fund their disputes. Owner/reviewer overlap remains permitted and visible.
- Review votes bind the exact revision and are cleared on resubmission. Duplicate council votes, stale digests, premature settlement, unauthorized resolution and replay are rejected.
- Arbitration needs matching allocation votes; failure to reach a quorum cannot extend funds beyond the resolution deadline. Reviewer/arbiter judgments are trusted and may be biased or collusive. Test identities are controlled by the maintainer and do not demonstrate independent governance.
- Each backing's allocated payout plus its refundable remainder equals its original amount, including integer rounding. Refunds return only to the credited backer and cannot be replayed.
- State is set before the pinned external publication, and Gno rolls application effects back on abort. Failed gas fees may remain charged. No arbitrary callback target is accepted.
- Passports exclude mutable ratings, refund claims and project task lists. Strict import validation and live comparison precede historical reference reads. Public RPC is a trust dependency; file fingerprints are not signatures. GitHub metadata is a client check and an attestation input, not an on-chain oracle or proof of identity.
- Agent plans never execute, read keys or accept a caller-selected RPC/realm. User notes remain literal argument data. Browser signing independently rechecks the active account and network.
- Bounded arrays/pages protect individual operations. Persistent state and profile counters still grow, and no general storage pruning or external audit is claimed.

## Protected assets

Agreement and milestone deposits, role and publication authority, participant consent, accepted contribution evidence, and receipt provenance.

## Adversaries and controls

| Threat                                                      | Control                                                                             | Verification                                                  |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| An intermediary claims a phantom native payment             | Direct-user-call guard paired with exact envelope checks                            | Gno escrow tests                                              |
| A foreign account approves another participant's obligation | Derive caller from the current crossing frame                                       | Gno coordinator tests                                         |
| Terms change after consent                                  | New digest, revision, cleared approvals, local digest binding                       | Gno revision test; browser manifest tests                     |
| An outsider creates a deposit at a known digest             | Deposit slot includes sponsor identity                                              | Gno preemption test                                           |
| A cancelled agreement receives a later deposit              | Funding tombstone recorded on cancellation                                          | Gno cancellation-before-funding test                          |
| Another realm spends the escrow                             | Fixed coordinator path and exact local deposit authorization                        | Gno release authorization test                                |
| Owner state changes after approval                          | Snapshot and recheck project version                                                | Gno permission version test                                   |
| Curator revokes or invalidates permissions                  | Local revocation and curator epoch checks                                           | Gno publication tests                                         |
| A finalized agreement executes again                        | Consumed agreement and local consents                                               | Local and Onyx replay scenario                                |
| One effect fails after execution starts                     | Chain-level transaction rollback; no recover across realms                          | Broadcast under-gassed local transaction and state comparison |
| A malicious RPC changes displayed terms                     | Client recomputes the manifest from displayed values                                | Browser test against actual chain evidence                    |
| Browser account/network changes while a review is open      | Read wallet account and chain again before signing                                  | Wallet regression tests and Onyx Adena replay                 |
| Markdown or HTML injection                                  | React text rendering; realm output encodes user prose as JSON and escapes backticks | Serializer tests and source review                            |

## Contributor milestones

| Threat                                               | Control                                                                                                                       | Verification                                                                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| The author changes a PR after review                 | Browser re-fetches the head before approval. The contract binds review and settlement to the exact submitted evidence digest. | GitHub metadata checks, local stale-evidence rejection, and signed Onyx replay |
| An unauthorized wallet funds or approves work        | Crossing-frame checks enforce sponsor and reviewer authority, and funding validates the exact envelope.                       | Isolated local-node scenario                                                   |
| A Threads write aborts after the payout begins       | The chain rolls back the transfer, receipt state, and publication together.                                                   | [Failed broadcast and successful retry](evidence/threads-onyx-proof.json)      |
| Someone posts their own purported receipt in Threads | The frontend links only the thread identifier saved by the milestone settlement.                                              | [Onyx receipt evidence](evidence/milestone-adena-2.json)                       |

The reviewer is trusted to evaluate the contribution. The project's GitHub metadata and PR evidence can be inspected publicly. Direct chain callers may supply an attestation outside the UI's GitHub checks.

## Trust assumptions

The Gno runtime and consensus enforce frame identity, native-coin transfers, and transaction rollback. The shipped immutable coordinator/application code is trusted as the reviewed release. The frontend origin and wallet extension must be authentic. RPC responses are not light-client proofs. Participants must read effects and understand that granted project permissions can be changed later under the project's normal authority.

## Out of scope

Sybil resistance, real-world identity, employment or legal contract enforcement, external work verification, cross-chain execution, general-purpose contract automation, formal verification of GnoVM, and mainnet financial safety.

This document describes controls and observed tests, not an independent security audit.
