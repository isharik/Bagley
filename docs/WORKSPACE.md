# Contribution workspace

## Start a project

Open [the workspace](https://bagley-ebon.vercel.app/#/work), connect Adena on Onyx, and choose **New project**. Enter a public owner/repository, project title, reviewer addresses and quorum, separate arbiter addresses and quorum, and an optional delegated-funding budget. Zero disables session funding. Repository ID and display name are fetched from public GitHub metadata.

The on-chain policy is immutable. Reviewers and arbiters are unique within their councils. Arbiters cannot be the owner or reviewers and cannot back the milestones they arbitrate. The owner may be a reviewer; choose an independent council when that is your requirement. Contributor wallets must be separate from the owner, councils and backers. There is no GitHub ownership attestation: a space references a public repository without claiming to own it.

## Milestone lifecycle

The owner selects **New milestone**, chooses a live issue from the repository picker or imports its public URL, writes acceptance criteria, and sets the target and three strictly increasing deadlines within 90 days. Issue import is read-only; creating a milestone does not open a GitHub issue or modify GitHub.

- **Open:** wallets back all or part of the target; up to 16 distinct backers. No overfunding. Up to 16 contributors sign an application accepting the fixed terms. Backers cannot later be the paid contributor.
- **Assigned:** after full funding the owner selects an applicant. The selected contributor submits a PR from the same repository, binding an exact 40-character commit and revision digest.
- **Submitted / changes:** each named reviewer records one decision per revision. A change request requires a reason. A new submission clears all previous votes. Positive approval refreshes GitHub head metadata in the browser. Direct contract callers remain responsible for the truth of their attestations.
- **Approved:** the declared approval quorum has accepted the same revision. Any direct account can settle before the resolution deadline.
- **Disputed:** owner or worker opens a reasoned dispute after submission. Ordinary review is frozen. Each named arbiter records one allocation vote. The declared quorum must agree on the same basis points; divergent votes do not add together. Votes cannot be edited. If no quorum is reached, deadline recovery protects backers.
- **Resolved:** allocation 0–10,000 basis points is ready for settlement. Each backing contributes floor(amount × basisPoints / 10,000) to the contributor. Rounding remainder stays with that backer.
- **Settled:** one transaction pays the sum of the allocation and creates the original external Threads post. A failed publication aborts application effects. Fees may still be charged. Each backer claims the unallocated remainder separately, once. Ratings are permitted only after a nonzero payout, once by the owner.
- **Cancelled:** owner can cancel before assignment. Afterwards owner and worker must both consent. Anyone can expire a milestone once its applicable work, review or resolution deadline passes. Each original backer claims their own full contribution.

A milestone approved or resolved but not settled before the resolution deadline can expire into refunds; approval does not grant indefinite control of deposits. Chain block time governs deadlines; the browser's local-clock indication is advisory.

## Evidence that survives subsequent activity

The passport exports only immutable policy and completed settlement fields. It excludes project task lists, later ratings, refund claim flags and running refund totals. Therefore another milestone, a rating, or a later refund does not change the historical fingerprint. Imported files are bounded to 64 KiB, strictly validated, and compared with live records before their referenced block or receipt is trusted.

Five required checks cover funded terms, revision/decision quorum, completed allocation, exact same-transaction bank transfer and external Post, and the original Threads body. A nonzero allocation requires the exact payment event. Zero allocations require the settlement/publication events without fabricating a bank transfer. GitHub's current state is reported separately. Network failures are unavailable, not successful verification.

## Profiles, standings and attention

A wallet edits its own name and bio. Earnings and paid-work counts come from settlement records in this work realm; owner feedback attaches to paid milestones. Display names are self-declared and ratings do not certify quality or identity. Standings rank contributors found in the loaded milestones by their all-time recorded earnings in this realm; they are not a global ecosystem leaderboard.

The action inbox derives next steps from role, current state, vote history and deadlines in the loaded milestones. It is an in-app view with visible-page polling every minute, not push notifications or a background indexing service. Home lists and older-page reads are bounded to 20 items. A project has up to 20 milestones; each council has up to five members. State is persistent and no pruning is provided.

## Native delegated funding

Gno's native session credentials are supported only by **Fund**. A project stores its immutable cap in ugnot, enforced cumulatively for that project, session public key and expiry. A zero cap rejects session funding. Caps apply per session, not to the master account across all sessions. The native session's own allow-paths, spend limit and expiry still apply. Renewing or creating another session is a separate authorization.

All other mutations reject session credentials and require a direct master account call. The UI does not mint delegation credentials or collect private keys. CLI/MCP tools prepare unsigned plans only. The real local-node test creates a restricted session, backs 6,000 + 4,000 ugnot, rejects the next ugnot at a 10,000 cap, rejects a privileged edit, and recovers the funding through master-account cancellation/refund. Onyx session replay is not claimed; the native-session check was run on the pinned local Gno toolchain.

## Deployment and recovery

Work v1 is a new immutable realm. Original agreement and milestone deployments are unchanged; no old funds are migrated. Source equality and deployment metadata are in [work-deployment.json](evidence/work-deployment.json). Use [agent tools](AGENT.md) for public queries and unsigned call plans. For signing, inspect the destination, terms digest, method, arguments and attached coins in Adena or gnokey.

No platform fee, paid service, database or API key is required. Testnet gas and storage costs use faucet GNOT. Public RPC and GitHub availability/rate limits remain dependencies.
