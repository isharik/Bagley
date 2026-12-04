# Gnome Tavern submission

## Short description

Bagley lets open-source teams fund a public GitHub issue, accept a contribution at an exact commit, and settle payment and a public Gno Threads receipt in one Onyx transaction. It combines contributor acceptance, signed milestone review, exact native-coin escrow, and an inspectable payout record.

## Links

- [Judge preview](https://isharik.github.io/Bagley/#/milestones/2). Anyone can inspect the settled milestone without an account.
- [Onyx milestone](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1:2) and [external Threads receipt](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0:thread/3).
- [Public GitHub repository](https://github.com/isharik/Bagley).
- [Adena replay transaction evidence](evidence/milestone-adena-2.json).
- [Workflow, design boundaries, and reproducible evidence](MILESTONES.md).

## What is original

Bagley pairs exact-commit acceptance and native funding with an atomic write to an independently deployed Gno application. The on-chain reviewer controls acceptance and the transaction commits payment and the receipt together. The browser checks the displayed terms and evidence against their digests.

Atomic execution, multisig approval, roles, and conditional trading intents are existing techniques. Bagley does not claim those primitives are new or that an exhaustive global novelty search has been completed. Public research and the comparison are documented in `RESEARCH.md`.

## Judging evidence

| Criterion              | Concrete evidence                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Technical quality, 40% | Signed Onyx workflow, external publication, balance-based rollback proof, commit-bound review, duplicate settlement rejection, and exact deployed source |
| User appeal, 20%       | Issue import, role-aware dashboard, visible review and settlement state, and shareable receipts                                                          |
| Creativity, 20%        | A contribution becomes both a verified payout and a record in an external Gno application                                                                |
| Docs and demo, 20%     | Reproducible local test, workflow guide, public milestone and receipt, and raw transaction evidence                                                      |

## Submission notes

Submit before **18 December 2026, 01:00 UTC / 06:30 IST**, subject to organizer changes. Verify the official listing before submission. Bagley does not use the prohibited Gno prefix and does not imply official endorsement.

The [DoraHacks listing](https://dorahacks.io/hackathon/gnome-tavern/detail) requires a public repository, a working Onyx deployment, and a demo video. Add the new video to the submission form before submitting.

Eligibility, organizer KYC, legal acceptance, DoraHacks submission, and subsequent retention checkpoints are actions or future outcomes for the entrant, not completed software features. No users, external integrations, followers, or retention metrics are fabricated.
