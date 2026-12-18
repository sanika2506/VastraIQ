FROM node:24-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM python:3.13-slim-bookworm
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=frontend /app/frontend/node_modules /app/frontend/node_modules
COPY --from=frontend /app/frontend/.next /app/frontend/.next
COPY --from=frontend /app/frontend/public /app/frontend/public
COPY --from=frontend /app/frontend/next.config.mjs /app/frontend/next.config.mjs
COPY --from=frontend /app/frontend/package.json /app/frontend/package.json
COPY deploy/start.sh /app/start.sh
COPY deploy/migrate_database.py /app/migrate_database.py
ENV NEXT_TELEMETRY_DISABLED=1
CMD ["bash", "/app/start.sh"]
