#!/usr/bin/env bash
# Nomad Messages: quick install with the ready-made image (Intel/AMD NOMAD computers).
#
#   sudo bash install.sh            install or update to the newest version
#   sudo bash install.sh 1.2.1      a given version
#
# What it does, in order (it asks before anything that changes an existing setup):
#   1. Checks this is an Intel/AMD (x86_64) computer with Docker and Project NOMAD.
#   2. Makes the data folder /opt/project-nomad/storage/nomad-messages (kept if it exists).
#   3. Downloads the ready-made image ghcr.io/xxentre/nomad-messages.
#   4. Optional: sets up a radio bridge for a USB Meshtastic and/or MeshCore base radio.
#   5. Prints what to type into Project NOMAD's Add App form.
# It never deletes your messages or backups, and it's safe to run again.
#
# Without questions (for example over a script): RADIO=none|meshtastic|meshcore|both,
# and MT_DEV=/dev/serial/by-id/... MC_DEV=/dev/serial/by-id/... for the radios.
set -euo pipefail

OWNER="${OWNER:-xxentre}"
VERSION="${1:-latest}"
APP_IMAGE="ghcr.io/$OWNER/nomad-messages:$VERSION"
BRIDGE_IMAGE="ghcr.io/$OWNER/nomad-mesh-bridge:${BRIDGE_VERSION:-latest}"
NOMAD="${NOMAD_DIR:-/opt/project-nomad}"
DATA="$NOMAD/storage/nomad-messages"
SERIAL="${SERIAL_DIR:-/dev/serial/by-id}"
RADIO="${RADIO:-}"

say()  { printf '%s\n' "$*"; }
step() { printf '\n== %s\n' "$*"; }
die()  { printf '\n❌ %s\n' "$*" >&2; exit 1; }
ask()  {  # ask "question" default  → answer in $REPLY
  local q="$1" d="${2:-}"
  if [ -t 0 ]; then read -r -p "$q " REPLY || REPLY=""; else REPLY=""; fi
  REPLY="${REPLY:-$d}"
}
yes_no() { ask "$1 [y/N]" n; case "$REPLY" in [Yy]*) return 0;; *) return 1;; esac; }

say "Nomad Messages quick install"
say "Image: $APP_IMAGE"

# ---------------------------------------------------------------- 1. checks
step "1. Checking this computer"
[ "$(id -u)" = 0 ] || die "Please run it with sudo:  sudo bash install.sh"
echo "$VERSION" | grep -Eq '^(latest|[0-9]+\.[0-9]+\.[0-9]+)$' || die "Not a version like 1.2.1: $VERSION"
arch="$(uname -m)"
case "$arch" in
  x86_64|amd64) say "✓ Intel/AMD ($arch)";;
  *) die "The ready-made image is for Intel/AMD computers; this one is $arch.
   Build it yourself from the zip instead (see the README, \"Build it yourself\")." ;;
esac
command -v docker >/dev/null 2>&1 || die "Docker isn't installed. Install Project NOMAD first: https://www.projectnomad.us/"
docker info >/dev/null 2>&1 || die "Docker isn't running (try: sudo systemctl start docker)."
say "✓ Docker"
[ -d "$NOMAD" ] || die "Project NOMAD wasn't found at $NOMAD. Install Project NOMAD first."
say "✓ Project NOMAD ($NOMAD)"

# ---------------------------------------------------------------- 2. data folder
step "2. Data folder"
if [ -d "$DATA" ]; then
  say "✓ $DATA already exists: your messages and backups are kept."
else
  mkdir -p "$DATA"
  say "✓ Made $DATA"
fi

# ---------------------------------------------------------------- 3. image
step "3. Downloading the app"
docker pull "$APP_IMAGE" || die "Couldn't download $APP_IMAGE. Check the internet connection and the version number."
if [ "$VERSION" = latest ]; then
  # Use the real version number, so Project NOMAD stays on a fixed version.
  v="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.version" }}' "$APP_IMAGE" 2>/dev/null || true)"
  if echo "$v" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
    VERSION="$v"; APP_IMAGE="ghcr.io/$OWNER/nomad-messages:$VERSION"
    docker pull -q "$APP_IMAGE" >/dev/null || die "Couldn't download $APP_IMAGE."
  fi
fi
say "✓ $APP_IMAGE"

# ---------------------------------------------------------------- 4. radio (optional)
step "4. Radio (optional)"
if [ -z "$RADIO" ]; then
  say "Is a LoRa base radio plugged into this computer by USB?"
  say "  0) No radio (you can run this again later)"
  say "  1) Meshtastic"
  say "  2) MeshCore (Companion USB firmware)"
  say "  3) Both (two radios)"
  ask "Choose 0-3 [0]:" 0
  case "$REPLY" in 1) RADIO=meshtastic;; 2) RADIO=meshcore;; 3) RADIO=both;; *) RADIO=none;; esac
