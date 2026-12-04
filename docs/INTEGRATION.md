# Integration guide

The first release intentionally accepts only funding, role, and publication effects implemented by the shipped realms. Adding a target path to a web form cannot make an unrelated application compatible.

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

The source of truth for all paths is `public/deployment.json` and each module's `gnomod.toml`. The CLI demo shows complete string-argument calls. In the UI, an owner's approval contains two `MsgCall` messages: the local `roles.Authorize` and coordinator `Approve`; a curator's approval similarly calls `publications.Authorize` and coordinator `Approve`. Both messages are signed by the same wallet and commit atomically as a transaction.

The package `contracts/p/terms` is reusable for canonical encoding, amount bounds, address checks, and manifest hashing. It does not authenticate callers on behalf of a consuming realm. The realm must hold its own state privately and verify its own `cur` frame.

## External adoption

The reference applications demonstrate composition within this project. An independent application importing the library or integrating its own realm is a separate adoption milestone and is not claimed as completed.
