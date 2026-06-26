#!/bin/bash
# Stash - First-Time Setup Script
# Run this once to set up everything

set -e

APP_DIR="/var/home/bazzite/Desktop/media-hub"
SERVICE_FILE="$HOME/.config/systemd/user/stash.service"

echo "========================================="
echo "  Stash - First-Time Setup"
echo "========================================="
echo ""

# Check .env.local
if [ ! -f "$APP_DIR/.env.local" ]; then
    echo "[!] .env.local not found."
    echo ""
    echo "Please do the following first:"
    echo "  1. Copy .env.local.example to .env.local"
    echo "  2. Fill in your Supabase and Backblaze B2 credentials"
    echo "  3. Run this script again"
    echo ""
    exit 1
fi

echo "[1/4] Installing dependencies..."
cd "$APP_DIR"
npm install

echo ""
echo "[2/4] Building production..."
npm run build

echo ""
echo "[3/4] Setting up systemd service..."
mkdir -p "$HOME/.config/systemd/user"
cp "$APP_DIR/stash.service" "$SERVICE_FILE"
systemctl --user daemon-reload
systemctl --user enable stash.service

echo ""
echo "[4/4] Starting Stash..."
systemctl --user start stash.service

sleep 2

if systemctl --user is-active --quiet stash.service; then
    echo ""
    echo "========================================="
    echo "  Stash is now running permanently!"
    echo ""
    echo "  URL:      http://localhost:3000"
    echo "  Service:  systemctl --user status stash"
    echo "  Stop:     systemctl --user stop stash"
    echo "  Restart:  systemctl --user restart stash"
    echo "  Logs:     journalctl --user -u stash -f"
    echo ""
    echo "  It will auto-start on login."
    echo "========================================="
else
    echo ""
    echo "Service failed to start. Check logs:"
    echo "  journalctl --user -u stash -n 50"
fi
