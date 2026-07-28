#!/usr/bin/env bash
set -e

echo "== Fixing DATABASE_URL =="

sed -i 's/&amp;/\&/g' .env

echo
echo "== Current DATABASE_URL =="
grep DATABASE_URL .env

echo
echo "== Reloading env =="
set -a
source .env
set +a

echo
echo "== Testing DNS =="
getent hosts dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com

echo
echo "== Testing PostgreSQL port =="
nc -zv dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com 5432

echo
echo "== Testing database connection =="
psql \
"postgresql://matrix_user:JNWW8Pvb2zF8n6LxokuvrEHDzuRm2QTj@dpg-d91naq0js32c739nfgig-a.singapore-postgres.render.com:5432/matrix_oicp?sslmode=require" \
-c "SELECT 1;"

echo
echo "== Prisma validate =="
pnpm prisma validate

echo
echo "== Prisma migration status =="
pnpm prisma migrate status

echo
echo "== Prisma generate =="
pnpm prisma generate

echo ""
echo "✅ Database verified successfully"
echo "✅ Script completed"
