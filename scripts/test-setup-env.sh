#!/usr/bin/env bash

set -e

TMP_DIR=$(mktemp -d)

cp .env.example "$TMP_DIR/.env.example"

cd "$TMP_DIR"

cat > .env.example <<EOF
NODE_ENV=development
PORT=4000
LOCAL_UID=
LOCAL_GID=
EOF

cp .env.example .env

PROJECT_UID=$(id -u)
PROJECT_GID=$(id -g)

cat > setup-env.sh <<'EOF'
#!/usr/bin/env bash

set -e

if [ ! -f .env ]; then
  cp .env.example .env
fi

if grep -q '^LOCAL_UID=' .env; then
  sed -i "s/^LOCAL_UID=.*/LOCAL_UID=$(id -u)/" .env
fi

if grep -q '^LOCAL_GID=' .env; then
  sed -i "s/^LOCAL_GID=.*/LOCAL_GID=$(id -g)/" .env
fi
EOF

chmod +x setup-env.sh

./setup-env.sh

grep -q "^LOCAL_UID=${PROJECT_UID}$" .env
grep -q "^LOCAL_GID=${PROJECT_GID}$" .env

echo "✅ setup-env.sh test passed"
