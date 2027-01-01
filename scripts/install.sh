#!/usr/bin/env bash
# Nomad Messages: quick install with the ready-made image (Intel/AMD NOMAD computers).
#
#   sudo bash install.sh            install or update to the newest version
#   sudo bash install.sh 1.3.0      a given version
#
# What it does, in order (it asks before anything that changes an existing setup):
#   1. Checks this is an Intel/AMD (x86_64) computer with Docker and Project NOMAD.
#   2. Makes the data folder /opt/project-nomad/storage/nomad-messages (kept if it exists).
#   3. Downloads the ready-made image ghcr.io/xxentre/nomad-messages.
#   4. Starts the radio bridge (automatic): plug Meshtastic and/or MeshCore base radios in
#      now or any time later; it finds them by itself. Nothing to re-run after that.
#   5. Prints what to type into Project NOMAD's Add App form.
# It never deletes your messages or backups, and it's safe to run again.
#
# Settings (optional): RADIO=none (no bridge at all) · REPLACE=1 (replace an existing bridge
# without asking) · IGNORE="usb-FTDI_...,ttyUSB3" (USB devices the bridge must never touch).
# The 1.2.x way, one bridge per radio: BRIDGE_MODE=single with RADIO=meshtastic|meshcore|both
# (and MT_DEV=/dev/serial/by-id/... MC_DEV=...; IGNORE_OTHERS=1).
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

# ---------------------------------------------------------------- 4. radio bridge (automatic, 1.3.0)
MT_ON=no; MC_ON=no; FOUND_MT=""; FOUND_MC=""
warn() { printf '⚠️  %s\n' "$*"; }
if [ "$RADIO" = none ]; then
  step "4. Radio bridge"
  say "Skipped (RADIO=none). Everything works in the browser without a radio."
