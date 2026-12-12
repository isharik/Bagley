# Third-party test inputs

`threads-onyx.json` contains a reproducible local-test snapshot of the public Threads packages used by the Onyx integration. Original package paths, module declarations, comments and attribution are preserved. Upstream materials retain their original terms; this snapshot does not change their authorship or licensing.

Every Gno source file is checked against `docs/evidence/threads-source-hashes.json`. Module manifests have chain-stamped `[addpkg]` metadata removed for the local toolchain; their normalized bytes have separate snapshot checksums. `node scripts/stage-threads.mjs --live` verifies the original upstream file hashes against the public Onyx RPC. The offline snapshot does not establish current network availability or package approval.
