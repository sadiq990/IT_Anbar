#!/bin/sh
set -e

echo "==> Waiting for PostgreSQL..."
RETRY=0
MAX_RETRIES=30
until npx prisma db push; do
  RETRY=$((RETRY + 1))
  if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
    echo "ERROR: Could not connect to database after $MAX_RETRIES attempts"
    exit 1
  fi
  echo "    Database not ready (attempt $RETRY/$MAX_RETRIES), retrying in 3s..."
  sleep 3
done

echo "==> Seeding database (skips if data already exists)..."
npx tsx prisma/seed.ts

echo "==> Starting Maven Inventory API on port ${PORT:-3001}..."
exec node dist/index.js
