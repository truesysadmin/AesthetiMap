#!/usr/bin/env bash
# Download the latest OpenFreeMap planet PMTiles and swap it in atomically.
# Safe to run repeatedly: exits early when the newest run is already in place
# and resumes a partial download of the same run.
set -euo pipefail

STACK_DIR=${STACK_DIR:-/opt/services/maptoposter}
TILES_DIR=${TILES_DIR:-$STACK_DIR/tiles}
BASE=${TILES_SOURCE:-https://btrfs.openfreemap.com}
UA=${HTTP_USER_AGENT:-map-poster-service/1.0}
MIN_FREE_GB=${MIN_FREE_GB:-20}

log() { echo "update-tiles: $*"; }
fail() { echo "update-tiles: $*" >&2; exit 1; }

mkdir -p "$TILES_DIR"
cd "$TILES_DIR"

path=$(curl -fsS --max-time 60 -A "$UA" "$BASE/files.txt" \
  | grep -E '^areas/planet/[0-9]{8}_[0-9]{6}_[a-z]+/tiles\.pmtiles$' | sort | tail -n 1) || true
[[ -n $path ]] || fail "no planet run in $BASE/files.txt"
run=${path#areas/planet/}; run=${run%%/*}

if [[ -f planet.pmtiles && -f planet.run && $(<planet.run) == "$run" ]]; then
  log "already at $run"
  exit 0
fi

size=$(curl -fsSI --max-time 60 -A "$UA" "$BASE/$path" \
  | awk 'tolower($1) == "content-length:" { n = $2 } END { gsub(/[^0-9]/, "", n); if (n == "") n = 0; print n }')
(( size > 10 * 1024 ** 3 )) || fail "unexpected size $size for $path"

# A partial file from an older run cannot be resumed.
if [[ -f next.run && $(<next.run) != "$run" ]]; then rm -f next.pmtiles; fi
echo "$run" > next.run

have=$(stat -c %s next.pmtiles 2>/dev/null || echo 0)
free=$(df --output=avail -B1 . | tail -n 1)
(( free > size - have + MIN_FREE_GB * 1024 ** 3 )) || fail "not enough disk: $free bytes free, $((size - have)) to download"

log "downloading $run ($size bytes, $have already here)"
for attempt in 1 2 3 4 5 6; do
  have=$(stat -c %s next.pmtiles 2>/dev/null || echo 0)
  (( have == size )) && break
  (( have > size )) && { rm -f next.pmtiles; fail "partial file larger than the source"; }
  curl -fsS -A "$UA" --connect-timeout 30 --speed-limit 1000000 --speed-time 120 \
    -C - -o next.pmtiles "$BASE/$path" && break
  log "attempt $attempt stopped, resuming in 60 s"
  sleep 60
done

(( $(stat -c %s next.pmtiles 2>/dev/null || echo 0) == size )) || fail "download incomplete"
[[ $(head -c 7 next.pmtiles) == PMTiles && $(od -An -tu1 -j7 -N1 next.pmtiles | tr -d ' ') == 3 ]] \
  || fail "next.pmtiles is not a PMTiles v3 archive"

mv -f next.pmtiles planet.pmtiles
mv -f next.run planet.run
log "now at $run"

# The tile server keeps the replaced file open until it restarts.
# The backend reopens the archive by itself when the file changes.
if [[ -n $(docker compose --project-directory "$STACK_DIR" ps -q tiles 2>/dev/null) ]]; then
  docker compose --project-directory "$STACK_DIR" restart tiles
fi
