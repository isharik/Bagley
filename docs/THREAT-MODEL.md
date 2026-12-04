# Threat model

## Protected assets

Agreement deposits, application permissions, curator publication authority, participant consent, and the user's understanding of the exact signed terms.

## Adversaries and controls

| Threat                                                      | Control                                                                             | Verification                                                                                  |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| An intermediary claims a phantom native payment             | Direct-user-call guard paired with exact envelope checks                            | Gno escrow tests                                                                              |
| A foreign account approves another participant's obligation | Derive caller from the current crossing frame                                       | Gno coordinator tests                                                                         |
| Terms change after consent                                  | New digest, revision, cleared approvals, local digest binding                       | Gno revision test; browser manifest tests                                                     |
| An outsider creates a deposit at a known digest             | Deposit slot includes sponsor identity                                              | Gno preemption test                                                                           |
| A cancelled agreement receives a later deposit              | Funding tombstone recorded on cancellation                                          | Gno cancellation-before-funding test                                                          |
| Another realm spends the escrow                             | Fixed coordinator path and exact local deposit authorization                        | Gno release authorization test                                                                |
| Owner state changes after approval                          | Snapshot and recheck project version                                                | Gno permission version test                                                                   |
| Curator revokes or invalidates permissions                  | Local revocation and curator epoch checks                                           | Gno publication tests                                                                         |
| A finalized agreement executes again                        | Consumed agreement and local consents                                               | Local and Onyx replay scenario                                                                |
| One effect fails after execution starts                     | Chain-level transaction rollback; no recover across realms                          | Broadcast under-gassed local transaction and state comparison                                 |
| A malicious RPC changes displayed terms                     | Client recomputes the manifest from displayed values                                | Browser test against actual chain evidence                                                    |
| Browser account/network changes while a review is open      | Read wallet account and chain again before signing                                  | Explicit wallet boundary implementation; extension signing still requires device verification |
| Markdown or HTML injection                                  | React text rendering; realm output encodes user prose as JSON and escapes backticks | Serializer tests and source review                                                            |

## Trust assumptions

The Gno runtime and consensus enforce frame identity, native-coin transfers, and transaction rollback. The shipped immutable coordinator/application code is trusted as the reviewed release. The frontend origin and wallet extension must be authentic. RPC responses are not light-client proofs. Participants must read effects and understand that granted project permissions can be changed later under the project's normal authority.

## Out of scope

Sybil resistance, real-world identity, employment or legal contract enforcement, external work verification, cross-chain execution, general-purpose contract automation, formal verification of GnoVM, and mainnet financial safety.

This document describes controls and observed tests, not an independent security audit.
