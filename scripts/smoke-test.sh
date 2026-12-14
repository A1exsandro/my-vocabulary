#!/usr/bin/env bash
# Runs the image with the same restrictions as the cluster and checks that the
# site is served and was built with its API and Keycloak settings. Without
# them the build still succeeds, but the app fails in the browser.
#
# Usage: scripts/smoke-test.sh <image>
# Environment: EXPECTED_API_URL, EXPECTED_KEYCLOAK_URL (default: production)
set -euo pipefail

image="${1:?usage: smoke-test.sh <image>}"
api_url="${EXPECTED_API_URL:-https://api.vocabulary.nst.art.br}"
keycloak_url="${EXPECTED_KEYCLOAK_URL:-https://keycloak.nst.art.br}"

container="$(docker run -d --user 101 --cap-drop ALL --read-only --tmpfs /tmp -p 127.0.0.1::80 "$image")"
trap 'docker rm -f "$container" > /dev/null' EXIT
url="http://$(docker port "$container" 80/tcp)"
get() { curl --silent --show-error --fail --retry 10 --retry-delay 1 --retry-all-errors "$@"; }

index="$(get "$url/")"
grep -q 'id="root"' <<< "$index" || { echo "missing: root element" >&2; exit 1; }
echo "ok: index page"

get "$url/some/client/route" | grep 'id="root"' > /dev/null || { echo "missing: SPA fallback" >&2; exit 1; }
echo "ok: SPA fallback"

script="$(grep -oE '/assets/[^"]+\.js' <<< "$index" | head -n 1)"
bundle="$(get "$url$script")"
for expected in "$api_url" "$keycloak_url"; do
  grep -qF "$expected" <<< "$bundle" || { echo "missing in $script: $expected" >&2; exit 1; }
  echo "ok: $expected"
done
echo "smoke test passed"