elif [ "${BRIDGE_MODE:-auto}" = auto ]; then
  step "4. Radio bridge (automatic)"
  say "One bridge looks after your LoRa base radios: plug them in now or any time later."
  say "It finds out which firmware each radio runs and uses port 4403 for Meshtastic and 4404 for MeshCore."
  BRIDGE_OK=yes
  if ! docker pull "$BRIDGE_IMAGE"; then
    warn "Couldn't download $BRIDGE_IMAGE. Skipping the radio bridge; run this again later to add it."
    BRIDGE_OK=no
  fi
  if [ "$BRIDGE_OK" = yes ]; then
    bv="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.version" }}' "$BRIDGE_IMAGE" 2>/dev/null || true)"
    case "$bv" in 1.0.*)
      warn "The bridge image is $bv, older than 1.1.0 (the automatic one). Skipping; run this again later,"
      warn "or use BRIDGE_MODE=single for the older way."
      BRIDGE_OK=no;;
    esac
  fi
  if [ "$BRIDGE_OK" = yes ]; then
    # other containers that may be holding a USB radio (only one program can use a radio)
    others=""
    for id in $(docker ps -q 2>/dev/null); do
      line="$(docker inspect --format '{{.Name}} {{.Config.Image}} {{range .HostConfig.Devices}}{{.PathOnHost}} {{end}}' "$id" 2>/dev/null || true)"
      case "$line" in /nomad-mesh-bridge\ *|/nomad-mesh-bridge-meshcore\ *) continue;; esac
      devs="${line#* * }"
      case "$line" in *meshtastic-serial-bridge*|*meshtasticd*|*ser2net*) others="$others ${line%% *}"; continue;; esac
      case "$devs" in *tty*|*serial*) others="$others ${line%% *}";; esac
    done
    others="$(echo "$others" | sed 's#/##g;s/^ *//')"
    if [ -n "$others" ]; then
      warn "Another container may be using a USB radio: $others"
      say "   Only one program can use a radio at a time. If it uses one of your base radios, stop it:"
      say "   sudo docker stop NAME  (the bridge locks each radio it uses, so the two can't mix)"
    fi
    # the old bridges (1.2.x: one per radio)
    old=""
    for n in nomad-mesh-bridge nomad-mesh-bridge-meshcore; do
      [ -n "$(docker ps -aq --filter "name=^${n}\$")" ] && old="$old $n"
    done
    old="${old# }"
    go=yes
    if [ -n "$old" ]; then
      say "You already have: $old"
      if [ -n "${REPLACE:-}" ] || yes_no "Replace it with the automatic bridge (the newest version)?"; then
        for n in $old; do docker rm -f "$n" >/dev/null && say "  removed $n"; done
      else
        go=no
        say "Kept your bridge as it is. (Run this again any time to switch.)"
      fi
    fi
    if [ "$go" = yes ]; then
      # /dev is shared read-only, and only USB serial devices (ttyUSB 188, ttyACM 166) are allowed. Not privileged.
      if docker run -d --name nomad-mesh-bridge --restart unless-stopped \
          -v /dev:/dev:ro --device-cgroup-rule 'c 188:* rmw' --device-cgroup-rule 'c 166:* rmw' \
          -e MODE=auto ${IGNORE:+-e IGNORE="$IGNORE"} \
          -p 4403:4403 -p 4404:4404 -p 4405:4405 "$BRIDGE_IMAGE" >/dev/null; then
        say "✓ Started nomad-mesh-bridge (automatic)"
        sleep "${FIND_WAIT:-6}"
        logs="$(docker logs nomad-mesh-bridge 2>&1 || true)"
        FOUND_MT="$(printf '%s\n' "$logs" | grep -o 'Meshtastic radio on [^ ]*' | tail -1 || true)"
        FOUND_MC="$(printf '%s\n' "$logs" | grep -o 'MeshCore radio on [^ ]*' | tail -1 || true)"
        [ -n "$FOUND_MT" ] && { say "✓ Found: $FOUND_MT (port 4403)"; MT_ON=yes; }
        [ -n "$FOUND_MC" ] && { say "✓ Found: $FOUND_MC (port 4404)"; MC_ON=yes; }
        if [ -z "$FOUND_MT$FOUND_MC" ]; then
          say "No radio found yet. Plug one in any time (a data cable, not charge-only): nothing to re-run."
        fi
        printf '%s\n' "$logs" | grep -q "didn't answer as a" && say "(Other USB devices that aren't radios are left alone. See sudo docker logs nomad-mesh-bridge.)"
      else
        warn "Couldn't start the bridge (is port 4403, 4404 or 4405 in use?). Check: sudo docker ps"
      fi
    fi
  fi
  say ""
  say "One program per radio: while Nomad Messages uses a radio, no other program (for example"
  say "MeshMonitor) can use the same one. See ❓ Help › One program per radio."
else
# ---------------------------------------------------------------- 4. radio (optional)
step "4. Radio bridge (BRIDGE_MODE=single: one bridge per radio, the 1.2.x way)"
if [ -z "$RADIO" ]; then
  say "Is a LoRa base radio plugged into this computer by USB? Which firmware is on it?"
  say "  0) No radio (you can run this again later)"
  say "  1) Meshtastic firmware"
  say "  2) MeshCore firmware (Companion USB)"
  say "  3) Both: one Meshtastic radio and one MeshCore radio"
  say "Choose the firmware that's on the radio: a MeshCore radio set up as Meshtastic won't answer."
  ask "Choose 0-3 [0]:" 0
  case "$REPLY" in 1) RADIO=meshtastic;; 2) RADIO=meshcore;; 3) RADIO=both;; *) RADIO=none;; esac
fi
case "$RADIO" in none|meshtastic|meshcore|both) ;; *) die "RADIO must be none, meshtastic, meshcore or both";; esac

