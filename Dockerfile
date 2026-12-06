FROM node:20-slim

# Single-container deployment: runs the Express API and the FastAPI payroll
# service as two processes in one Render free-tier web service (Render's
# account-wide 25-service cap left no room for them as separate services).
# They talk over localhost instead of a service hostname; everything else
# about each service (code, tests, idempotent payroll logic) is unchanged.

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip python3-venv gcc && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# --- Node backend ---
COPY backend/package.json ./backend/package.json
RUN cd backend && npm install --omit=dev

COPY backend/src ./backend/src
# Placed inside backend/ so migrate.js/seed.js's relative path (../../database)
# resolves the same way it does in local dev and the old standalone Dockerfile.
COPY database ./backend/database

# --- Python payroll service ---
COPY payroll-service/requirements.txt ./payroll-service/requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir -r payroll-service/requirements.txt
COPY payroll-service/app ./payroll-service/app

ENV PORT=4000
ENV PAYROLL_PORT=8000
ENV PAYROLL_SERVICE_URL=http://localhost:8000
EXPOSE 4000

COPY start.sh ./start.sh
RUN chmod +x ./start.sh

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
  CMD sh -c 'node -e "require(\"http\").get(\"http://localhost:\" + (process.env.PORT||4000) + \"/healthz\", r => process.exit(r.statusCode===200?0:1)).on(\"error\",()=>process.exit(1))"'

CMD ["./start.sh"]
