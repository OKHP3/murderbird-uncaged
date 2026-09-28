#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

npm ci --no-audit --no-fund
# Keep merge setup separate from release packaging: npm run build also enforces
# the owner-approved public model pin, which must not move as a side effect.
./node_modules/.bin/vite build