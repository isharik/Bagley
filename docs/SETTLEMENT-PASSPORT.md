# Settlement Passport

## Complete work passports (v0.3)

The primary workspace now uses **bagley/work-passport/v1** at [work milestone #1](https://bagley-ebon.vercel.app/#/work/tasks/1) and [the work verifier](https://bagley-ebon.vercel.app/#/work/verify). It binds immutable project policy, co-funding shares, exact submitted revision, reviewer or arbiter quorum and completed allocation. Mutable ratings, running refunds and later project task lists are excluded so later activity cannot invalidate a settled passport. See [the complete schema and lifecycle](WORKSPACE.md#evidence-that-survives-subsequent-activity), [implementation](../src/work/proof.ts) and [browser-exported example](evidence/work-passport-1.json).

Both schemas use the same bounded, wallet-free public-record verification principles. Work passports must be imported in the work verifier. The following sections document the earlier single-contributor schema and routes, which remain supported independently.

Bagley's main workflow funds GitHub issues, records reviewer acceptance at an exact commit, and settles contributor payment with an external Gno Threads post. A **Settlement Passport** makes the completed record portable and checkable after leaving the dashboard.

## Try the real record

1. Open [milestone #2's passport](https://bagley-ebon.vercel.app/#/passport/2). No wallet is requested.
2. Inspect each verification result and the separate current GitHub observation.
3. Select **Download JSON**. The file contains the terms, project, submission, settlement references and fingerprint, not private keys or a stored verification verdict.
4. Open [the verifier](https://bagley-ebon.vercel.app/#/passport), select **Import passport**, and choose the file. Verification runs again against public services.
5. **Copy live link** shares the canonical record for that milestone. It does not upload or embed the imported file. To have someone check a particular bundle, share the JSON file itself.

The existing create, fund, submit, review and settle workflow is unchanged. Passports require no additional signatures or contract deployment. Rehearsal data and unsettled milestones cannot be exported as completed Onyx settlements.

## Architecture

```mermaid
flowchart TD
    A[Settled milestone or imported JSON] --> B[Bounded schema and digest checks]
    B --> C[Fixed Onyx RPC: network and milestone]
    C --> D[Compare funded terms and accepted revision]
    C --> E[Historical settlement block results]
    E --> F[Same successful transaction]
    F --> G[Exact ugnot transfer]
    F --> H[External Threads Post]
    F --> I[Bagley MilestoneSettled event]
    C --> J[Original Threads post body]
    B --> K[GitHub current PR metadata]
    D --> L[Separate verification results]
    F --> L
    J --> L
    K --> L
```

## Verification contract

| Check                         | Required evidence                                                                                                                                                                                                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local bundle integrity        | Supported schema, fixed chain and realm identities, strict keys, valid project and milestone, recomputed terms/submission digests, matching file fingerprint                                                                                                                                   |
| Funded terms                  | Imported terms digest and project match the validated live milestone and project                                                                                                                                                                                                               |
| Approved revision             | Live accepted review and evidence digest match the imported revision and commit                                                                                                                                                                                                                |
| Settlement record             | The entire imported milestone matches the validated live completed record                                                                                                                                                                                                                      |
| Atomic payout and publication | The recorded block contains the exact native `ugnot` payment to the contributor, an external `Post` with matching page, receipt ID and payment sender, and `MilestoneSettled` with the matching ID, terms digest, evidence digest and receipt ID, all in **one successful transaction result** |
| External receipt              | The referenced Threads record's original post body matches the repository, PR and exact commit; later replies cannot provide a substitute match                                                                                                                                                |
| GitHub now                    | Fresh public PR metadata; informational and separate from the historical settlement verdict                                                                                                                                                                                                    |

Events are checked for their exact originating realm paths. Duplicate event attribute keys are rejected. External evidence is not queried using imported block or receipt references until the imported passport matches the live settlement.

Results are **Verified**, **Mismatch**, **Unavailable**, or **Observed now**. A missing historical block, pruned node, network mismatch, invalid response or failed query cannot become a verified result. The overall screen stays incomplete if any required chain check is unavailable. GitHub failure does not invalidate otherwise matching historical settlement evidence.

## File format

The schema identifier is `bagley/settlement-passport/v1`. The top-level keys are exactly `schema`, `chainId`, `realm`, `threadsRealm`, `project`, `milestone`, and `fingerprint`. Project and milestone fields follow the deployed v1 JSON interfaces. The verifier rejects additional keys rather than silently accepting new instructions or destinations.

The fingerprint is lowercase SHA-256 over UTF-8 canonical JSON of all fields **except** `fingerprint`: recursively sorted object keys, original array order, no whitespace, and JSON string escaping. This is a Bagley-specific deterministic encoding, not a claim to implement the entire RFC 8785 standard. File whitespace and object key order do not change the fingerprint. The maximum imported file size is **65,536 bytes**, checked before reading a selected file and again before JSON parsing.

No raw HTML, executable expressions, URLs, RPC endpoints or realm paths from an imported file are executed. The client derives calls and outbound links from fixed deployment constants and validated identifiers. React renders imported text as text. Import and export remain local; the verifier sends the milestone and PR identifiers to the fixed public services to retrieve their public records. The JSON file itself is never uploaded. File hashes are not stored as verification certificates, and a previously successful result is not reused as a fresh check.

## Trust boundaries

- **RPC trust remains.** These are independent record comparisons through the configured public Onyx RPC, not a Tendermint light client or validator-signature proof. A malicious RPC could fabricate responses. Inspect the source or compare the underlying records through another trusted node.
- **A digest is not authenticity.** An attacker can recompute a file fingerprint. The live record comparison and transaction checks detect a bundle that disagrees with the public deployment.
- **Reviewer trust remains.** Acceptance attests that a named reviewer accepted a revision. It does not prove code quality, legal ownership, or that a GitHub identity controls the payout wallet.
- **Historical and current evidence differ.** Later GitHub changes do not rewrite an approved commit. GitHub may rate-limit unauthenticated reads.
- **Availability is explicit.** A node may prune historical results, and external rendering may change. Failure produces unavailable or mismatch rather than a success badge.
- **Testnet only.** The displayed GNOT is testnet value; no adoption, audit certification, or mainnet-readiness claim is implied.

## Reproduce verification

```sh
npm ci
npm run check
```

For an opt-in public-service check of milestone #2:

```sh
# macOS / Linux
BAGLEY_LIVE=1 npm test -- src/milestones/passport.live.test.ts
```

```powershell
# PowerShell
$env:BAGLEY_LIVE = '1'
npm test -- src/milestones/passport.live.test.ts
Remove-Item Env:BAGLEY_LIVE
```

Regular tests use captured public Onyx milestone, block and Threads data in `src/milestones/__fixtures__/settlement-2.json`. They cover file tampering, changed wallets and commits, malformed and oversized imports, wrong deployments, missing events, wrong event origins, duplicate attributes, failed transactions, split-transaction event forgery, reply substitution, unavailable historical data, current GitHub changes and network mismatch. The opt-in test reads live services; no keys or funds are required.
