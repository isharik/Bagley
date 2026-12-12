# Gnome Tavern submission

## Short description

**Bagley — Back the work. Carry the proof.**

Pool funding for GitHub work, select contributors and review exact commits with configurable councils. Resolve disputes into exact payouts and backer refunds. Carry the outcome in a verifiable Settlement Passport.

The [full submission description](DORAHACKS.md) leads with the complete contribution-to-evidence workflow, not escrow alone. It includes architecture, the real settlement, supporting features and explicit verification boundaries.

## Mainnet requirement update

The organizer message supplied on 12 December requires a **live mainnet deployment** before 18 December 2026, 01:00 UTC / 06:30 IST. Mainnet preparation and 66 local signed checks are complete, but funding and deployment are pending. Do not submit the Onyx link as satisfying this requirement. [Deployment runbook](MAINNET.md) · [Preflight](evidence/mainnet-preflight.json).

## Current release

[Contribution workspace](https://bagley-ebon.vercel.app/#/work) · [Project policy](https://bagley-ebon.vercel.app/#/work/projects/1) · [Two-reviewer settlement](https://bagley-ebon.vercel.app/#/work/tasks/1) · [Arbitration settlement](https://bagley-ebon.vercel.app/#/work/tasks/2) · [Onyx work realm](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1)

The earlier links below remain compatible. Controlled testnet records are protocol verification, not independent adoption.

## Earlier links

- [Settlement Passport](https://bagley-ebon.vercel.app/#/passport/2) and [judge preview](https://bagley-ebon.vercel.app/#/milestones/2). Anyone can inspect the checks and settled milestone without an account.
- [Onyx milestone](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1:2) and [external Threads receipt](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0:thread/3).
- [Public GitHub repository](https://github.com/isharik/Bagley).
- [Adena replay transaction evidence](evidence/milestone-adena-2.json).
- [Workflow, design boundaries, and reproducible evidence](MILESTONES.md).

## What is original

Bagley pairs exact-commit acceptance and native funding with an atomic write to an independently deployed Gno application. The on-chain reviewer controls acceptance and the transaction commits payment and the receipt together. A portable Settlement Passport rechecks this outcome: terms, approval, exact transfer, matching external publication and settlement must agree, with the three events in one successful transaction. Current GitHub observations remain separate. Missing evidence stays unavailable, and RPC trust is explicit.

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

The [DoraHacks listing](https://dorahacks.io/hackathon/gnome-tavern/detail) historically required a public repository, an Onyx deployment and a demo video. The supplied December 12 organizer update additionally requires mainnet deployment for judging and prizes. Add the new video to the submission form before submitting.

Eligibility, organizer KYC, legal acceptance, DoraHacks submission, and subsequent retention checkpoints are actions or future outcomes for the entrant, not completed software features. No users, external integrations, followers, or retention metrics are fabricated.
