# Atlassian

Connect ADI agents and assistants to [Atlassian](https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/) through Atlassian's official remote Model Context Protocol (MCP) server (v2), and react automatically to Jira, Confluence, and Bitbucket webhooks. Search, summarize, create, and update work across Jira, Jira Service Management, Confluence, Bitbucket, Loom, Projects, and Goals in one conversation — powered by Teamwork Graph.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `atlassian` | Atlassian's official Streamable HTTP MCP server v2 (`https://mcp.atlassian.com/v2/mcp`) |
| trigger | `atlassian-webhook` | Webhook trigger (`POST /api/hooks/atlassian-webhook`) that verifies `X-Hub-Signature` (HMAC-SHA256), emits `atlassian.<product>.<event>` ADI events, and optionally launches an agent |

## What it does

- **Search and summarize across Atlassian apps** — Query and summarize Jira, Jira Service Management, Confluence, Bitbucket, Projects, Goals, and more without switching tabs.
- **Work across multiple sites** — Connect several Atlassian sites, Bitbucket workspaces, and Trello workspaces in your organization at once.
- **Retrieve Loom recordings** — Pull and review video and meeting recordings from Loom.
- **Create and update work** — Create and update Jira work items, transition statuses, add comments, or draft Confluence pages from natural language commands.
- **Webhook automation** — Receive Jira Cloud, Confluence, and Bitbucket webhooks, verify `X-Hub-Signature` (HMAC-SHA256), emit `atlassian.<product>.<event>` platform events, and optionally launch an ADI agent to triage issues, review PRs, or summarize updates.

## Install it

```sh
adi-mono marketplace install adi/atlassian
```

This registers:

1. The `atlassian` MCP server definition (`https://mcp.atlassian.com/v2/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `atlassian-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp atlassian
```

Verify both elements:

```sh
adi-mono mcp show atlassian
adi-mono triggers show atlassian-webhook
```

## Configure the webhook trigger

ADI includes a built-in end-to-end encrypted **ADI Relay**, so you do not need to expose a local port or run a separate tunnel.

1. **Register on ADI Relay and enable the trigger** (pick `public-eu`, `public-us`, `enterprise-eu`, `enterprise-us`, or `custom:<url>`):

```sh
adi-mono triggers save atlassian-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a webhook in Jira, Confluence, or Bitbucket** — Paste the printed `https://.../h/<endpoint_id>` relay URL as the webhook URL, configure a **Secret**, and choose the events you want (for example Jira `Issue created` / `Comment created`, or Bitbucket `Pull request created`).

3. **Store the signing secret in ADI** so `atlassian-webhook` verifies `X-Hub-Signature` (`sha256=...`):

```sh
adi-mono secrets set ATLASSIAN_WEBHOOK_SECRET "<your-atlassian-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `ATLASSIAN_WEBHOOK_SECRET` | Name of the ADI secret holding your Jira/Confluence/Bitbucket webhook secret. |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `jira.issue_created,jira.comment_created,bitbucket.pullrequest.created` | Comma-separated `<product>.<event>` or `<product>` names that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `atlassian.<product>.<event>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.atlassian.com/v2/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Atlassian account when prompted and select the sites, Bitbucket workspaces, and Trello workspaces in your organization that you want the agent to access. All actions respect your existing Atlassian access controls and permissions.
- Optional API token authentication is also supported by Atlassian's remote MCP server if needed.
- To add or remove connected sites later, disconnect and reconnect the Atlassian MCP server to update your selection.

## Verify

Once connected and authenticated, try asking your agent:

> "Summarize my recent Jira work items and open Confluence updates."

## Notes

- Enriched Teamwork Graph search and context tools (such as `getTeamworkGraphContext`, `searchAtlassian`, and `search`) consume Rovo credits according to your Atlassian plan.
- If you connect through an MCP gateway that requires a flat tool list instead of discovery/execute tools, you can point the URL to `https://mcp.atlassian.com/v2/mcp?tools=all`.

## Links

- Official MCP setup guide: https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/
- Jira Cloud Webhooks documentation: https://developer.atlassian.com/cloud/jira/platform/webhooks/
- Bitbucket Cloud Webhooks documentation: https://support.atlassian.com/bitbucket-cloud/docs/manage-webhooks/
