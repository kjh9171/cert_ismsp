#!/bin/sh
set -e

echo "[certlab] Applying database schema (prisma db push)..."
npx prisma db push --skip-generate

echo "[certlab] Seeding baseline data (idempotent, existing rows preserved)..."
node dist/prisma/seed.js

echo "[certlab] Starting API server on port ${PORT:-4000}..."
exec node dist/src/server.js
