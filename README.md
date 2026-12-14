# Atlassian MCP

Connect ADI agents and assistants to [Atlassian](https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/) through Atlassian's official remote Model Context Protocol (MCP) server (v2). Search, summarize, create, and update work across Jira, Jira Service Management, Confluence, Bitbucket, Loom, Projects, and Goals in one conversation — powered by Teamwork Graph.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `atlassian` | Atlassian's official Streamable HTTP MCP server v2 (`https://mcp.atlassian.com/v2/mcp`) |

## What it does

- **Search and summarize across Atlassian apps** — Query and summarize Jira, Jira Service Management, Confluence, Bitbucket, Projects, Goals, and more without switching tabs.
- **Work across multiple sites** — Connect several Atlassian sites, Bitbucket workspaces, and Trello workspaces in your organization at once.
- **Retrieve Loom recordings** — Pull and review video and meeting recordings from Loom.
- **Create and update work** — Create and update Jira work items, transition statuses, add comments, or draft Confluence pages from natural language commands.
- **Automate repetitive tasks** — Turn meeting notes or specs directly into structured Jira work items or Confluence updates.

## Install it

```sh
adi-mono marketplace install adi/atlassian
```

This registers the `atlassian` MCP server definition (`https://mcp.atlassian.com/v2/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp atlassian
```

Verify the server definition:

```sh
adi-mono mcp show atlassian
```

## Authentication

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

- Official setup guide: https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/
