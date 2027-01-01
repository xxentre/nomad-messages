# Nomad Messages

A private chat app for your family or group, as a custom app for [Project NOMAD](https://www.projectnomad.us/). It runs on your own NOMAD server, so it needs **no internet**: messages show up on every phone, tablet and computer on your network within about a second.

## Quick install (ready-made image)

For an **Intel/AMD** Project NOMAD computer. Nothing to build: the script downloads the ready-made image, makes the data folder, and starts the automatic radio bridge (plug Meshtastic or MeshCore base radios in now or later; it finds them by itself). In a terminal on the NOMAD computer:

```bash
curl -fsSLO https://raw.githubusercontent.com/xxentre/nomad-messages/main/scripts/install.sh
less install.sh
sudo bash install.sh
```

`less` lets you read the script before running it (press **q** to leave). It asks no radio questions: it tells you which radios it found, then prints what to type into Project NOMAD's **Add App**:

| Field | Value |
|---|---|
| Docker Image | `ghcr.io/xxentre/nomad-messages:1.3.0` (the script prints the newest version) |
| Display name | Nomad Messages |
| Category | Productivity |
| Icon | Notes |
| Port Mapping | 8580 > 8580 |
| Volume Mounts | `/opt/project-nomad/storage/nomad-messages` : `/app` |

Then open `http://<your-server>:8580`. The first person you add becomes the Admin. To install a given version: `sudo bash install.sh 1.3.0`. To update later, run the script again (your messages are kept), then change the Docker Image in NOMAD to the new version. On an ARM computer (Raspberry Pi), use **Build it yourself** below.

The images: [`ghcr.io/xxentre/nomad-messages`](https://github.com/xxentre/nomad-messages/pkgs/container/nomad-messages) and [`ghcr.io/xxentre/nomad-mesh-bridge`](https://github.com/xxentre/nomad-messages/pkgs/container/nomad-mesh-bridge), built by GitHub Actions from each release's tagged code ([image.yml](.github/workflows/image.yml)).

## What it does

**Chats**
- An **Everyone** chat, **direct messages** and **group chats** (with a name, emoji or picture).
- **Pictures** (up to 6 per message, shrunk before sending), **emojis** with a built-in offline picker and `:shortcuts:`, **replies**, **reactions** inside the message bubble, **edit** and **delete**, **Seen by**, **"… is typing"**, and **search** across your messages.
- **Sounds:** choose a sound for each device and for each chat, and upload your own (**custom tones**, kept on the server with your profile).

**People and privacy**
- Each person signs in with their own **PIN** (stored scrambled). PINs can be turned off per person, or for everyone while Admins keep theirs.
- **Admins** manage people and settings. A setting decides whether Admins can read conversations they aren't in.
- **Simple view for children:** no switching person or signing out, no deleting, a time limit for editing, and an emoji limit. Their device stays theirs.
- **Devices** list: the server remembers each browser and phone that signs in, and whose it is.

**Radios (optional)**
- Meshtastic and MeshCore LoRa radios carry chats beyond Wi-Fi, each turned on by itself
- Match radios to people, direct messages to a person's radio, groups on a channel or to each member's radio
- Messages passed between the two networks when a chat uses both, and catch-up for radios that come back in range
- **MeshCore radio positions by asking** (1.3.0): the base radio privately asks linked MeshCore radios where they are, for the map (off until an Admin turns it on; each radio must allow it)
- **One automatic bridge** (1.3.0) for up to two base radios: plug in, swap or reflash radios without re-running anything

**Looking after it**
- **Export** a conversation (web page or text), **full backup and restore**, automatic nightly backups (5 kept to start), and optional automatic cleanup of old messages and pictures.
- Built-in **❓ Help** (works offline) and **ℹ️ About** with every version.
- Delete people who haven't used it in a set number of days (Admins are never deleted).

## What it works with

| | |
|---|---|
| **Project NOMAD** | Runs as a NOMAD custom app (Docker), port **8580**. Any NOMAD server with Docker; it uses only Python's standard library (`python:3.12-slim`), so it works on Intel/AMD and ARM. |
| **Browsers** | Firefox, Chrome, Safari and Edge on computers, phones and tablets. |
| **N-Messages for Android** *(optional, separate)* | The Android app: notifications with the app closed, Reply from the notification, and every chat kept on the phone for use away from home. Built on your NOMAD server and offered at `http://<server>:8580/android`. Its code isn't in this repository yet. |
| **N-Messages for Mac** *(optional, separate)* | A Mac app (Apple silicon, macOS 13+) that stays in the menu bar with notifications. Its code isn't in this repository yet. |
| **Meshtastic LoRa radios** *(optional)* | Plug a Meshtastic radio into the NOMAD server by USB and chats also travel over the radio mesh, so people out of Wi-Fi range can take part from the Meshtastic phone app with their own radio. The small helper **nomad-mesh-bridge** (in `mesh-bridge/`) passes the USB radio to Nomad Messages. Needs Meshtastic firmware 2.5 or newer for encrypted direct messages. |
| **MeshCore LoRa radios** *(optional, 1.2.0)* | The same with a **MeshCore** base radio (Companion USB firmware) and the MeshCore phone app, through the same automatic nomad-mesh-bridge (1.1.0: MeshCore on port 4404, Meshtastic on 4403). Use Meshtastic, MeshCore, both (two base radios: messages are passed between them) or neither. MeshCore radios can be asked for their position (1.3.0), if each radio allows telemetry and location for the base radio. |
| **Nomad Navigator** *(optional)* | Nomad Messages can share the radios' positions with [Nomad Navigator](https://github.com/xxentre/nomad-navigator) so they show on its map, protected by a key both apps share. Off until an Admin turns it on. |

**One program per radio:** a base radio can talk to only one program at a time. While Nomad Messages uses a radio, other tools (for example [MeshMonitor](https://github.com/Yeraze/meshmonitor), meshtasticd or another serial bridge) can't use the same one: give each its own radio, or take turns. The app's ❓ Help › *One program per radio* explains the options, and *Radio troubleshooting* lists what not to do.

Without a radio, or without the phone apps, everything works the same in the browser.

## Build it yourself

For any NOMAD computer, Intel/AMD or ARM:

1. Download the newest **nomad-messages-X.Y.Z.zip** from [Releases](https://github.com/xxentre/nomad-messages/releases).
2. Follow **nomad-messages-build-steps.md** (also inside the zip as **Nomad Messages - Install Directions.html**, with copy buttons). It covers a new install, updating, the optional radio, and cleaning up old versions.

The directions use `nomad1` as the server's name and `admin1` as the login; use your own.

## Versions

Versions follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`. Every version has a git tag (`v1.1.2`) and a GitHub Release with its zip. What changed in each version is in the directions (*Changes in X.Y.Z*). How a release is made: [RELEASING.md](RELEASING.md).

## Security

Nomad Messages is made for a home or camp network. **Don't expose port 8580 (or the bridge's ports 4403, 4404 and 4405) to the internet.** Report security problems privately: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) for Nomad Messages' own code. Bundled parts keep their own licenses: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
