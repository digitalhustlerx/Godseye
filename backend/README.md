# Godseye

Godseye is a WordPress AI operator in progress. Users connect a site, talk to Godseye in Telegram or the web dashboard, approve risky actions, and let the backend execute changes on the site.

The current system is a working MVP foundation, not the final free-flow conversational product. The live path uses a deterministic planner and signed WordPress bridge execution. The remaining major build is the real conversational AI brain.

## Current State

- Fresh workspace exists in `/root/godseye`
- Public API is live at `https://api.godseyes.digitalhustlerx.com`
- WordPress bridge plugin connects to a real site
- License issuance works through the backend
- Live WordPress execution works for posts, pages, media, comments, taxonomy, status, SEO/plugin/theme checks, WooCommerce checks, cache, and cron
- MCP server exposes a backend-backed tool set
- Expanded bridge plugin `0.2.0` is installed on the active site and packaged for reuse
- Signup, dashboard MVP, and Telegram polling bot are implemented
- Dashboard CORS/storage handling and operation result rendering are fixed
- The planner is still keyword-based, not truly conversational
- Billing is still manual/test mode, not production Stripe
- Overall progress is approximately 65% toward the full product vision

## Repository Layout

- `backend/` cloud control plane and execution router
- `wp-plugin/` WordPress bridge plugin
- `mcp-server/` structured tool server and agent-facing tool hub
- `telegram-bot/` Telegram chat interface scaffold
- `landing/` public product site scaffold
- `dashboard/` chat-style web workspace scaffold
- `infra/` deployment and environment files
- `export/` session dump and transfer notes

## Working Rule

- The bridge plugin is the only customer-side WordPress install.
- The backend, MCP layer, Telegram bot, and dashboard all run on Godseye infrastructure.
- The next major build should replace keyword routing with a conversational planner while preserving approval gates and signed bridge execution.
