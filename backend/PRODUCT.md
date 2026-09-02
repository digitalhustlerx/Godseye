# Product

Godseye is a WordPress AI operator for non-technical users and small teams. The intended primary flow is conversational: a user connects a WordPress site, sends a request in Telegram or the dashboard, reviews the plan when needed, and approves execution.

Current status: the MVP foundation works, but the true free-flow conversational agent is not finished. Overall progress is approximately 65% toward the full product vision.

## Surfaces

- Telegram is deployed and can route task workflows, but needs natural response upgrades.
- The web dashboard can load sites and execute tasks, but needs richer agent UX.
- The WordPress plugin is a bridge, not the main daily UI.

## What The Product Already Does

- Connects a real WordPress site
- Issues and validates a starter license
- Lists posts through the bridge
- Creates real draft posts through the bridge
- Executes expanded bridge actions for pages, media, comments, taxonomy, SEO/plugin/theme status, WooCommerce checks, cache, and cron
- Lets users self-issue starter licenses through the signup endpoint
- Provides MVP Telegram and dashboard control surfaces
- Renders real operation data in the dashboard for list-style results

## What Is Still Missing

- Real conversational AI planner instead of keyword routing
- Local Ollama-backed inference loop
- Multi-step tool planning and result summarization
- Rich approval cards and execution timeline
- Persistent Telegram sessions and human-style replies
- Production account, billing, auth, monitoring, and regression tests

## Product Direction

- Default to local-first AI inference.
- Keep paid AI fallbacks optional.
- Save conversation history and site context.
- Add specialist agents later as a platform layer.
- Expand beyond posts into full site operations over time.
- Replace billing manual mode with production subscription enforcement before public launch.
- Preserve the current safe execution model: read actions can run directly, risky writes need approval, and draft creation is the default write behavior.
