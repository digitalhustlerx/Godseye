# Deployment Notes

## Services

- Backend systemd service: `godseye-backend`
- Telegram systemd service: `godseye-telegram-bot`
- Dashboard systemd service: `godseye-dashboard`
- Public API: `https://api.godseyes.digitalhustlerx.com`
- Active live site: `site_f5f1741c8a`
- Tailscale dashboard: `http://100.118.153.40:8790`

## Backend

Run health checks with:

```bash
curl https://api.godseyes.digitalhustlerx.com/health
curl 'https://api.godseyes.digitalhustlerx.com/api/sites?licenseKey=GS-2CA70B15-2E0B9B5E&active=true'
```

## Telegram

Telegram runs from `/root/godseye/telegram-bot` and reads:

```bash
TELEGRAM_BOT_TOKEN
GODSEYE_API_BASE_URL
```

Restart with:

```bash
systemctl restart godseye-telegram-bot
systemctl status godseye-telegram-bot --no-pager
```

## Dashboard

The dashboard is served only on the Tailscale IP:

```text
http://100.118.153.40:8790
```

Check it with:

```bash
systemctl status godseye-dashboard --no-pager
curl -I http://100.118.153.40:8790/
```

## Backups

The backend state lives at:

```text
/root/godseye/backend/.data/state.json
```

Create a timestamped backup with:

```bash
/root/godseye/backend/scripts/backup-state.sh
```

Backups are written to `/root/godseye/backups` and files older than 14 days are pruned.
