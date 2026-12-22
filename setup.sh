#!/usr/bin/env bash
# Installs everything the site needs on a new Linux or macOS computer, then builds it once.
# Run it again after pulling new changes. Needs Node.js 22.13 or newer (node:sqlite).
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org"
  echo "(or with nvm: nvm install --lts), then run ./setup.sh again."
  exit 1
fi

if ! node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)"; then
  echo "Node.js $(node -v) is too old. Version 22.13 or newer is needed."
  exit 1
fi

echo "Node.js $(node -v) found."
echo "Installing packages (npm ci, exact versions from package-lock.json)..."
npm ci || npm install

if [ ! -f .env.local ]; then
  echo "Creating .env.local from .env.example"
  cp .env.example .env.local
fi

echo "Building the site, about a minute..."
npm run build

echo
echo "Setup finished. Start the site with: npm start   (then open http://localhost:3000)"
