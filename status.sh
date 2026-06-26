#!/bin/bash
# Stash - Status Check

APP_DIR="/var/home/bazzite/Desktop/media-hub"
PID_FILE="$APP_DIR/stash.pid"
PORT=3456

if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if kill -0 "$PID" 2>/dev/null; then
        echo "Stash is RUNNING"
        echo "  PID: $PID"
        echo "  URL: http://localhost:$PORT"
        echo "  Port: $PORT"
    else
        echo "Stash is STOPPED (stale PID file)"
    fi
else
    echo "Stash is STOPPED"
fi