fi
case "$RADIO" in none|meshtastic|meshcore|both) ;; *) die "RADIO must be none, meshtastic, meshcore or both";; esac

radios=()
if [ -d "$SERIAL" ]; then
  for f in "$SERIAL"/*; do [ -e "$f" ] && radios+=("$f"); done
fi

pick_radio() {  # pick_radio "Meshtastic" taken  → path in $PICKED
  local label="$1" taken="${2:-}" choices=() f i
  for f in "${radios[@]}"; do [ "$f" != "$taken" ] && choices+=("$f"); done
  [ ${#choices[@]} -gt 0 ] || die "No USB radio found in $SERIAL for $label.
   Plug it in (a data cable, not charge-only), wait a few seconds, and run this again."
  if [ ${#choices[@]} -eq 1 ]; then
    PICKED="${choices[0]}"
    say "$label radio: $PICKED"
    return
  fi
  say "Which one is the $label radio?"
  i=1; for f in "${choices[@]}"; do say "  $i) $(basename "$f")"; i=$((i+1)); done
  ask "Choose 1-${#choices[@]}:" ""
  [[ "$REPLY" =~ ^[0-9]+$ ]] && [ "$REPLY" -ge 1 ] && [ "$REPLY" -le ${#choices[@]} ] || die "No radio chosen; nothing was changed. Run it again to choose."
  PICKED="${choices[$((REPLY-1))]}"
}

start_bridge() {  # start_bridge name device hostport
  local name="$1" dev="$2" port="$3"
  if [ -n "$(docker ps -aq --filter "name=^${name}\$")" ]; then
    if [ -n "${REPLACE:-}" ] || yes_no "A bridge called $name already exists. Replace it with this one?"; then
      docker rm -f "$name" >/dev/null
    else
      say "Kept the existing $name."
      return
    fi
  fi
  docker run -d --name "$name" --restart unless-stopped \
    --device "$dev:/dev/meshradio" -p "$port:4403" "$BRIDGE_IMAGE" >/dev/null
  say "✓ Started $name (port $port) for $(basename "$dev")"
}

MT_ON=no; MC_ON=no
if [ "$RADIO" != none ]; then
  docker pull "$BRIDGE_IMAGE" || die "Couldn't download $BRIDGE_IMAGE."
  if [ "$RADIO" = meshtastic ] || [ "$RADIO" = both ]; then
    if [ -n "${MT_DEV:-}" ]; then PICKED="$MT_DEV"; else pick_radio Meshtastic; fi
    [ -e "$PICKED" ] || die "Not found: $PICKED"
    MT="$PICKED"; start_bridge nomad-mesh-bridge "$MT" 4403; MT_ON=yes
  fi
  if [ "$RADIO" = meshcore ] || [ "$RADIO" = both ]; then
    if [ -n "${MC_DEV:-}" ]; then PICKED="$MC_DEV"; else pick_radio MeshCore "${MT:-}"; fi
    [ -e "$PICKED" ] || die "Not found: $PICKED"
    [ "$PICKED" != "${MT:-}" ] || die "Meshtastic and MeshCore need two different radios."
    start_bridge nomad-mesh-bridge-meshcore "$PICKED" 4404; MC_ON=yes
  fi
  sleep 3
  for n in nomad-mesh-bridge nomad-mesh-bridge-meshcore; do
    if [ -n "$(docker ps -q --filter "name=^${n}\$")" ]; then
      docker logs "$n" 2>&1 | grep -q "radio open" && say "✓ $n: radio open" || say "… $n is starting (check later: sudo docker logs $n)"
    fi
  done
else
  say "No radio. Everything works in the browser without one."
fi

# ---------------------------------------------------------------- 5. what to type in NOMAD
step "5. Add it to Project NOMAD"
say "Open Project NOMAD in your browser, choose Add App (or edit Nomad Messages if it's"
say "already there), and fill in:"
say ""
say "   Docker Image : $APP_IMAGE"
say "   Display name : Nomad Messages"
say "   Category     : Productivity"
say "   Icon         : Notes"
say "   Port Mapping : 8580 > 8580"
say "   Volume Mount : $DATA : /app"
say ""
say "Then open http://$(hostname):8580 . The first person you add becomes the Admin."
if [ "$MT_ON" = yes ] || [ "$MC_ON" = yes ]; then
  say ""
  say "Radio: as an Admin, open ⚙ › 📡 Radios and turn on:"
  [ "$MT_ON" = yes ] && say "   • Meshtastic  (host auto, port 4403)"
  [ "$MC_ON" = yes ] && say "   • MeshCore    (host auto, port 4404)"
fi
say ""
say "Keep ports 8580, 4403 and 4404 on your own network: don't forward them to the internet."
say "Done. ❓ Help inside the app explains everything else."
