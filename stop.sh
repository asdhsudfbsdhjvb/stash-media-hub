#!/bin/bash
# Stash - Stop Script

APP_DIR="/var/home/bazzite/Desktop/media-hub"
PID_FILE="$APP_DIR/stash.pid"

if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if kill -0 "$PID" 2>/dev/null; then
        kill "$PID"
        rm -f "$PID_FILE"
        echo "Stash stopped."
    else
        rm -f "$PID_FILE"
        echo "Stash was not running (stale PID)."
    fi
else
    echo "Stash is not running."
fi
