# GodsEye AI - Project Documentation

## Overview
GodsEye (`godseye.shop`, `buy.godseye.shop`, `godseye-customer-backend.62.84.186.1.sslip.io`) is an AI-powered WordPress management bot suite and SaaS platform.

## Architecture
- **Location:** `/websites/godseye/`
- **Core Repository:** `/websites/godseye/repo/` (Landing site, Telegram Bot)
- **Backend Service:** `/websites/godseye/backend/` (Node.js backend on port `8787`)
- **Customer Backend (Wasp):** `/websites/godseye/customer-backend/` (Wasp prod bundle on port `3107`)
- **Affiliate Tracker:** `/websites/godseye/tracker/` (Redirect tracker on port `8899`)
- **Telegram Bot:** Telegram bot service (`@wordpressclawofficialbot`)

## Services & Ports
- `godseye-customer-backend.service`: Port `3107`
- `godseye-backend.service`: Port `8787`
- `godseye-tracker.service`: Port `8899`
- `godseye-landing-api.service`: Landing API
- `godseye-telegram-bot.service`: Telegram polling service
