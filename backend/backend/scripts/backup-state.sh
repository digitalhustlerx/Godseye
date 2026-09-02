#!/usr/bin/env bash
set -euo pipefail

ROOT="/root/godseye"
BACKUP_DIR="$ROOT/backups"
STATE_FILE="$ROOT/backend/.data/state.json"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$BACKUP_DIR"
cp "$STATE_FILE" "$BACKUP_DIR/state-$STAMP.json"
find "$BACKUP_DIR" -type f -name 'state-*.json' -mtime +14 -delete
echo "$BACKUP_DIR/state-$STAMP.json"