# The radios, by their permanent names. Some USB chips have no serial number (for example the
# CH340, usb-1a86_USB_Serial-...): two of them would share one name, so then we use the USB
# socket each one is plugged into (/dev/serial/by-path) instead.
BYPATH="${SERIAL_PATH_DIR:-$(dirname "$SERIAL")/by-path}"
radios=(); paths=()
if [ -d "$SERIAL" ]; then
  for f in "$SERIAL"/*; do [ -e "$f" ] && radios+=("$f"); done
fi
if [ -d "$BYPATH" ]; then
  for f in "$BYPATH"/*; do [ -e "$f" ] && paths+=("$f"); done
fi
BY_SOCKET=no
if [ ${#paths[@]} -gt ${#radios[@]} ]; then
  BY_SOCKET=yes
  radios=("${paths[@]}")
  say "Two or more radios have the same name (their USB chips have no serial number), so each one"
  say "is named by the USB socket it's plugged into. Keep each radio in the same socket from now on."
fi

label_of() {  # a readable label for a radio path
  local f="$1" real
  real="$(readlink -f "$f" 2>/dev/null || echo "$f")"
  if [ "$BY_SOCKET" = yes ]; then printf 'USB socket %s (%s)' "$(basename "$f" | sed -n 's/.*-usb-\([^:]*:[^:]*\).*/\1/p')" "$(basename "$real")"
  else printf '%s (%s)' "$(basename "$f")" "$(basename "$real")"; fi
}

