#!/usr/bin/env bash
# Checks that every place holding Nomad Messages' version number agrees.
# Usage: bash scripts/check-version.sh            (just compare them)
#        bash scripts/check-version.sh 1.1.3      (also require this version, e.g. before tagging v1.1.3)
set -u
cd "$(dirname "$0")/.."
fail=0
server=$(sed -n 's/^APP_VERSION = "\([0-9.]*\)".*/\1/p' server.py | head -1)
page=$(sed -n "s/^var VERSION = '\([0-9.]*\)'.*/\1/p" public/app.js | head -1)
html_versions=$(grep -o '?v=[0-9.]*' public/index.html | sort -u | sed 's/?v=//')
help=$(sed -n 's/^\/\* Nomad Messages \([0-9.]*\) .*/\1/p' public/help.js | head -1)
docs=$(sed -n 's/^# Nomad Messages \([0-9.]*\):.*/\1/p' nomad-messages-build-steps.md | head -1)
bridge=$(sed -n 's/^VERSION = "\([0-9.]*\)".*/\1/p' mesh-bridge/bridge.py | head -1)
echo "server.py APP_VERSION        : ${server:-missing}"
echo "public/app.js VERSION        : ${page:-missing}"
echo "public/index.html ?v=        : $(echo $html_versions)"
echo "public/help.js header        : ${help:-missing}"
echo "build-steps.md title         : ${docs:-missing}"
echo "mesh-bridge (own version)    : ${bridge:-missing}"
want=${1:-$server}
for v in "$server" "$page" "$help" "$docs"; do
  [ "$v" = "$want" ] || fail=1
done
[ "$html_versions" = "$want" ] || fail=1
echo "$want" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "Not a version like 1.2.3: $want"; fail=1; }
echo "$bridge" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "mesh-bridge/bridge.py has no VERSION"; fail=1; }
if [ $fail -ne 0 ]; then
  echo "❌ The version numbers don't all say $want."
  exit 1
fi
echo "✅ All say $want."
