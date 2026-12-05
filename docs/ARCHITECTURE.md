# Architecture

## Complete work upgrade · 5 December 2026

The primary workspace is now `#/work`, backed by a new immutable work v1 realm and pure workrules v1 package. [Workflow specification](WORKSPACE.md). The previous deployments below remain compatible.

```mermaid
flowchart TD
  P[Fixed project policy] --> M[Independent milestone terms]
  M --> F[Shared backers + signed applicants]
  F --> A[Owner assignment after full funding]
  A --> S[Exact commit + revision digest]
  S --> Q[Reviewer quorum]
  S --> D[Dispute: separate arbiter quorum]
  Q --> X[Atomic payout + external Threads post]
  D --> X
  X --> R[Backer remainder claims]
  X --> V[Immutable portable evidence]
```

The realm owns authorization, integer money, deadline transitions, bounded councils/applicants/backers, per-session funding budgets and profile counters. The browser recomputes domain-separated project, terms and evidence digests. Pure allocation rules prevent rounding loss: each backer's allocated share is floored separately and the rest belongs to that backer. Deposited = paid + refunded + outstanding liability.

WorkPage handles routing, public reads and transaction coordination; WorkForms isolates form presentation; model validates chain records; proof validates immutable passport imports and transaction evidence; WorkReceipt presents separate trust checks; Contributors derives scoped standings from on-chain profiles. The public CLI/MCP module produces unsigned fixed-destination plans only. Browser signing reuses the existing Adena boundary and rechecks account/network at signing time.

## Portable contribution evidence

The frontend adds a read-only Settlement Passport flow at `#/passport` and `#/passport/:id`. It uses the existing milestones v1 and external Threads deployments; contract permissions and signing flows are unchanged. A completed milestone exports its project and milestone JSON with a deterministic SHA-256 fingerprint. Imported data is bounded and validated locally, then compared with live chain records. Historical block events must place the exact payout, external Post and settlement in the same successful transaction result.

`src/milestones/passport.ts` contains validation and verification. `PassportPage.tsx` presents separate check results and export/import controls. Routes are lazy-loaded, so the verification code is not part of the homepage's initial bundle. The public RPC remains a trust dependency. [Full specification](SETTLEMENT-PASSPORT.md).

Bagley has two independent workflows on Onyx. Contributor milestones combine GitHub evidence, reviewer approval, native escrow, and Gno Threads publication. Reciprocal agreements coordinate funding, project roles, and collaboration records across Bagley's own realms.

## Contributor milestones

```mermaid
flowchart LR
  G["GitHub public issue and PR"] --> W["Browser imports evidence"]
  W --> A["Adena signs wallet requests"]
  A --> M["Milestones realm"]
  M -->|Settle| F["Pay exact reserved amount"]
  M -->|Settle| T["Publish to external Gno Threads realm"]
```

Each project space stores the repository's stable GitHub ID, display name, and nominated reviewer. The terms digest binds the project, participants, deliverable, amount, and deadlines. The evidence digest binds the terms digest, PR number, exact commit, and submission revision. The browser recomputes both digests on reads and checks the current GitHub head before offering reviewer approval.

The sponsor and contributor control the funding and acceptance steps, and the reviewer controls acceptance of the revision. The realm holds the deposit, checks current terms and evidence when settlement is called, then transfers funds and calls the pinned Threads realm. Gno rolls back the payout and publication together if either effect aborts. The returned receipt ID and block height are stored on the milestone. For the full state transitions, see the [milestone guide](MILESTONES.md).

## Reciprocal agreements

Agreement consent and application authority are separate. The sponsor, project owner, and curator are distinct accounts. The contributor receiving funds and access may be one of them.

```mermaid
flowchart TD
  W[Wallet: three independent signers] --> C[Coordinator: agreement and manifest]
  W --> E[Escrow: exact deposit]
  W --> R[Roles: local consent]
  W --> P[Publications: local consent]
  C -->|one transaction| E
  C --> R
  C --> P
  C --> X[Postconditions and execution receipt]
```

## Canonical agreement

The SHA-256 digest includes a protocol domain, chain ID, exact coordinator path, agreement ID and revision, title, description, sponsor, contributor, owner, curator, project ID, role, amount in integer micro-GNOT, deadline in epoch milliseconds, project version, and curator epoch. Every field is encoded as UTF-8 byte length, colon, then bytes. This avoids ambiguity between field boundaries. JavaScript and Gno hashes are tested against a real Gno-generated manifest.

## Lifecycle

Creation snapshots the project version and curator epoch. Revision is allowed only while live and unfunded and resets all whole-agreement approvals. A sponsor reserves an exact native-coin amount. Each participant approves the digest; the owner and curator independently authorize matching effects in their application realms. A ready query checks the current whole-agreement consents, matching deposit, both local authorizations, unchanged project version/curator epoch, and expiry.

`Execute` repeats those checks, marks the agreement consumed, releases funding, grants the role, publishes the record, and validates the role/publication postconditions. Each application again checks its own consent rather than trusting a supplied actor parameter. No arbitrary callbacks are executed. A cross-realm abort fails the transaction.

## Storage and bounded work

Native amounts use bounded `int64` micro-units. An agreement always has three distinct approvers and exactly three effects. String sizes, roles, project IDs, and lifetime are bounded. List reads have a maximum page size of 20 and do not scan the entire registry. State grows with created agreements and projects; this release provides no general pruning mechanism. Testnet storage deposits are therefore part of operation.

## Agreement application integrations

The agreement role and publication effects target Bagley's own reference realms. The milestone workflow calls the independently deployed Gno Threads realm through a fixed import. A new agreement integration would require an explicit authorization boundary and a reviewed coordinator generation.

## Frontend

The homepage is independent of the workspace bundle. Workspace code loads on demand. Components handle presentation; `useWorkspace` owns application reads and user actions; `client.ts` owns the RPC/wallet boundary; `domain.ts` owns amount and manifest rules. Rehearsal uses a separately named localStorage key and explicitly reports local effects. It never silently substitutes sample data for a failed live RPC read.

Reads are aborted when leaving live mode, and stale response generations cannot overwrite newer snapshots. A ref guards concurrent transaction submissions. The wallet account and network are checked again at signing time. Forms display failures inside their accessible modal instead of behind it.
