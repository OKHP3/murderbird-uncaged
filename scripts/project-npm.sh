#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
specifier=$(node -p "require('./package.json').packageManager")
[[ $specifier =~ ^npm@([0-9]+\.[0-9]+\.[0-9]+)$ ]] || { echo "Invalid npm version in package.json" >&2; exit 1; }
if [[ $(npm --version) == "${specifier#npm@}" ]]; then
  exec npm "$@"
fi
# Replit's Nix installation can be read-only. npm exec installs the CLI in
# the user's npm cache and leaves the provider's global toolchain intact.
exec npm exec --yes --package="$specifier" -- npm "$@"
