# Product research and decision

Research informed the concept before implementation. This document records the chosen scope and its limits, with public references checked on 4 December 2026. It is not proof that no similar work exists anywhere.

## Opportunity

An open-source collaboration can need three independent decisions: a sponsor commits funding, a project owner grants access, and a community curator publishes a collaboration record. Performing them separately creates a sequencing problem. Each party can wait for someone else to act first.

Bagley makes those precise on-chain changes conditional on the same versioned agreement. The owner and curator authorize their own realms directly; the coordinator cannot invent that authority. Native Gno cross-realm execution supplies the transaction boundary. Bagley supplies the consent model, manifest, application adapters, lifecycle, refunds, and human review interface.

## Existing work and differentiation

| Existing approach                                                                                                                       | Established capability                                             | Bagley's chosen difference                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Gno realms and crossing calls](https://docs.gno.land/resources/realms/)                                                                | Stateful packages and calls between realms                         | Uses these native primitives to coordinate independently authorized application effects. Atomicity itself is not new.                                                                 |
| [Official Gno examples](https://github.com/gnolang/gno/tree/v1.8.1/examples) and [Awesome Gno](https://github.com/gnoverse/awesome-gno) | Tokens, DAOs, registries, social applications, and ecosystem tools | A focused agreement joining funding, permission, and publication rather than another standalone token or dashboard. These are discovery indexes, not an exhaustive novelty guarantee. |
| [Safe signature thresholds](https://help.safe.global/articles/1038062742-what-safe-setup-should-i-use)                                  | Several signers approve a shared account transaction               | Separate applications retain their local authority; a coordinator approval alone is insufficient. Multisignature approval is not claimed as new.                                      |
| [CoW Protocol intents](https://docs.cow.fi/cow-protocol/concepts/introduction/intents)                                                  | Users specify trading outcomes and delegate execution              | Bagley targets reciprocal money and application-authority changes, with fixed reviewed integrations and no solver market. Conditional intent execution is not claimed as new.         |
| Ordinary escrow                                                                                                                         | A payment waits on a release condition                             | Funding is only one effect. A role grant and publication must also remain authorized at execution. Escrow itself is not claimed as new.                                               |

## Why this scope

The hackathon explicitly accepts a useful realm, tool, or complete demo and weights technical quality most heavily. Three working integrations give judges a concrete outcome to inspect. Fixed dispatch keeps the attack surface understandable; arbitrary user code and callbacks would add risk without proving the central use case.

The reusable terms package and documented realm interfaces offer an adoption path. The agreement permission effect updates Bagley's own Gno project-role registry. The newer milestone workflow uses GitHub public metadata to anchor the work and Gno Threads to keep an external, inspectable settlement record. The [milestone evidence](MILESTONES.md) records the live tests and the role of each integration.

## Related Gnome Tavern submissions

Reviewed the public summaries of all 209 entries listed on 5 December 2026 and the detailed TaskVault, Manyhands and TallyPact submissions. These are comparisons of public descriptions, not independent audits of competing implementations or a guarantee of global novelty. Private builds and later submissions remain outside the review.

| Submission                                      | Shared use case                                                                         | Bagley's chosen distinction                                                                                                                                                                               |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [TaskVault](https://dorahacks.io/build/52417)   | Funded open-source milestones, PR review, revisions, payouts and contributor reputation | A portable Settlement Passport rechecks exact-revision acceptance, the native transfer and independent external publication; payout, Post and settlement events must appear in one successful transaction |
| [Manyhands](https://dorahacks.io/build/53159)   | Funders, grantees and assigned reviewers coordinating milestone escrow                  | GitHub issue/PR evidence at a specific commit, with a downloadable settlement record and wallet-free verification                                                                                         |
| [TallyPact](https://dorahacks.io/build/53218)   | Milestone escrow, deliverable hashes and atomic payouts                                 | A complete contribution-to-receipt trail plus transaction-level checks of an independently deployed Threads publication                                                                                   |
| [PulseBounty](https://dorahacks.io/build/53200) | Bounty escrow, community co-funding and builder reputation, according to its listing    | Portable, recheckable evidence of a particular paid contribution rather than a reputation score alone                                                                                                     |

The v0.3 upgrade now implements co-funding, signed contributor selection, project milestones, configurable review and arbitration quorums, split allocations/refunds, contributor profiles/ratings, scoped standings, an action inbox, unsigned CLI/MCP access and capped native session funding. These capabilities are tested in Bagley; they do not establish identical behavior or superiority over another implementation. Its product emphasis remains **verifiable contribution settlements**: the connection between what was funded, what the reviewer accepted, who was paid and what was published. These checks are embedded in the settled milestone's receipt workflow, with a separate read-only page so recipients can inspect a shared passport. [Specification and limitations](SETTLEMENT-PASSPORT.md).

## Inferences and validation still needed

The sequencing problem is a product hypothesis inferred from reciprocal workflows. No customer interviews, organic adoption, external integrator, or retention outcome is claimed. A pilot should establish whether people prefer this explicit consent flow to a shared multisig or ordinary escrow. The differentiator is the combined application-authority model and its experience, not a claim of inventing atomic commitments.

Native behavior and security decisions were checked against the [Gno security guide](https://docs.gno.land/resources/gno-security-guide/), the pinned [v1.8.1 source](https://github.com/gnolang/gno/tree/v1.8.1), and the deployed Onyx environment. Actual source equality and signed execution evidence are kept in `docs/evidence`.
