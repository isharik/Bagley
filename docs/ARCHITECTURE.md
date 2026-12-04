# Architecture

Bagley separates agreement consent from application authority. The sponsor, project owner, and curator are distinct accounts; the contributor receiving funds and access may be one of them.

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

## Application integrations

The role and publication realms are functioning reference applications, not adapters to third-party projects. An external application must expose a comparable authorization boundary and needs a reviewed coordinator generation. There is no claim of existing adoption by Memba, Zenao, or any other external project.

## Frontend

The homepage is independent of the workspace bundle. Workspace code loads on demand. Components handle presentation; `useWorkspace` owns application reads and user actions; `client.ts` owns the RPC/wallet boundary; `domain.ts` owns amount and manifest rules. Rehearsal uses a separately named localStorage key and explicitly reports local effects. It never silently substitutes sample data for a failed live RPC read.

Reads are aborted when leaving live mode, and stale response generations cannot overwrite newer snapshots. A ref guards concurrent transaction submissions. The wallet account and network are checked again at signing time. Forms display failures inside their accessible modal instead of behind it.
