#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if command -v docker &>/dev/null; then
  docker compose up -d ncm
else
  npm run ncm:serve
fi

echo ""
echo "网易云 API: http://localhost:3001"
echo "健康检查: curl http://localhost:3000/api/health"
