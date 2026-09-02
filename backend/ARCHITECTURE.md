# Architecture

Godseye uses a control-plane and execution-model split.

## Core Layers

- `backend/` stores customers, licenses, sites, conversations, tasks, usage, and routing.
- `wp-plugin/` authenticates a site and exposes approved WordPress actions through signed REST endpoints.
- `mcp-server/` wraps WordPress capabilities as structured agent tools on the Godseye side.
- `telegram-bot/` provides command/task chat today and should become free-flow chat.
- `dashboard/` provides the MVP chat workspace today and should become the richer agent workspace.
- `landing/` explains the product and captures interest.

## Current Live Path

```text
Dashboard / Telegram
-> Backend task planner
-> keyword-based operation selection
-> task approval lifecycle
-> signed bridge client
-> WordPress plugin REST endpoint
-> WordPress action
-> result rendering
```

Live actions verified:
- site status
- list posts
- create draft post
- pages
- media
- comments
- taxonomy
- WooCommerce product status/update
- SEO/plugin/theme status
- cache flush
- cron status

Expanded bridge actions packaged in plugin `0.2.0`:
- pages
- media
- comments
- taxonomy
- WooCommerce product status/update
- SEO/plugin/theme status
- cache flush
- cron status

MCP tools currently exposed:
- `list_sites`
- `site_status`
- `bridge_capabilities`
- `execute_operations`
- `list_posts`
- `create_post`
- `task_plan`
- `task_approve`
- `task_reject`
- expanded bridge tools for pages, media, comments, taxonomy, products, SEO, plugins, themes, cache, and cron

## Missing Agent Layer

The current planner is deterministic keyword routing, not a full AI agent. It can map simple prompts to operations, but it does not yet understand broad intent, ask follow-up questions, plan multi-step workflows, or summarize findings like a natural assistant.

Target path:

```text
Dashboard / Telegram
-> conversational AI planner
-> tool registry/schema selection
-> approval gates for risky actions
-> signed WordPress bridge execution
-> natural-language result summary
```

## Key Rules

- WordPress is the execution target.
- Telegram, the dashboard, and MCP all share the same backend state.
- Local inference is the default runtime path.
- Every risky action must be approved and audited.
- Draft creation remains the safe default for write operations.
- Customer WordPress installs should only need the bridge plugin; MCP and agent orchestration stay on Godseye infrastructure.
