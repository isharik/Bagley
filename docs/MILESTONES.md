# Contributor milestones

## After settlement: portable evidence

Select **Inspect Settlement Passport** on a settled milestone to check its accepted commit, payment and external receipt without signing. Download the JSON bundle or share the live verification link. Import a received bundle through `#/passport` to recheck it against public Onyx records. Checks include all three settlement events in the same successful transaction, and report unavailable historical data explicitly. [Usage, file format and trust boundaries](SETTLEMENT-PASSPORT.md).

Bagley links a public GitHub issue to a funded contribution. A contributor accepts the funded terms and attaches a pull request at its exact head commit. The nominated reviewer requests changes or accepts the signed revision. Settlement sends the reserved GNOT and publishes a receipt to the independently deployed [Gno Threads realm](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0) within one transaction.

## Use the workspace

1. Open the [public workspace](https://bagley-ebon.vercel.app/#/milestones) and connect Adena on Onyx (`onyx-1`) to sign. The **Agreements** tab opens the reciprocal agreement workspace. Visitors can read milestone details without a wallet.
2. Open **New milestone** and pick a recently updated open issue from the list. To look in another public repository, enter its GitHub URL or `owner/repo` and click **Browse open issues**. You can also paste a direct issue URL. Importing reads GitHub metadata. Creating and funding the milestone are separate Onyx wallet actions.
3. Choose a project space for the issue's repository. The reviewer registers a space using their wallet. Each space names its own reviewer and links the stable GitHub repository ID. Check the reviewer address with the people you are working with.
4. The sponsor creates the milestone with a contributor address, deliverable, exact amount and four ordered deadlines, then reserves the deposit. The reviewer can also act as the sponsor. The contributor uses a separate account.
5. The contributor accepts the funded terms, then submits their public PR before the submission deadline. The workspace binds the exact PR and commit to a versioned evidence hash.
6. The reviewer opens the commit. They can request changes with a note or approve that revision. Bagley refreshes GitHub before offering a browser acceptance signature and requires a new submission if the head changed.
7. Any connected wallet can settle accepted work before the settlement deadline. Bagley pays the pinned recipient and writes a Threads receipt. Open the milestone permalink or follow the external receipt link.

Before acceptance the sponsor can cancel. After acceptance, cancellation requires consent from both sponsor and contributor. Each party can withdraw their own cancellation request while it is pending. The sponsor can recover an unspent deposit after mutual cancellation, missed acceptance, a missed first submission, unapproved work at the review deadline, or the settlement deadline. Approved work has until the settlement deadline to execute.

## What the proof establishes

- [Live Onyx proof](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/proof/v1) and [broadcast evidence](evidence/threads-onyx-proof.json). The external Threads realm rejected an empty receipt after Bagley attempted to transfer funds. The rejected transaction left the recipient balance, escrow state and receipt count unchanged. The successful retry transferred 100,000 ugnot and wrote one receipt.
- [Milestone realm on Onyx](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1). The activated source was matched byte for byte against the review checkout. [Source submission](evidence/milestone-onyx-submission.json).
- [Complete signed Onyx workflow](evidence/milestone-onyx-1-demo.json). Three testnet accounts funded, accepted, submitted, returned, resubmitted, and approved a contribution using public GitHub records as sample evidence. Settlement at block 1616133 increased the recipient’s balance by 100,000 ugnot and published one external Threads receipt.
- [Adena replay](evidence/milestone-adena-2.json). Chrome and Adena signed creation, funding, and settlement. Separate CLI test accounts signed contributor and reviewer actions. Settlement paid 10,000 ugnot at block 1616475 and produced [Threads receipt #3](https://onyx.testnets.gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0:thread/3).
- The complete contribution flow runs on a real local Gno node with the upstream Threads sources. The [local run](evidence/milestone-dev-demo.json) proves stale evidence rejection, payment and replay protection. The isolated test also checks unauthorized funding and review, incorrect payment, and mutual cancellation and refund.

## Trust boundaries

GitHub supplies public evidence. It does not authorize payouts. An explicitly nominated Gno reviewer signs acceptance, and the contract binds that signature to the exact submitted revision. The project record establishes that reviewer for this space and conveys no GitHub role. Direct CLI callers can attest independently of browser GitHub checks. No GitHub token, write scope, paid API, backend signer, or oracle is required.

Anyone can post to a page in the external Threads application. Bagley displays the receipt ID emitted and stored by the settlement contract. Treat that ID and its chain transaction as authoritative. Browsing other messages on the same page cannot prove a payout.

Only the named sponsor can fund or withdraw. The funding entry point checks the exact `ugnot` envelope from the direct signer; rejected settlement reverts custody state and payment with the publication call. Network fees can still apply. The original v3 agreement realm and its escrow remain separate. No funds are migrated.

## Wallet troubleshooting

- Select Onyx (`onyx-1`) in Adena before connecting or signing.
- Fund a fresh testnet account before its first transaction. An address absent on Onyx may show `/std.InvalidPubKeyError` during Adena simulation. The [Gno faucet](https://faucet.gno.land/) provides testnet funds for deposits, fees, and storage.
- After a reload, click **Connect wallet** again to read the currently selected account. Bagley accepts Adena's already-connected response and still checks the chain and address.

## Reproduce

Install the pinned Gno v1.8.1 tools. Point `GNOROOT` to a dedicated checkout. Install the pinned public Threads sources and dependencies before running the local test:

```sh
npm ci
node scripts/stage-threads.mjs
npm run check
npm run test:chain
npm run build
npm run preview -- --port 4175
```

The staging script verifies each upstream file against its locked SHA-256 before writing to the dedicated toolchain. The isolated node uses fresh encrypted test accounts. For an interactive local review, run a Gno dev node on `127.0.0.1:26662` and open `http://127.0.0.1:4175/?chain=dev#/milestones`. Public previews use the fixed Onyx RPC.
