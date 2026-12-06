# Stage 1: Build legacy Tailwind CSS for Django templates
FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY tailwind.config.js ./
COPY templates ./templates
COPY static/styles ./static/styles
COPY static/scripts ./static/scripts
RUN npm run build

# Stage 2: Python / Django backend runtime (used by production-compose.yml when Nginx serves frontend)
FROM python:3.13-slim AS backend
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_DEBUG=False \
    SERVE_REACT_AT_ROOT=True \
    DJANGO_SUPERUSER_USERNAME=admin \
    DJANGO_SUPERUSER_EMAIL=admin@novavestsafecapital.com \
    DJANGO_SUPERUSER_PASSWORD=NovaVestAdmin2026! \
    HOME=/tmp

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
COPY --from=assets /app/static/styles/tailwind.css ./static/styles/tailwind.css

RUN mkdir -p /app/logs /app/staticfiles /app/media \
    && DJANGO_SECRET_KEY=build-only-collectstatic python manage.py collectstatic --noinput \
    && addgroup --system appgroup \
    && adduser --system --ingroup appgroup appuser \
    && chown -R appuser:appgroup /app

USER appuser

# Dokploy / Traefik routes traffic to exposed port 8000 (no host port binding)
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health/')" || exit 1

CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py seed_broker && gunicorn core.wsgi:application --bind 0.0.0.0:8000 --workers 2 --threads 2 --timeout 60 --max-requests 1000 --max-requests-jitter 100 --access-logfile - --error-logfile -"]

# Stage 3: Build React SPA frontend (only built when targeting runtime)
FROM node:22-alpine AS frontend-builder
ENV NODE_OPTIONS="--max-old-space-size=1024"
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 4: Full runtime (Django + bundled React SPA)
FROM backend AS runtime
USER root
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist
RUN chown -R appuser:appgroup /app/frontend/dist
USER appuser
