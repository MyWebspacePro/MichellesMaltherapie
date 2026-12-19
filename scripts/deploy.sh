#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
test -z "$(git status --porcelain)" || { echo "Bitte zuerst alle Änderungen committen."; exit 1; }
test "$(git branch --show-current)" = main
revision=$(git rev-parse HEAD)
git push -u origin main
ssh -o BatchMode=yes vps bash -s -- "$revision" <<'REMOTE'
set -eu
target="$HOME/MichellesMaltherapie"
if ! test -d "$target/.git"; then
 git clone https://github.com/MyWebspacePro/MichellesMaltherapie.git "$target"
fi
cd "$target"
test -z "$(git status --porcelain)"
git fetch --quiet origin main
test "$1" = "$(git rev-parse origin/main)"
git switch --detach "$1"
docker compose -f compose.yaml -f compose.vps.yaml up --wait --wait-timeout 110 --build -d
REMOTE
curl --retry 8 --retry-delay 4 --retry-all-errors -fsS -o /dev/null -w 'HTTPS %{http_code}\n' https://maltherapie.aiconso.eu/
