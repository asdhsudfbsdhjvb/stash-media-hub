#!/bin/bash
# Stash - Media Hub Startup Script
# This script builds and starts the production server permanently

set -e

APP_DIR="/var/home/bazzite/Desktop/media-hub"
LOG_FILE="$APP_DIR/stash.log"
PID_FILE="$APP_DIR/stash.pid"
PORT=3456

cd "$APP_DIR"

# Check if already running
if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE")
    if kill -0 "$OLD_PID" 2>/dev/null; then
        echo "Stash is already running (PID: $OLD_PID)"
        echo "Access at: http://localhost:$PORT"
        exit 0
    else
        rm -f "$PID_FILE"
    fi
fi

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "ERROR: .env.local not found!"
    echo "Copy .env.local.example to .env.local and fill in your credentials."
    exit 1
fi

echo "Building Stash..."
npm run build 2>&1 | tee -a "$LOG_FILE"

if [ ${PIPESTATUS[0]} -ne 0 ]; then
    echo "Build failed! Check $LOG_FILE for details."
    exit 1
fi

echo "Starting Stash on port $PORT..."
nohup npm start -- -p $PORT >> "$LOG_FILE" 2>&1 &
echo $! > "$PID_FILE"

sleep 2

if kill -0 $(cat "$PID_FILE") 2>/dev/null; then
    echo ""
    echo "========================================="
    echo "  Stash is running!"
    echo "  URL: http://localhost:$PORT"
    echo "  PID: $(cat "$PID_FILE")"
    echo "  Log: $LOG_FILE"
    echo "  Stop: $APP_DIR/stop.sh"
    echo "========================================="
else
    echo "Failed to start. Check $LOG_FILE for errors."
    rm -f "$PID_FILE"
    exit 1
fi
