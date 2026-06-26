#!/bin/bash
# Stash + Tailscale Self-Healing Watchdog
# Runs every 60 seconds, fixes issues automatically

LOG="/var/home/bazzite/Desktop/media-hub/watchdog.log"
MAX_LOG_SIZE=1048576  # 1MB

# Rotate log if too large
if [ -f "$LOG" ] && [ $(stat -c%s "$LOG" 2>/dev/null || echo 0) -gt $MAX_LOG_SIZE ]; then
    mv "$LOG" "${LOG}.old"
fi

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG"
}

# Check and fix Tailscale
check_tailscale() {
    if ! systemctl is-active --quiet tailscaled.service 2>/dev/null; then
        log "FIXING: Tailscale daemon not running, starting..."
        sudo systemctl start tailscaled.service
        sleep 3
    fi

    if ! tailscale status &>/dev/null; then
        log "FIXING: Tailscale not connected, reconnecting..."
        sudo tailscale up --accept-routes 2>> "$LOG"
        sleep 5
    fi

    if tailscale status &>/dev/null; then
        return 0
    else
        log "ERROR: Tailscale failed to reconnect"
        return 1
    fi
}

# Check and fix Stash service
check_stash() {
    if ! systemctl --user is-active --quiet stash.service 2>/dev/null; then
        log "FIXING: Stash service not running, starting..."
        systemctl --user start stash.service
        sleep 5
    fi

    # Health check - verify HTTP response
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 --max-time 10 http://localhost:3456 2>/dev/null)

    if [ "$HTTP_CODE" != "200" ]; then
        log "FIXING: Stash health check failed (HTTP $HTTP_CODE), restarting..."
        systemctl --user restart stash.service
        sleep 8

        # Verify restart worked
        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 --max-time 10 http://localhost:3456 2>/dev/null)
        if [ "$HTTP_CODE" != "200" ]; then
            log "ERROR: Stash restart failed, trying full rebuild..."
            cd /var/home/bazzite/Desktop/media-hub
            npm run build >> "$LOG" 2>&1
            systemctl --user restart stash.service
            sleep 10
        fi
    fi
}

# Check disk space
check_disk() {
    DISK_USAGE=$(df /home --output=pcent 2>/dev/null | tail -1 | tr -d ' %')
    if [ "$DISK_USAGE" -gt 95 ] 2>/dev/null; then
        log "WARNING: Disk usage at ${DISK_USAGE}%, cleaning temp files..."
        find /tmp -type f -mtime +1 -delete 2>/dev/null
        find /var/home/bazzite/Desktop/media-hub/.next/cache -type f -mtime +7 -delete 2>/dev/null
    fi
}

# Main execution
log "WATCHDOG: Running health checks..."
check_tailscale
check_stash
check_disk
log "WATCHDOG: Checks complete"
