#!/usr/bin/env bash
set -e

echo "==> Installing frontend dependencies"
cd frontend
npm install

echo "==> Building React app"
npm run build
# Output goes to backend/frontend_build/ (configured in vite.config.ts)

echo "==> Installing Python dependencies"
cd ../backend
python3 -m pip install -r requirements.txt

echo "==> Collecting static files"
python3 manage.py collectstatic --noinput

echo "==> Running database migrations"
python3 manage.py migrate --noinput

echo "==> Build complete"
