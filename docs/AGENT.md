# Agent and CLI access

Bagley's zero-dependency Node interface exposes the same public work records through a CLI and a Model Context Protocol (MCP) stdio server. It never opens a keybase, reads a seed, signs or broadcasts. It only contacts the pinned public Onyx RPC and rejects a different chain ID.

## Public queries

```sh
npm run agent -- list_projects
npm run agent -- list_milestones
npm run agent -- get_milestone '{"id":1}'
npm run agent -- escrow_accounting
npm run agent -- get_profile '{"address":"g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq"}'
```

Six tools are available: list_projects, list_milestones, get_milestone, get_profile, escrow_accounting and prepare_action. List tools accept an optional positive before cursor and return at most 20 records.

## Prepare a transaction for human review

```sh
npm run agent -- prepare_action '{"id":4,"action":"Fund","amount":"1000"}'
```

The result contains the fixed realm, current terms digest, literal arguments, optional exact ugnot payment and a structured gnokey argument array with broadcast disabled. It is a plan, not a state simulation or authorization. Do not interpolate arguments into a shell command; invoke gnokey with an argument array after independently reviewing and refreshing state.

Supported plans: Fund, Apply, Assign, Submit, Review, Dispute, Resolve, Settle, Refund, Cancel, Expire and Rate. Contract role, state, deadline and native-session checks remain authoritative. A prepared plan can become stale and does not guarantee execution.

## MCP configuration

```json
{
  "mcpServers": {
    "bagley": {
      "command": "node",
      "args": ["/absolute/path/to/Bagley/scripts/work-agent.mjs", "--stdio"]
    }
  }
}
```

The server implements initialize, initialized notifications, ping, tools/list and tools/call using newline-delimited JSON-RPC on stdio. Protocol version: 2025-06-18. It has no resources, prompts, subscriptions, HTTP listener or remote execution. Requests are capped at 64 KiB with a bounded queue. Tool failures return explicit error content. No token or secret is required.

```sh
npm run test:agent
```

Native delegated funding is optional and configured separately by the wallet owner; see [session limits](WORKSPACE.md#native-delegated-funding). The MCP server does not create or use session credentials.
