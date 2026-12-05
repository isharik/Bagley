# Bagley

![Bagley — Commit together](https://cdn.dorahacks.io/static/files/1a240cedabc88881b5e0bb343a7b15a3.png)

**Back the work. Review the exact revision. Carry the proof.**

Bagley is a contribution workspace on Gno Onyx. It brings shared funding, signed contributor selection, council review and dispute resolution into one path from a public GitHub issue to an inspectable paid outcome.

Its highlight is the **Settlement Passport**: a portable record connecting the fixed project policy, backing shares, exact code revision, decision quorum, payment and original external Gno Threads receipt. The evidence can be downloaded, shared and checked again without a wallet or account.

---

## Inspect the working product

- [Open the contribution workspace](https://bagley-ebon.vercel.app/#/work)
- [Fresh Adena browser verification and settled passport #7](https://bagley-ebon.vercel.app/#/work/tasks/7)
- [Completed two-reviewer settlement and passport](https://bagley-ebon.vercel.app/#/work/tasks/1)
- [Completed arbitration allocation and exact refunds](https://bagley-ebon.vercel.app/#/work/tasks/2)
- [Open shared funding](https://bagley-ebon.vercel.app/#/work/tasks/4) · [Pending review](https://bagley-ebon.vercel.app/#/work/tasks/5) · [Pending arbitration](https://bagley-ebon.vercel.app/#/work/tasks/6)
- [Onyx work realm](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1) · [Reusable allocation and validation package](https://onyx.testnets.gno.land/p/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/workrules/v1)

These are real signed **testnet verification records** with maintainer-controlled roles. Public GitHub metadata exercises the integration; the examples do not claim independent adoption or a commissioned contribution to that repository.

![Bagley in Chrome: live project policy, shared funding and milestone states](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-overview-chrome.jpg)

## How it works

1. **Agree on the policy.** Register a repository space with fixed reviewer and separate arbiter councils, their quorums and an optional delegated-funding budget.
2. **Scope and back the work.** Fetch a live GitHub issue, define acceptance criteria and deadlines, and pool native GNOT funding from multiple backers. Contributors sign applications accepting those fixed terms.
3. **Select and submit.** After full funding, the owner selects an applicant. The contributor submits a PR; Bagley binds its exact commit to a submission revision. A new revision clears earlier review votes.
4. **Decide together.** Named reviewers accept or request changes. A dispute freezes ordinary review until the separate arbitration quorum agrees on the same contributor allocation. Each backer retains their unallocated share.
5. **Settle with evidence.** One Onyx transaction pays the contributor and publishes the original receipt in the independently deployed Threads realm. A failed publication aborts the application effects. Backers claim any remainder separately.
6. **Carry the outcome.** Export a Settlement Passport. Anyone can import it, compare public records and inspect the exact transaction. Later ratings, refund claims and new project milestones leave the historical evidence intact.

![Exact-commit review: one of two approvals, signed selection and the fixed policy](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-review-chrome.jpg)

## The difference is in the complete evidence trail

Funding does not end at a release button. A Bagley settlement remains inspectable after leaving the dashboard. Five checks connect **funded terms → revision and quorum → completed allocation → atomic payout/publication → original external receipt**. A forged file fails validation; missing services are marked unavailable. Current GitHub status is reported separately from the historical decision.

![The new Settlement Passport checks the actual Onyx outcome](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-passport-chrome.jpg)

### Supporting capabilities that belong to the same workflow

- **Shared backing and milestone planning:** up to 20 milestones per project, 16 backers and 16 signed applicants per milestone.
- **Configurable councils:** up to five reviewers and five separate arbiters, with explicit quorum thresholds and matching allocation votes.
- **Exact dispute recovery:** contributor shares from 0–100%, integer rounding retained by backers, single-use refunds, cancellation and deadline recovery.
- **Contribution-backed profiles:** wallet-owned metadata, on-chain earnings and paid-work counts, owner feedback, scoped contributor standings and linked recent work.
- **An action inbox:** role-aware next steps from loaded work, refreshed every minute while visible.
- **Agent access without custody:** a free CLI and MCP server read public records and prepare unsigned plans. They never open keys, sign or broadcast.
- **Native session limits:** delegated credentials can only fund within a fixed project/session budget. Contributor selection, review, arbitration, settlement and other privileged actions require the master account.
- **Reciprocal Agreements:** the original funding, Bagley role grant and publication flow remains available alongside its explicitly local rehearsal.

![Arbitration: two matching 33.33% decisions and a verified settlement](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-arbitration-chrome.jpg)

![Wallet-owned contributor profile: earnings, owner feedback and linked work history](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/work-profile-chrome.jpg)

## Architecture

```text
Public GitHub issue + exact PR revision
                 |
       Browser workspace / Adena
       CLI + MCP: unsigned plans
                 |
       Onyx work realm + rules
  policy / backing / selection / councils
                 |
       ONE settlement transaction
          |                  |
  Contributor payment   External Threads post
          |                  |
          +--------+---------+
                   |
       Portable Settlement Passport
                   |
      Wallet-free public-record checks

  Backers separately claim unallocated funds
```

Gno enforces caller roles, fixed terms, escrow conservation, vote quorums, session budgets and deadline transitions. React and TypeScript provide the interface; public GitHub metadata anchors the code revision; the independent Threads deployment supplies the external publication. There is no paid backend, database or API key.

## Verification and honest boundaries

The upgrade passed **44 signed Onyx checks**, **65 isolated local-node work checks**, **70 application tests**, **six agent tests** and **16 Gno unit tests**. Signed scenarios cover co-funding, selection, revision changes, quorum enforcement, arbitration splits, exact refunds, replay protection and cancellation. Local checks additionally exercise a real native session cap, privileged-action rejection, deadline recovery and failed-settlement rollback. Eight source files across current and earlier modules match Onyx byte for byte.

Chrome opened the production build on localhost, verified the new completed settlements, and successfully downloaded and re-imported a work passport. A follow-up live Vercel run signed project creation, milestone creation, backing, assignment, change request, final approval and settlement through Adena; dedicated test accounts supplied the other roles. Its milestone #7 paid 10,000 ugnot and created Threads receipt #6 at Onyx block 1,639,780. Its exported passport passed all five checks after re-import. Screenshots above are captures of that working interface against public Onyx state.

Bagley is an independent testnet project, not an independently audited production escrow. Named councils are trusted decision-makers; ratings are owner opinions and profiles do not attest GitHub identity. Verification trusts the pinned public RPC rather than a consensus light client. GitHub checks are client-side observations, not an on-chain oracle. A file fingerprint detects changes but is not a signature. Native session enforcement was verified on the pinned local Gno toolchain. Testnet gas/storage use faucet GNOT; inspecting public records needs no wallet.

---

## More on GitHub

[Source and README](https://github.com/isharik/Bagley) · [Complete workflow](https://github.com/isharik/Bagley/blob/main/docs/WORKSPACE.md) · [Agent interface](https://github.com/isharik/Bagley/blob/main/docs/AGENT.md) · [Architecture](https://github.com/isharik/Bagley/blob/main/docs/ARCHITECTURE.md) · [Verification evidence](https://github.com/isharik/Bagley/blob/main/docs/VERIFICATION.md)
