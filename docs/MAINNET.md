# Mainnet deployment preparation

**Status on 12 December 2026: prepared and tested locally; not deployed on mainnet.** The original deployer currently has no mainnet GNOT. The public default remains Onyx. Selecting mainnet does not imply an active deployment, and wallet actions remain disabled until the work realm is confirmed live.

## GPAS and screening

The public Onyx GPAS service reported **passed for all eight Bagley modules**, including the coordinator, original milestone realm and complete work realm. These are package-check results, not the organizers' private judging scores. No funding or shortlist outcome is inferred. See [the dated preflight](evidence/mainnet-preflight.json).

The work realm was confirmed live on Onyx earlier during the December 12 investigation. Later, its public RPC began timing out and the GPAS page marked its checker degraded/stale. The final report explicitly marks current Onyx liveness and source checks unavailable; the [earlier byte-for-byte source verification](evidence/source-verification.json) remains historical evidence. An unavailable node is not a failed package verdict.

## Deployment identity and target

**For organizers: original testnet deployer and mainnet deployment-funding destination**

```text
g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz
```

The announced deployment-funding procedure sends GNOT on **Gno mainnet (`gnoland-1`)** to the address that deployed the testnet build. This is that address for Bagley; its namespace is visible in the [deployed Onyx work realm](https://onyx.testnets.gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1). Publishing the address does not establish a grant decision or receipt and does not replace a separately supplied prize-payout address.

| Setting                        | Value                                                                |
| ------------------------------ | -------------------------------------------------------------------- |
| Chain                          | `gnoland-1`                                                          |
| RPC                            | `https://rpc.gno.land:443`                                           |
| Web                            | `https://gno.land`                                                   |
| Original testnet deployer      | `g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz`                           |
| Work realm                     | `gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1` |
| Mainnet external receipt realm | `gno.land/r/moul/x/social/threads/v0`                                |

Use the same deployer key that submitted the Onyx packages. This is different from the Adena account used for the browser owner-flow verification. Its encrypted local key entry was checked without exporting private material. Never commit a keybase or share a seed phrase.

## What changed for mainnet

The Onyx contracts remain unchanged. `mainnet:prepare` creates a separate, ignored `.bagley/mainnet/contracts` tree, replacing only the Threads import and website links with their mainnet equivalents. The mainnet Threads realm is a real independently deployed upstream dependency; Bagley does not publish a substitute under its own namespace.

All **19 transitive mainnet dependencies / 55 source files** were read from live mainnet packages and hash-pinned. The local rehearsal uses those exact Gno sources, with chain-stamped deployment metadata removed from module manifests. [Dependency lock](evidence/mainnet-threads-source-hashes.json) · [Source plan](evidence/mainnet-source-plan.json).

The frontend and unsigned agent plans accept two fixed profiles only. Selecting a chain reloads the workspace, clears wallet/form state and resets record navigation. Project/task hashes, passport network checks, receipt URLs and copied links follow that chain. Imported passports for another chain are rejected rather than silently reinterpreted. The mainnet deployment configuration remains `deployed: false`.

## Reproduce preparation

Use Node 24.16+ and the pinned Gno v1.8.1 tools. Set `GNOROOT` to a dedicated toolchain checkout; set `GNOKEY_BIN` and `GNODEV_BIN` when the tools are not on PATH.

```sh
npm ci
npm run mainnet:prepare
node scripts/prepare-mainnet-deps.mjs --stage
npm run check
npm run build
```

`prepare-mainnet-deps` requires public mainnet reads, checks every package is live, verifies the dependency lock and stages the sources for local compilation. On-chain filetests are restored under the canonical `filetests/` directory, preserving source hashes and avoiding duplicate filenames in a fresh toolchain. It never deploys dependencies. Normal Onyx local tests use the hash-checked snapshot in `testdata/threads-onyx.json`, so a testnet RPC outage does not prevent CI compilation. `node scripts/stage-threads.mjs --live` performs a fresh upstream read instead. Snapshots retain original package paths and attribution and are test inputs, not newly authored Bagley deployments.

For the isolated mainnet-source work rehearsal, set these environment values before running `npm run test:chain`:

```text
BAGLEY_MAINNET_REHEARSAL=1
BAGLEY_CONTRACTS_ROOT=.bagley/mainnet/contracts
BAGLEY_WORK_ONLY=1
```

The test still runs on a **local `dev` chain**, creates disposable local identities and sends no mainnet transactions. It writes `.bagley/mainnet/rehearsal.json`, bound to the prepared manifest's hash. The recorded run passed **66 signed checks**, including the real mainnet Threads source, exact allocation/refunds, native session restrictions, expiry recovery and a failed-settlement rollback. Final escrow liability was zero. The frontend tests also recognize the resulting payout/Post events and original receipt. [Local evidence](evidence/mainnet-local-rehearsal.json).

## Funding and preflight

```sh
npm run mainnet:check
```

If the Onyx RPC remains unavailable, `node scripts/mainnet.mjs check --skip-onyx-rpc` explicitly records that limitation while checking mainnet, the prepared bundle, local rehearsal and GPAS pages. It does not invent a successful source/liveness check.

The recorded reserve ceiling for all eight packages is **25.8994 GNOT**. This is the sum of explicit per-package storage caps and gas envelopes, **not an estimate of actual spending or a request to buy tokens**. Every realm's initial storage deposit on the local mainnet-source replica was below its configured ceiling; [measurements](evidence/mainnet-local-storage.json). This is not a mainnet transaction fee simulation. Actual costs must be reviewed using simulation after the funded account exists. The checker reads the current gas price, storage price and inert-submission charge. Workflow calls and counterparties need their own gas/storage allowance after deployment.

Mainnet currently parks submissions under the `inert` policy. A successful submission transaction alone does not make a package callable. Check `vm/qpkgmeta_json` for `live` and inspect GPAS; do not pay to resubmit an already parked package.

## Deploy after funding, one package at a time

1. Rebuild the bundle and reproduce the checks if any source changed. Confirm the deployer key's public address and current balance.
2. Run `npm run mainnet:next`. It checks the source hashes, dependencies, funding and activation state, then **prints** the next `gnokey` argument array with `-simulate only`. It does not open keys, sign or run the command.
3. Review and run that simulation with the original deployer key. The gas/deposit ceilings are explicit; do not disable simulation to work around a failure.
4. Once the simulation and cost are acceptable, `npm run mainnet:next -- --publish` prints the corresponding publishing command with `-simulate test`. It still does not execute it. Review the real transaction before signing.
5. Verify transaction success, wait for GPAS activation, and rerun the preflight before generating the next package command. Deployment order is terms → escrow → roles → publications → coordinator → milestones → workrules → work. Existing live packages must match the prepared source; an existing parked package is never blindly resubmitted.
6. Preserve each successful transaction hash and height. Stop on a rejected, unavailable or mismatched state.

`npm run mainnet:activate` only marks the mainnet agreement configuration deployed after every module is live, sources match and the preflight has no blockers. It makes no on-chain transaction. Keep Onyx as the public default until a fresh mainnet funding → selection → submission → review → settlement → passport import/export run and the original Agreements flow have also been verified with funded roles.

The mainnet preview route is `/?network=mainnet#/work`; existing proof links remain explicitly on Onyx. A later default change can use the validated `VITE_BAGLEY_NETWORK=mainnet` build setting, after verification. Never copy Onyx record IDs or receipts into mainnet as real usage.

## Final submission step

After successful activation and workflow verification, add the **actual live** gnoweb URL and realm path to the top of DoraHacks Details:

```text
Mainnet deployment link: <verified live gnoweb URL>
Mainnet realm or package path: gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1
```

Do not publish a planned URL as a deployed build. The entrant's organizer update sets the deadline to **18 December 2026, 01:00 UTC / 06:30 IST**. Its second-batch screening cutoff is **16 December, 01:00 UTC / 06:30 IST**, with the final batch scheduled by **16 December, 13:00 UTC / 18:30 IST**. These dates come from the supplied organizer message; confirm any later organizer changes.

No additional coding or wallet setup is required from the entrant at this preparation stage. Funding, actual mainnet deployment/approval and a real mainnet workflow verification remain outstanding. The contract tests and public GPAS verdicts cannot establish the organizers' private screening decision.
