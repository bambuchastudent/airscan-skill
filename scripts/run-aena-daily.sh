#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/bin:/bin:$PATH"
jstime=$(TZ=Europe/Madrid date +%F)
export NODE_PATH="${NODE_PATH:-$HOME/development/projects/ai/airscan-infovuelos/.airscan-dev/node_modules}"
mkdir -p ".airscan-dev/aena-daily/$jstime"
lock=".airscan-dev/aena-daily/$jstime/lock"
mkdir "$lock" || { echo "An AirScan update is already running." >&2; exit 1; }
export AIRSCAN_RUN_DIR
AIRSCAN_RUN_DIR="$(mktemp -d "$PWD/.airscan-dev/aena-daily/$jstime/run.XXXXXXXX")"
mkdir -p "$AIRSCAN_RUN_DIR/"{logs,snapshots}
chrome_pid=
cleanup() {
  test -z "$chrome_pid" || kill "$chrome_pid" 2>/dev/null || true
  rmdir "$lock" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
run(){ node scripts/aena-browser.cjs "$@"; }
for base in 8080 19480; do
  curl --noproxy '*' -fsS --max-time 7 "http://127.0.0.1:$base/api/v1/routes?origin=VLC" >/dev/null
done
if [ "${1:-}" = "--replay" ]; then
  test -f "${2:-}" || { echo 'Missing replay snapshot' >&2; exit 1; }
  cp "$2" "$AIRSCAN_RUN_DIR/day-inputs.json"
else
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=0 --user-data-dir="$AIRSCAN_RUN_DIR/chrome" --no-first-run --no-default-browser-check --disable-background-networking about:blank >"$AIRSCAN_RUN_DIR/logs/chrome.log" 2>&1 &
  chrome_pid=$!
  for _ in {1..30}; do test -s "$AIRSCAN_RUN_DIR/chrome/DevToolsActivePort" && break; sleep .3; done
  cp "$AIRSCAN_RUN_DIR/chrome/DevToolsActivePort" "$AIRSCAN_RUN_DIR/DevToolsActivePort"
  printf '%s\n' 'document.getElementById("openFiltrovuelos")?.click(); true' >"$AIRSCAN_RUN_DIR/open.js"
  printf '%s\n' 'Boolean(document.querySelector("button.elix-deny-all-btn")?.getBoundingClientRect().width)' >"$AIRSCAN_RUN_DIR/cookies.js"
  if [ "$(run "$AIRSCAN_RUN_DIR/cookies.js")" = true ]; then run click 'button.elix-deny-all-btn'; fi
  run "$AIRSCAN_RUN_DIR/open.js"
  printf '%s\n' 'Boolean(document.getElementById("Salidasen la red Aena:"))' >"$AIRSCAN_RUN_DIR/departures.js"
  if [ "$(run "$AIRSCAN_RUN_DIR/departures.js")" = false ]; then run click '#origen-destino .iconos > span'; fi
  run click '#fechas .input'
  printf '%s\n' 'Array.from(document.querySelectorAll(".react-datepicker__day[aria-disabled=false]:not(.react-datepicker__day--outside-month)")).filter(e=>e.getBoundingClientRect().width>0).at(-1)?.getAttribute("aria-label")??null' >"$AIRSCAN_RUN_DIR/last-day.js"
  label="$(run "$AIRSCAN_RUN_DIR/last-day.js" | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8"))??""')"
  test -n "$label" || { echo "Aena did not expose a selectable date." >&2; exit 1; }
  run click ".react-datepicker__day[aria-label=\"$label\"][aria-disabled=false]"
  run type '#origen-destino .aeropuertoAena input' 'Val'
  run click '.aeropuertoAena ul.visible li'
  sleep 2
  /usr/bin/time -lp node scripts/aena-browser.cjs scripts/aena-horizon-collect.js 2>"$AIRSCAN_RUN_DIR/logs/browser-errors.log" | tee "$AIRSCAN_RUN_DIR/logs/browser.log"
  test -s "$AIRSCAN_RUN_DIR/day-inputs.json" || { echo "Aena did not provide a usable snapshot." >&2; exit 1; }
fi
/usr/bin/time -lp node --cpu-prof --cpu-prof-dir="$AIRSCAN_RUN_DIR/logs" --cpu-prof-name="parser.cpuprofile" scripts/aena-import-horizon.cjs 2>"$AIRSCAN_RUN_DIR/logs/worker-errors.log" | tee "$AIRSCAN_RUN_DIR/logs/worker.log"
printf 'AirScan run: %s\n' "$AIRSCAN_RUN_DIR"
