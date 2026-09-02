# Handoff

Last Updated: 2026-04-29T16:39:51Z

Current Status: working MVP foundation, not final conversational product. Overall progress is approximately 65% toward the full Godseye vision.

## Product Goal
Godseye is intended to be a WordPress AI operator. A user should sign up, install one WordPress bridge plugin, connect their site, then talk naturally through the dashboard or Telegram while Godseye plans safe actions, asks for approval when needed, executes through WordPress tools, and summarizes useful results.

## What Is Actually Working
- Workspace exists in `/root/godseye`
- Public API is live at `https://api.godseyes.digitalhustlerx.com`
- Backend service runs on `127.0.0.1:8787` under `godseye-backend`
- Tailscale dashboard runs at `http://100.118.153.40:8790` under `godseye-dashboard`
- Telegram bot runs under `godseye-telegram-bot`
- Active live WordPress site is `site_f5f1741c8a`
- Active site URL is `https://digital.digitalhustlerx.com`
- Active plugin version is `0.2.0`
- License key `GS-2CA70B15-2E0B9B5E` is connected and verified
- WordPress bridge plugin installs, saves backend URL/license key, connects, and stores site credentials
- Backend stores customers, licenses, sites, conversations, tasks, and usage records
- Signed backend-to-WordPress bridge requests work with site ID, timestamp, and HMAC
- Dashboard can load connected sites from the live API
- Dashboard CORS is fixed for the Tailscale origin
- Dashboard handles blocked browser storage without breaking the page
- Dashboard now renders real operation data for list-style results instead of only generic success text
- Telegram supports license connection, site selection, status checks, task planning, approval, rejection, and execution
- MCP server exposes backend-backed tools for site/task execution workflows
- Backup helper exists at `backend/scripts/backup-state.sh`

## Verified WordPress Bridge Actions
- `site_status`
- `list_posts`
- `create_post`
- `list_pages`
- `create_page`
- `list_media`
- `list_comments`
- `list_taxonomy`
- `seo_status`
- `plugin_status`
- `theme_status`
- `list_products`
- `cache_flush`
- `cron_status`

## Current Wiring
```text
Dashboard / Telegram
-> Backend /api/tasks/plan
-> keyword-based planner
-> task approval lifecycle
-> executor
-> signed WordPress bridge request
-> WordPress REST plugin
-> backend result
-> dashboard/Telegram response
```

This is a functional tool-execution pipeline. It is not yet a real free-flow AI agent.

## Main Gap
The backend planner is still deterministic keyword routing:
- `list` + `post` -> `list_posts`
- `write/create/draft` + `post` -> `create_post`
- otherwise -> `site_status`

The product still needs an actual conversational AI brain that understands intent, uses conversation history, selects tools, asks follow-up questions, chains multiple tools, and summarizes results naturally.

## What Is Left To Build
1. Real conversational agent planner.
2. Tool registry/schema layer for agent-readable WordPress capabilities.
3. Local Ollama inference adapter and structured JSON planning.
4. Multi-step tool planning, execution, and result summarization.
5. Rich dashboard chat with thinking states, tool timeline, and approval cards.
6. Telegram natural-language response upgrade with persistent sessions.
7. Production signup/account dashboard.
8. Stripe checkout, webhook mutation, plan limits, and usage enforcement.
9. Dashboard authentication/session security.
10. Monitoring, alerting, audit logs, and operational hardening.
11. Full automated regression tests for backend, bridge, dashboard, Telegram, and MCP.
12. Rotate the Telegram bot token before production because it was pasted in chat during setup.

## Progress Score
- Core infrastructure: 85%
- WordPress bridge and live tool execution: 80%
- Dashboard MVP: 55%
- Telegram MVP: 55%
- MCP/tool hub: 65%
- Billing/account product flow: 25%
- Real conversational AI brain: 10%
- Production hardening/tests: 35%
- Overall full-vision completion: 65%

## Important Decisions
- Customer WordPress sites install only the Godseye bridge plugin.
- MCP/tool hub runs on Godseye infrastructure, not inside each WordPress install.
- Keep the backend API URL visible in the plugin for now because it helps diagnose connection issues.
- Draft creation remains the safe default for content writes.
- Risky actions must require approval before execution.
- Local-first inference remains the preferred model strategy, with paid fallback optional later.

## Useful Commands
- `curl https://api.godseyes.digitalhustlerx.com/health`
- `curl 'https://api.godseyes.digitalhustlerx.com/api/sites?licenseKey=GS-2CA70B15-2E0B9B5E&active=true'`
- `systemctl status godseye-backend --no-pager`
- `systemctl status godseye-dashboard --no-pager`
- `systemctl status godseye-telegram-bot --no-pager`
- `cd /root/godseye/backend && npm run test:bridge`
- `/root/godseye/backend/scripts/backup-state.sh`

## Next Recommended Build Step
Replace the keyword planner with a real conversational agent planner while preserving the existing approval lifecycle and signed WordPress bridge execution path.
