#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null && command -v npm >/dev/null || { echo 'Node.js and npm are required. Use your existing installation or install a supported Node LTS once.'; exit 1; }
node -e 'const [m,n]=process.versions.node.split(".").map(Number);if(m<20||(m===20&&n<19)||(m===22&&n<12)||m===21)process.exit(1)' || { echo 'Use Node 20.19+ or 22.12+ (supported LTS recommended).'; exit 1; }
if [[ ! -d node_modules || ! -f node_modules/.package-lock.json || package.json -nt node_modules/.package-lock.json || ( -f package-lock.json && package-lock.json -nt node_modules/.package-lock.json ) ]]; then
  if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
else echo 'Reusing existing dependencies.'; fi
npm test
exec npm run dev -- --host 127.0.0.1