pick_radio() {  # pick_radio "Meshtastic" taken  → path in $PICKED
  local label="$1" taken="${2:-}" choices=() f i
  for f in "${radios[@]}"; do [ "$f" != "$taken" ] && choices+=("$f"); done
  [ ${#choices[@]} -gt 0 ] || die "No USB radio found in $SERIAL for $label.
   Plug it in (a data cable, not charge-only; not through an unpowered hub), wait a few seconds,
   and run this again."
  if [ ${#choices[@]} -eq 1 ]; then
    PICKED="${choices[0]}"
    say "$label radio: $(label_of "$PICKED")"
    return
  fi
  say "Which one is the $label radio?"
  i=1; for f in "${choices[@]}"; do say "  $i) $(label_of "$f")"; i=$((i+1)); done
  ask "Choose 1-${#choices[@]}:" ""
  [[ "$REPLY" =~ ^[0-9]+$ ]] && [ "$REPLY" -ge 1 ] && [ "$REPLY" -le ${#choices[@]} ] || die "No radio chosen; nothing was changed. Run it again to choose."
  PICKED="${choices[$((REPLY-1))]}"
}

others_using() {  # others_using device  → running containers (not our bridges) that use this radio
  local dev="$1" real id line found=""
  real="$(readlink -f "$dev" 2>/dev/null || echo "$dev")"
  for id in $(docker ps -q 2>/dev/null); do
    line="$(docker inspect --format '{{.Name}} {{.Config.Image}} {{range .HostConfig.Devices}}{{.PathOnHost}} {{end}}' "$id" 2>/dev/null || true)"
    case "$line" in /nomad-mesh-bridge\ *|/nomad-mesh-bridge-meshcore\ *) continue;; esac
    for d in ${line#* * }; do
      if [ "$(readlink -f "$d" 2>/dev/null || echo "$d")" = "$real" ]; then found="$found ${line%% *}"; break; fi
    done
    case "$line" in *meshtastic-serial-bridge*|*meshtasticd*|*ser2net*) case "$found" in *"${line%% *}"*) ;; *) found="$found ${line%% *}";; esac;; esac
  done
  echo "$found" | sed 's#/##g;s/^ *//'
}

NEW_BRIDGE=yes
start_bridge() {  # start_bridge name device hostport fallback
  local name="$1" dev="$2" port="$3" fallback="$4" other
  other="$(others_using "$dev")"
  if [ -n "$other" ]; then
    say "⚠️  Another container may already be using a radio: $other"
    say "   Only one program can use a radio at a time (they knock each other off and messages get lost)."
    say "   Stop it first, for example:  sudo docker stop $other"
    if [ -z "${IGNORE_OTHERS:-}" ] && ! yes_no "Start $name anyway?"; then
      die "Nothing was changed for $name. Stop the other container, then run this again."
    fi
  fi
  if [ -n "$(docker ps -aq --filter "name=^${name}\$")" ]; then
    if [ -n "${REPLACE:-}" ] || yes_no "A bridge called $name already exists. Replace it with this one?"; then
      docker rm -f "$name" >/dev/null
    else
      say "Kept the existing $name."
      return
    fi
  fi
  if [ "$NEW_BRIDGE" = yes ]; then
    # 1.0.2: follow the radio by its permanent name, so it reconnects after a reset by itself.
    # /dev is shared read-only and only USB serial devices (ttyUSB 188, ttyACM 166) are allowed. Not privileged.
    docker run -d --name "$name" --restart unless-stopped \
      -v /dev:/dev:ro --device-cgroup-rule 'c 188:* rmw' --device-cgroup-rule 'c 166:* rmw' \
      -e DEVICE="$dev" ${fallback:+-e DEVICE_FALLBACK=auto} \
      -p "$port:4403" "$BRIDGE_IMAGE" >/dev/null
  else
    docker run -d --name "$name" --restart unless-stopped \
      --device "$dev:/dev/meshradio" -p "$port:4403" "$BRIDGE_IMAGE" >/dev/null
  fi
  say "✓ Started $name (port $port) for $(label_of "$dev")"
}

MT_ON=no; MC_ON=no
if [ "$RADIO" != none ]; then
  docker pull "$BRIDGE_IMAGE" || die "Couldn't download $BRIDGE_IMAGE."
  bv="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.version" }}' "$BRIDGE_IMAGE" 2>/dev/null || true)"
  case "$bv" in 1.0.0|1.0.1) NEW_BRIDGE=no; say "(bridge $bv: using the older way of passing the radio)";; esac
  FB=""; if [ "$RADIO" != both ] && [ ${#radios[@]} -le 1 ] && [ "$BY_SOCKET" = no ]; then FB=yes; fi
  if [ "$RADIO" = meshtastic ] || [ "$RADIO" = both ]; then
    if [ -n "${MT_DEV:-}" ]; then PICKED="$MT_DEV"; else pick_radio Meshtastic; fi
    [ -e "$PICKED" ] || die "Not found: $PICKED"
    MT="$PICKED"; start_bridge nomad-mesh-bridge "$MT" 4403 "$FB"; MT_ON=yes
  fi
  if [ "$RADIO" = meshcore ] || [ "$RADIO" = both ]; then
    if [ -n "${MC_DEV:-}" ]; then PICKED="$MC_DEV"; else pick_radio MeshCore "${MT:-}"; fi
    [ -e "$PICKED" ] || die "Not found: $PICKED"
    [ "$PICKED" != "${MT:-}" ] || die "Meshtastic and MeshCore need two different radios."
    start_bridge nomad-mesh-bridge-meshcore "$PICKED" 4404 "$FB"; MC_ON=yes
  fi
  sleep 3
  for n in nomad-mesh-bridge nomad-mesh-bridge-meshcore; do
    if [ -n "$(docker ps -q --filter "name=^${n}\$")" ]; then
      docker logs "$n" 2>&1 | grep -q "radio open" && say "✓ $n: radio open" || say "… $n is starting (check later: sudo docker logs $n)"
    fi
  done
  say ""
  say "One program per radio: while Nomad Messages uses a radio, no other program (for example"
  say "MeshMonitor) can use the same one. To use MeshMonitor too, give it its own radio, or untick"
  say "that radio in Nomad Messages (⚙ › 📡 Radios) while MeshMonitor uses it, at the port above."
  say "See ❓ Help › One program per radio, and › Radio troubleshooting."
else
  say "No radio. Everything works in the browser without one."
fi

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
  [ "${BRIDGE_MODE:-auto}" = auto ] && say "   (The top of that page shows what the bridge found, with a Turn on button.)"
fi
say ""
say "Keep ports 8580, 4403, 4404 and 4405 on your own network: don't forward them to the internet."
say "Done. ❓ Help inside the app explains everything else."
