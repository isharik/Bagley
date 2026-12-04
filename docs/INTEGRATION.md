# Integration guide

Contributor milestones use the public GitHub REST API for evidence and the pinned Gno Threads realm for on-chain receipts. The reciprocal agreement coordinator dispatches to three fixed Bagley realms.

## Milestone integrations

- **GitHub.** The browser reads a public issue or PR by its GitHub URL. It checks the stable base repository ID and pins the PR head commit. A fresh GitHub read before browser approval catches a changed head. The Gno realm trusts the nominated reviewer to attest to the revision.
- **Gno Threads.** The milestones realm calls `Post` inside settlement at a discussion derived from its own module path and milestone ID. The realm stores the returned thread ID with the settlement height. Use the stored ID to resolve receipt provenance.
- **Adena.** The browser establishes a connection and checks the current chain and address before each contract request. Returning to an already authorized origin still requires a current account and network check.

See the [milestone workflow and public evidence](MILESTONES.md) for the transaction sequence and trust boundaries.

## Requirements for an application integration

1. Its actual owner or authorized party must grant a local consent through an authenticated crossing entry point.
2. That consent must bind the whole-agreement digest, exact effect arguments, expiry, and the authorized coordinator generation.
3. Any relevant state version or revocation epoch must be snapshotted and checked at execution.
4. Its effect function must verify its live realm frame and immediate coordinator caller.
5. It must recheck authorization locally, consume consent once, and propagate any failure.
6. It must return only safe read values, not mutable internal pointers or bankers.
7. Its postconditions must have an explicit meaning that can be verified in the transaction.

Do not implement this as an arbitrary callback supplied by a user. Gno interface signatures do not by themselves make an implementation safe. Review canonical types, authority borrowing, and returned references against the [realm-author security guide](https://docs.gno.land/resources/gno-security-guide/).

## Calling the current release

The agreement frontend reads `public/deployment.json` and derives its application realm paths from the coordinator. The contributor frontend pins the milestone and Threads paths in `src/milestones/model.ts`. Each deployed module declares its own path in `gnomod.toml`. An agreement owner's approval sends two `MsgCall` messages in one transaction, `roles.Authorize` and coordinator `Approve`. The curator's approval uses `publications.Authorize` and coordinator `Approve`.

The package `contracts/p/terms` is reusable for canonical encoding, amount bounds, address checks, and manifest hashing. It does not authenticate callers on behalf of a consuming realm. The realm must hold its own state privately and verify its own `cur` frame.

## External adoption

Bagley calls an independent Threads deployment. Adoption by other projects, such as importing Bagley's library or calling its realms, remains a separate milestone.
