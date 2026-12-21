#!/bin/bash
set -u

APP_ROOT="$(cd "$(dirname "$0")/app" && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ]; then
  exit 1
fi

PORT=""
for CANDIDATE in 4174 4175 4176 4177 4178 4179; do
  URL="http://127.0.0.1:$CANDIDATE/"
  if curl -fsS --max-time 1 "$URL" 2>/dev/null | grep -q '<title>Resonance'; then
    PORT="$CANDIDATE"
    break
  fi

  if lsof -nP -iTCP:"$CANDIDATE" -sTCP:LISTEN >/dev/null 2>&1; then
    continue
  fi

  nohup env PORT="$CANDIDATE" "$NODE_BIN" "$APP_ROOT/server.mjs" \
    >"${TMPDIR:-/tmp}resonance-$CANDIDATE.log" 2>&1 </dev/null &
  for _ in {1..30}; do
    if curl -fsS --max-time 1 "$URL" 2>/dev/null | grep -q '<title>Resonance'; then
      PORT="$CANDIDATE"
      break
    fi
    sleep 0.25
  done
  if [ -n "$PORT" ]; then
    break
  fi
done

if [ -z "$PORT" ]; then
  exit 1
fi

open -na "Google Chrome" --args --app="http://127.0.0.1:$PORT/" --start-fullscreen
