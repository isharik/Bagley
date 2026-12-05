# Security policy

Bagley is testnet-only. Do not deposit mainnet funds or use this release for valuable rights without an independent review.

## Reporting

For a potential vulnerability, use GitHub's private vulnerability reporting for this repository if enabled, or contact the repository owner privately through an established channel. Do not publish an exploit affecting another application. No bug bounty or response-time guarantee is offered.

## Security boundaries

- Settlement Passport imports are limited to 64 KiB, accept only the supported schema and fixed deployment identities, and recompute both milestone digests and the file fingerprint. Files cannot supply executable calls or network destinations.
- A file fingerprint is not authentication. Live verification compares the complete settled record and requires matching payout, external publication and settlement events in the same successful historical transaction. The original Threads post is checked separately; matching replies are insufficient.
- Verification is read-only and does not connect Adena. Network failures remain unavailable, and GitHub's current state is separated from historical approval. The configured public RPC remains trusted; the verifier is not a consensus light client.

- Every state-mutating entry point verifies the live `cur realm` frame.
- User authorization derives from `cur.Previous()`, never a caller-supplied address or transaction-origin identity.
- Native payment acceptance requires a direct `MsgCall` EOA and exactly one `ugnot` envelope with the exact amount. `unsafe.OriginSend()` appears only behind that guard.
- The coordinator dispatches only to fixed, shipped application realms. It accepts no function, interface, banker, or arbitrary executor from a caller.
- Application consents bind the digest, exact effect arguments, deadline, owner/curator, and the coordinator generation. Permissions additionally bind the project's state version.
- The funding realm keys deposits by sponsor plus digest, preventing unrelated accounts from preempting another sponsor's deposit slot.
- Cancellation creates a funding tombstone even before a deposit exists. Expiry refunds can be requested directly from escrow.
- State and bankers are private. Public read methods return strings, numbers, booleans, or addresses, not live mutable references.
- Execution consumes the agreement and application consents inside the same chain transaction. A cross-realm abort propagates rather than being recovered.
- The frontend recomputes the domain-separated manifest digest from displayed terms before using returned agreements. Tampering with an amount, participant, network, or coordinator fails that integrity check.
- The connected wallet's account and chain are rechecked before each signing request. The app never asks for seed phrases or private keys.
- No analytics, third-party fonts, advertising scripts, or server signing keys are included.

## Milestone settlement

- Only the sponsor can reserve or recover a deposit. Funding requires the exact `ugnot` envelope from the direct signer.
- The contributor accepts the funded terms and submits a revision. The nominated reviewer authorizes the exact evidence digest. The browser re-fetches the PR head before asking the reviewer to sign an acceptance.
- GitHub supplies public metadata. The nominated reviewer's signature authorizes settlement on-chain. Registering a project space makes no claim of GitHub ownership.
- Settlement pays the pinned recipient and writes to the fixed Threads realm in one transaction. A failing publication reverts the payment and settlement state. The receipt ID stored by Bagley identifies its publication among other messages users can post on Threads.
- Cancellation and refunds follow the [milestone deadlines and consent rules](docs/MILESTONES.md). Agreement and milestone balances are held separately.

## Important limits

Native fees and storage deposits are separate from agreement deposits. Failed transactions may still consume fees. Public RPC service can be unavailable or censor requests. Manifest verification detects fabricated display terms; it does not replace a light client or authenticate every state claim from an RPC.

An owner can change a granted role later. A curator's record does not certify that external work happened. Frontend previews are observations, not reservations. Global project IDs are first-registered names in this permissions realm, not legal identities or official namespace grants.

Use `Deposit` for agreements and `Fund` for milestones. Direct transfers to the realm create no credited deposit. The contracts provide no general rescue function or administrator withdrawal.

`public/_headers` declares security headers for hosts that support that format. The judge preview host omits those headers. Verify enforcement and wallet behavior on any production host.
