# Bagley

**Exact-commit payments. Independently verifiable receipts.**

Bagley turns a funded GitHub contribution into a record that can travel with the contributor. It connects the agreed work, the exact revision accepted by a reviewer, the native GNOT payment and a public receipt in an independently deployed Gno Threads realm.

The core product is a **verifiable contribution settlement**. Escrow and review establish the agreement; atomic settlement completes it; a **Settlement Passport** lets someone inspect that outcome after leaving the original dashboard.

---

## Inspect a real settlement — no wallet required

**Milestone #2 · 0.01 testnet GNOT · Onyx block 1,616,475 · Threads receipt #3**

- [Verify the Settlement Passport](https://bagley-ebon.vercel.app/#/passport/2)
- [Open the contributor milestone](https://bagley-ebon.vercel.app/#/milestones/2)
- [Inspect the Onyx realm record](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1:2)
- [Read the independent Threads receipt](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0:thread/3)

## How the complete workflow works

1. **Scope and fund.** A sponsor imports a public GitHub issue, defines the deliverable, names the contributor and reviewer, and reserves the exact testnet amount.
2. **Submit a revision.** The contributor accepts the terms and submits a pull request. Bagley binds the submission to its exact commit and revision digest.
3. **Review that code.** The nominated reviewer requests changes or accepts the recorded revision. The browser refreshes the PR before requesting an approval signature.
4. **Settle together.** One Onyx transaction pays the contributor and publishes the external Threads receipt. A failed publication aborts the settlement effects.
5. **Take the evidence.** The settled milestone opens a downloadable Settlement Passport. Anyone can import it, recheck the public records and share the live verification link without connecting a wallet.

## The highlight: a receipt that can be checked again

The passport is more than a saved dashboard view. Its verifier checks:

- **Funded terms:** repository identity, participants, deliverable, amount and deadlines against the validated chain record.
- **Accepted code:** the approved submission revision and exact commit.
- **Completed settlement:** recipient, amount, block and receipt references against the live milestone.
- **One successful transaction:** the exact ugnot transfer, independent Threads Post and Bagley settlement event must appear together, with matching realm origins and identifiers.
- **The original external post:** the receipt must name the expected repository, pull request and commit. A matching reply cannot substitute for the original post.

GitHub's current PR state is a separate observation. Later changes cannot silently replace the historical accepted revision. A changed file fails validation; unavailable RPC or historical data is visibly unavailable, never treated as verified.

### Screenshots from the working release

![Settlement Passport: the real completed Onyx milestone, export controls and public-record verification](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/passport-chrome-overview.png)

_Captured in Chrome from the production build running on localhost against public Onyx records. Download and re-import were exercised in the browser._

![Atomic settlement checks: exact payment, external Threads publication and settlement evidence](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/passport-chrome-checks.png)

![An altered passport is rejected instead of receiving verified status](https://raw.githubusercontent.com/isharik/Bagley/main/docs/images/settlement-tamper-rejected.jpg)

## Architecture

```text
GitHub issue + exact PR revision
                |
      Bagley browser + Adena
                |
     Onyx milestone realm
     [terms / escrow / review]
                |
      ONE successful settlement
        |                   |
  Contributor payment   External Threads post
        |                   |
        +---------+---------+
                  |
       Portable Settlement Passport
                  |
   Wallet-free public-record verification
```

Gno realms hold funds and enforce authorization. React and TypeScript provide the interface, Adena signs transactions, public GitHub metadata identifies the submitted revision, and the independent Threads realm stores the publication. The passport adds read-only verification over these existing records; it does not require a new trusted backend or another signature.

## Supporting capabilities, embedded in the workflow

| Capability                                 | Why it matters                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| Exact-revision approval                    | Know which code the reviewer accepted                                         |
| Atomic payment and external publication    | Keep the payout and its public record together                                |
| Portable Settlement Passport               | Carry inspectable evidence of a paid contribution                             |
| Independent record checks                  | Recheck the result without a wallet or account                                |
| Explicit mismatches and unavailable states | Avoid mistaking a missing service for a successful check                      |
| Reciprocal agreements                      | Coordinate separately authorized funding, a Bagley role grant and publication |
| Agreements rehearsal                       | Explore consent and rollback in a clearly labeled local simulation            |

## Verification and boundaries

The frontend suite includes tampered imports, changed recipients and commits, wrong networks, missing events, failed transactions and attempts to combine events from separate transactions. A live integration check validates the existing Onyx settlement and external receipt. The repository also contains the deployed contract source, local-node rollback tests and earlier wallet transaction evidence.

Bagley is an independent **testnet** project. Passport checks rely on the configured public RPC rather than a consensus light client. The file fingerprint detects changes but is not a signature. Reviewers attest acceptance of work; Bagley does not claim to prove code quality or a GitHub identity's ownership of a wallet. Public-service rate limits and unavailable historical data are shown explicitly.

No API key, backend database, paid subscription or wallet is needed to inspect a passport. Signing milestone transactions requires Adena on Onyx and testnet GNOT. The existing recorded workflow remains valid; passport verification is an additional read-only step available directly from the live submission.

---

## More on GitHub

[Source, README and setup](https://github.com/isharik/Bagley) · [Passport specification](https://github.com/isharik/Bagley/blob/main/docs/SETTLEMENT-PASSPORT.md) · [Architecture](https://github.com/isharik/Bagley/blob/main/docs/ARCHITECTURE.md) · [Verification record](https://github.com/isharik/Bagley/blob/main/docs/VERIFICATION.md)
