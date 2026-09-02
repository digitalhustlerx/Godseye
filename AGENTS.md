# Agent Directives for GodsEye

**[CONTEXT]**
- **Domain:** godseye.shop, buy.godseye.shop, r.62.84.186.1.sslip.io
- **Location:** `/websites/godseye/`
- **Product:** WordPress AI Management via Telegram (`@wordpressclawofficialbot`), Wasp Customer Backend, and Next.js waitlist/landing pages.

**[BOUNDARIES]**
- Wasp Customer Backend runs on port `3107`. When rebuilding Wasp, remember that `wasp build` alone does NOT build server bundles or client static files. You MUST run:
  1. `wasp build` in customer-backend/template/app
  2. `cd .wasp/out/server && npm run bundle`
  3. `REACT_APP_API_URL=https://... npx vite build` from template/app.
- The Tracker runs on port `8899`.
- Backend Node API runs on port `8787`.

**[RUNBOOK]**
- Restart all GodsEye services:
  ```bash
  systemctl restart godseye-customer-backend godseye-tracker godseye-telegram-bot godseye-backend godseye-landing-api
  ```
- Check logs:
  ```bash
  journalctl -u godseye-customer-backend -f
  ```
