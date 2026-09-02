## ⚠️ VPS INFRASTRUCTURE — MUST READ BEFORE CHANGING PORTS/DOMAINS/NGINX

This project runs on a shared VPS (62.84.186.1) alongside 20+ other sites.

**Before making ANY changes involving:**
- Ports (assigning, running services, port numbers)
- Domains (adding, removing, changing)
- Nginx configs (creating, editing, enabling/disabling)
- SSL certificates (issuing, renewing, modifying)
- Docker networking (ports, networks, container config)
- Firewall rules
- Starting any new service or dev server

**You MUST:**
1. **READ** `/root/VPS.md` — the complete VPS infrastructure reference
2. **SCAN** all ports in use: `ss -tlnp`
3. **CHECK** Docker port mappings: `docker ps --format 'table {{.Names}} {{.Ports}}'`
4. **NEVER** assume any port is free — NOT 3000, NOT 8080, NOT 5173, NOT any default
5. **USE A FREE PORT** — if default is taken, use a random unused port (10000-65535)

> Failure to follow this protocol WILL break running sites. The admin has experienced multiple outages from this.

---

# Repository Guidelines

## Project Structure & Module Organization

This is the fresh Godseye build workspace. Keep each product surface isolated and connected through documented APIs.

- `backend/` contains the cloud control plane: auth, licenses, sites, conversations, tasks, usage, and routing.
- `wp-plugin/` contains the WordPress bridge used to connect sites and expose approved actions.
- `mcp-server/` contains structured WordPress tools for content, media, comments, WooCommerce, SEO, and bridge operations.
- `telegram-bot/` contains the Telegram-first conversational interface.
- `landing/` contains the public marketing and waitlist site.
- `dashboard/` contains the ChatGPT-style web workspace.
- `infra/` contains Docker, deployment, reverse proxy, and environment examples.
- Root docs like `ROADMAP_LEVELS.md`, `ARCHITECTURE.md`, and `HANDOFF.md` guide continuation.

## Build, Test, and Development Commands

Use module-local commands once packages are scaffolded.

- `npm install` installs dependencies in a Node/TypeScript module.
- `npm run dev` starts a local server or watcher.
- `npm run build` compiles production output.
- `npm test` runs the module test suite.
- `docker compose up -d` from `infra/` starts the integrated local stack when available.

Document new commands in the module `README.md`.

## Coding Style & Naming Conventions

Use TypeScript for backend, MCP, bot, dashboard, and landing code unless a module documents another choice. Use PHP for the WordPress plugin. Prefer 2-space indentation in TypeScript/JavaScript/JSON and 4-space indentation in PHP. Use `camelCase` for variables/functions, `PascalCase` for classes/types/components, and `kebab-case` for package and folder names. Keep environment names uppercase.

## Testing Guidelines

Place tests beside the module they validate, using `*.test.ts` for TypeScript and PHPUnit-style tests for plugin PHP if introduced. Prioritize the critical flow: license creation, site connection, Telegram request, plan approval, WordPress execution, and audit logging.

## Commit & Pull Request Guidelines

Use short imperative commit messages, for example `Add site license validation` or `Wire Telegram task approval`. Keep commits scoped to one level or subsystem. Pull requests should include a summary, test evidence, linked issue or roadmap level, screenshots for UI changes, and notes for new environment variables or migrations.

## Security & Configuration Tips

Never commit secrets, license keys, bot tokens, WordPress credentials, or paid AI provider keys. Keep examples in `.env.example` only. Default AI runtime should be local-first through Ollama, with paid fallbacks disabled unless explicitly configured. Every site action must be authenticated, permission-checked, and auditable.
