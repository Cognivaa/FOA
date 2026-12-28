#!/bin/sh
set -e

echo "⏳ Waiting for PostgreSQL to be ready..."
until node -e "
const prisma = require('./src/config/prisma');
prisma.\$queryRaw\`SELECT 1\`
  .then(() => { process.exit(0); })
  .catch(() => { process.exit(1); });
" 2>/dev/null; do
  echo "PostgreSQL is unavailable - sleeping 2s..."
  sleep 2
done

echo "✅ PostgreSQL is ready!"

echo "📦 Pushing Prisma schema to database..."
npx prisma db push --skip-generate

echo "🌱 Seeding default permissions and catalog..."
node prisma/seed.js || true

echo "🚀 Starting FOA Backend Server..."
exec "$@"

