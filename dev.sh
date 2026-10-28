#!/usr/bin/env bash
set -e

# Automatically export local UID and GID for volume permission parity
LOCAL_UID=$(id -u)
export LOCAL_UID
LOCAL_GID=$(id -g)
export LOCAL_GID

COMPOSE_FILE="compose.dev.yml"

case "$1" in
  start|up)
    echo "Starting full development stack..."
    docker compose -f "$COMPOSE_FILE" up -d
    echo "Stack is running in background."
    ;;
  stop|down)
    echo "Stopping stack..."
    docker compose -f "$COMPOSE_FILE" down
    ;;
  restart)
    echo "Restarting stack..."
    docker compose -f "$COMPOSE_FILE" down
    docker compose -f "$COMPOSE_FILE" up -d
    ;;
  logs)
    docker compose -f "$COMPOSE_FILE" logs -f "${2:-app}"
    ;;
  status|ps)
    docker compose -f "$COMPOSE_FILE" ps
    ;;
  *)
    echo "Usage: ./dev.sh {start|stop|restart|logs [service]|status}"
    exit 1
    ;;
esac
