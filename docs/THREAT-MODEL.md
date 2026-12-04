# Threat model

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
