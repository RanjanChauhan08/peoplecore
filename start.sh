#!/bin/sh
# Starts the FastAPI payroll service in the background, then the Express API
# in the foreground. Forwards termination signals to both children so Render
# can stop the container cleanly.
set -e

cd /app/payroll-service && /opt/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "${PAYROLL_PORT:-8000}" &
PAYROLL_PID=$!

cleanup() {
  kill "$PAYROLL_PID" 2>/dev/null || true
  wait "$PAYROLL_PID" 2>/dev/null || true
  exit 0
}
trap cleanup TERM INT

cd /app/backend && node src/server.js &
API_PID=$!

wait "$API_PID"
cleanup
