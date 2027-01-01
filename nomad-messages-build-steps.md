# Nomad Messages 1.3.0: Build and Install on nomad1

Nomad Messages is a private chat app for your family or group. It runs on nomad1, so it needs no internet. Messages show up on every device on your network within about a second.

You can send text, **pictures** (up to 6 per message) and **emojis**. There is an **Everyone** chat with all people in it, plus **direct messages** between two people and **group chats**. You can also reply, react with an emoji, edit or delete a message, see who has read it, and search.

**New in 1.3.0, with nomad-mesh-bridge 1.1.0: MeshCore positions, and plug-and-play radios.**
- **MeshCore radios can be asked for their position.** MeshCore radios don't send their position by themselves (an Advert with a location only reaches radios in direct range, when its owner sends one, and anyone nearby can read it). Now the base radio can **ask** each linked MeshCore radio where it is, every 15 minutes to start: privately, along the route to that radio, with nothing to press in the field. Positions (with height) show in ⚙ › 📡 Radios and on **Nomad Navigator's** map. **Off until an Admin turns it on**; each person can turn it off for their radio; and each radio must allow it in its MeshCore app (**Step 10B-10** has the checklist). **📍 Locate now** (Admins) and **📍 Check my radio** (everyone) ask once, right away, and say in plain words which setting is missing.
- **One automatic bridge for both networks.** nomad-mesh-bridge 1.1.0 finds your base radios by itself: plug one in (any USB socket, any time) and it finds out whether it runs Meshtastic or MeshCore and puts it on port **4403** (Meshtastic) or **4404** (MeshCore). Unplugging, swapping or reflashing a radio needs nothing to be re-run. ⚙ › 📡 Radios shows what it found, with a **Turn on** button. It replaces the one or two bridges from 1.2.x (**Step 10i**).
- **The quick-install script** no longer asks about radios and never stops before showing the Add App values.
- **Help:** new topics **MeshCore radio positions (asking)** and **Plugging in, swapping and reflashing radios**; seven radio topics updated.

See **Changes in 1.3.0** below.

**In 1.2.2, with nomad-mesh-bridge 1.0.2: radios that stay connected.** A tester's MeshCore radio kept dropping after a minute or two. The cause: the bridge lets one program use a radio at a time, and each new connection knocked the old one off, so two programs (Nomad Messages and MeshMonitor) took turns every minute. Now:
- **The program using a radio keeps it.** Another one is turned away with a clear message (⚙ › 📡 Radios says **Another program is using this radio**) until the first has been quiet for about 5½ minutes.
- **The bridge follows the radio by its permanent name**, so it reconnects by itself when the radio resets, even if it comes back under a new name like `ttyACM0`.
- **🔌 Test** no longer knocks off the live connection.
- If the radio doesn't answer, Nomad Messages says it may be set up in the wrong box (a MeshCore radio as Meshtastic, or the other way round).
- **New Help topics:** **One program per radio** (with ways to use MeshMonitor too), **Two base radios at once**, and **Radio troubleshooting**, with a "don't do this" list (also below as **Radios: don't do this**).


**In 1.2.1: security hardening.** GitHub's code scanning (CodeQL) flagged 13 places where a name sent by a browser reached a file path or a download header. Each was already checked, so none was a real hole, but 1.2.1 now takes those names only from nomad1's own lists and adds a length limit to one slow pattern, so the alerts close. Nothing else changes: same screens, same data, same radios. See **Changes in 1.2.1** below.

**In 1.2.0: MeshCore radios, alongside Meshtastic.** Nomad Messages can now use a **MeshCore** base radio as well as (or instead of) a **Meshtastic** one. ⚙ › 📡 Radios › Meshtastic is now **⚙ › 📡 Radios**, with a **Meshtastic** box and a **MeshCore** box, each with its own **Use this radio** tick box: use one, both or neither. Your Meshtastic setup carries over as it is. When a chat uses both networks, a message from a radio on one is **passed on to the other**. New **🔁 Catch-up** (off to start) sends a radio that comes back in range the messages it missed. Help has 5 new topics. See **Step 10B (MeshCore)**, **Step 10C (Catch-up)** and **Changes in 1.2.0** below. The bridge doesn't change (it stays 1.0.1), and MeshCore uses a second copy of it.

**In 1.1.2: your radios on Nomad Navigator's map.** Nomad Messages now keeps the position reports your Meshtastic radios send, and can share them with **Nomad Navigator** (port 8590), protected by a key you paste in both apps. **⚙ › 📡 Radios › Meshtastic › Radios** gets a **Position** column, and the new box **🧭 Share radio positions with Nomad Navigator** turns sharing on. Nothing is shared until an Admin turns it on. See **Step 10j** and **Changes in 1.1.2** below. The bridge doesn't change (it stays 1.0.1).

**In 1.1.1** (three changes; see **Changes in 1.1.1** below):
- **Group replies from a radio reach everyone's radio.** In a group set to "Send to each member's own radio", a reply someone sends from their radio is passed on to every other member's radio as `[Camping] Dad: …`, each one encrypted for that radio only. Everyone in the group sees every reply, in the app or on their radio.
- **New setting: "Admins can read all conversations"** (⚙ › 🔑 Sign-in, on to start). Turned off, Admins don't see direct messages or groups they aren't in at all. Changing it needs the Admin PIN, and the sign-in screen and ℹ️ About always say which way it's set. It's a rule in the app, not encryption.
- **nomad-mesh-bridge 1.0.1** only lets Docker apps on nomad1 (Nomad Messages) use the base radio. Other computers on your network are turned away. If you set up the radio with 1.1.0, update the bridge too (**Step 10i**).

**In 1.1.0: Meshtastic LoRa radios (optional).** Plug a Meshtastic radio into nomad1 by USB, and people out of Wi-Fi range can still talk in the same chats, using the Meshtastic app on their phone with their own radio (for example your SenseCAP T1000-E radios). Everyone can go over the radio's channel, direct messages go to the person's own radio, and a group can use its own channel or each member's radio. Each radio can be matched to a person, so it shows their name and picture. **Nothing changes until an Admin turns it on**, and without a radio everything works as before. A small helper, **nomad-mesh-bridge**, passes the USB radio to Nomad Messages (Nomad's app form can't hand a USB device to an app). See **Step 10**, **Meshtastic (LoRa radio)** and **Changes in 1.1.0** below.

**In 1.0.7:** fixes **N-Messages (Android and Mac) checking nomad1 many times a second after anyone typed**, which made the chat list, + New and the name button stop responding. Build **N-Messages for Android 1.0.6** and **N-Messages for Mac 1.0.1** too (they carry this page). See **Changes in 1.0.7** below.

**In 1.0.6:** a **web-only install** (no Android app built) no longer mentions Android anywhere; it all appears by itself once N-Messages is built. The page is also shared with **N-Messages for Mac** again. See **Changes in 1.0.6** below.

**In 1.0.5:** **know when someone reacts to your message**: the chat's sound plays and a note says who reacted (and N-Messages shows a notification, even when it's closed). Each device can turn it off. See **Changes in 1.0.5** below.

**In 1.0.4:** **reactions sit inside the message bubble**, right under the words, on the same line as the time. See **Changes in 1.0.4** below.

**In 1.0.3:** **Simple view for children** (no Switch person or Sign out, no deleting, a time limit for editing, and an emoji limit), **devices remembered on nomad1** (a child's device stays theirs, even after N-Messages is reinstalled), an Admin **📱 Devices** list, and **tooltips** on buttons and settings. See **Changes in 1.0.3** below.

**In 1.0.2:** **❓ Help** with searchable topics, **ℹ️ About** with every version, **custom tones** (upload your own sounds, one default sound per device plus a sound for each chat), a **Get N-Messages** download link and button for everyone with a **QR code** on computers, and a **change log** box. It also gets N-Messages **1.0.1** ready (custom notification sounds), built separately with `n-messages-1.0.1.zip`. See **Changes in 1.0.2** below.

Every person has their own **PIN**. Each person has a **"No PIN for this person"** checkbox, and an Admin can **turn off PINs for everyone** while still **keeping the Admin PIN on**. To start, **Admins can read all conversations**; an Admin can turn that off (see **Who sees what**). Everyone else sees only the conversations they are in.

## App info for Nomad
| Field | Value |
|---|---|
| Docker Image | `local/nomad-messages:1.3.0` |
| Display name | `Nomad Messages` |
| Category | `Productivity` |
| Icon | `Notes` |
| Port Mapping | `8580 > 8580` |
| Volume Mount | `/opt/project-nomad/storage/nomad-messages : /app` |

**What's in the zip** (folder `nomad-messages`):
- `Dockerfile` (8 lines).
- `server.py`, which is the whole server in one file. It uses only Python's built-in library, so there is no `pip install`.
- `public/`, which holds the web page: `index.html`, `app.js`, `app.css`, `emoji.js` (the built-in emoji list, so emojis work offline), `help.js` (the Help topics, so Help works offline), `qr.js` (makes the QR code on nomad1, no internet needed; the free MIT-licensed qrcode-generator library) and `favicon.svg`.
- `mesh-bridge/` (new in 1.1.0): `bridge.py` and its `Dockerfile` (6 lines) for **nomad-mesh-bridge**, the helper for a USB base radio (Meshtastic or MeshCore: it only passes bytes along). Built only if you use a radio (Step 10). It is **not** added to Project NOMAD.
- The files for GitHub (new in 1.2.0): `README.md`, `LICENSE`, `SECURITY.md`, `THIRD-PARTY-NOTICES.md`, `RELEASING.md`, `.gitignore`, `.gitattributes`, `scripts/check-version.sh` and `.github/`. They're only for the public repository; nomad1 doesn't use them, and Step 1 copies them along harmlessly.
- The **ready-made image** files (new in 1.2.1, optional): `.github/workflows/image.yml` (GitHub builds the images) and `scripts/install.sh` (the quick install). See **Ready-made image and quick install** below. Building it yourself, as in these steps, works exactly as before.
- These directions twice: as `nomad-messages-build-steps.md`, and as **Nomad Messages - Install Directions.html**. Double-click the HTML file, then use the Copy buttons.

**The same steps work for a new install and for updating from any earlier version (1.0.0 to 1.2.2).** Your people, PINs, conversations, messages, pictures, settings and backups all carry over. **When updating, skip Step 4 and Step 8, and in Step 7 edit the existing app instead of adding it.** Step 10 (the radios) is optional, any time later. **Updating from 1.1.2 with a Meshtastic radio:** nothing to redo; your radio settings move into the Meshtastic box.

These files are too big to paste with nano, so copy them with `scp` (Step 1), like you did for Recipe Box and Nomad Docs.

**One download:** the build uses the `python:3.12-slim` base image. If you already built Checklist, Multi Timer or the Herb app on nomad1, it's already there and no internet is needed. Otherwise the first build downloads it once (about 45 MB).

You need two Terminal tabs on the Mac:
- **Mac tab:** a normal Terminal tab (**Cmd+T**).
- **SSH tab:** a tab logged in to nomad1 (`ssh admin1@nomad1`).

---

## Step 1: Unzip and copy to nomad1 (Mac tab)
Download **nomad-messages-1.3.0.zip** from the chat into Downloads. Then run these in the Mac tab, and enter the admin1 password when asked:
```bash
cd ~/Downloads
rm -rf nm130
unzip -q nomad-messages-1.3.0.zip -d nm130
scp -r nm130/nomad-messages admin1@nomad1:~/
```
Every file should reach **100%**. If you have an older version in `~/nomad-messages` on nomad1, this replaces those files.

## Step 2: Log in to nomad1 (SSH tab)
```bash
ssh admin1@nomad1
```

## Step 3: Check the files (SSH tab)
```bash
cd ~/nomad-messages
wc -c Dockerfile server.py public/app.js public/app.css public/emoji.js public/help.js public/qr.js public/index.html mesh-bridge/bridge.py mesh-bridge/Dockerfile
grep -o 'APP_VERSION = "1.3.0"' server.py
```
You should see these sizes:

| File | Bytes |
|---|---|
| `Dockerfile` | 213 |
| `server.py` | 193179 |
| `public/app.js` | 233120 |
| `public/app.css` | 23726 |
| `public/emoji.js` | 173182 |
| `public/help.js` | 49262 |
| `public/qr.js` | 56694 |
| `public/index.html` | 498 |
| `mesh-bridge/bridge.py` | 27466 |
| `mesh-bridge/Dockerfile` | 190 |

The last line should be `APP_VERSION = "1.3.0"`. If anything is different, run Step 1 again.

## Step 4: Make the data folder (SSH tab, new install only)
```bash
sudo mkdir -p /opt/project-nomad/storage/nomad-messages
sudo ls -ld /opt/project-nomad/storage/nomad-messages
```

## Step 5: Build the image (SSH tab)
```bash
cd ~/nomad-messages
sudo docker build -t local/nomad-messages:1.3.0 .
```
Wait for `naming to docker.io/local/nomad-messages:1.3.0` (or `Successfully tagged local/nomad-messages:1.3.0`).

## Step 6 (optional): Quick test (SSH tab)
If Nomad Messages is already running in Nomad, stop it first, because the test uses the same port.
```bash
sudo docker run --rm -p 8580:8580 -v /opt/project-nomad/storage/nomad-messages:/app local/nomad-messages:1.3.0
```
You should see `Nomad Messages 1.3.0 listening on port 8580 (data in /app)`. Open **http://nomad1:8580** in Firefox. The tab should say **Nomad Messages**. Press **Ctrl+C** in the SSH tab to stop the test.

## Step 7: Add or update the app in Project NOMAD (Firefox)
1. Open **http://nomad1:8080**.
2. **New install:** open the custom app / Add App form. **Updating:** edit **Nomad Messages** and change only the Docker Image to `local/nomad-messages:1.3.0`.
3. Enter the values below. Each one can be copied.

**Docker Image:**
```
local/nomad-messages:1.3.0
```
**Display name:**
```
Nomad Messages
```
**Category:**
```
Productivity
```
**Icon:** Notes

**Port Mapping:** the host and container port are both
```
8580
```
**Volume Mount**, host path:
```
/opt/project-nomad/storage/nomad-messages
```
container path:
```
/app
```
4. Save, then start (or restart) the app. The Nomad tab shows **Nomad Messages**.

## Step 8: First start, which makes you the Admin (new install only)
1. Open **http://nomad1:8580**. The first visit shows **Set up Nomad Messages**.
2. Type your name, pick a color, and type a PIN of 4 to 8 digits twice. Then click **Create and sign in**. **This first person is the Admin (⭐).**
3. Open **⚙ › 👥 People › + Add person** for each person. Give each one a name and a color. You can:
   - tick **⭐ Admin** for another adult who should manage things,
   - tick **No PIN for this person** if they should sign in just by tapping their name,
   - give a **starting PIN** (they must change it at their first sign-in), or leave it empty so **they choose their own PIN the first time they sign in**.

## Step 9: Each device
1. Open **http://nomad1:8580** and bookmark it. After an update, press **Cmd+Shift+R** (Mac) or **Ctrl+Shift+R** (Windows) once to load the new version. The bottom of ⚙ Settings should say **Nomad Messages 1.3.0**.
2. **Who's using this device?** Tap your name (and type your PIN if it asks). That browser stays signed in as you until you choose **Switch person** or **Sign out** from your name button (top right).
3. Click anywhere on the page once so the browser allows message sounds. If you see the yellow **"Click anywhere to turn on message sounds"** bar, click it.

## Step 10 (optional): Radios (Meshtastic and/or MeshCore)
Skip this if you don't have a radio yet. Nomad Messages works the same without one, and you can do this step any time later.

**Which one?** Meshtastic and MeshCore run on the same radios (like your T1000-Es) but **can't talk to each other**, and **each radio runs one of them at a time** (you choose by flashing its firmware). Everyone you want to reach needs the same one. You can use:
- **Meshtastic only:** Step 10A (what you set up with 1.1.x).
- **MeshCore only:** Step 10B.
- **Both:** Step 10A **and** 10B, with **two base radios**.

**One bridge for both (1.3.0).** nomad-mesh-bridge 1.1.0 runs once (Steps 10c and 10d) and looks after up to two base radios: plug a radio in any time, in any USB socket, and it finds out which firmware it runs and puts it on the right port: **Meshtastic 4403**, **MeshCore 4404**. Swapping, unplugging or reflashing a radio needs nothing to be re-run. **Set up with 1.2.x (one bridge per radio)?** Do **Step 10i** to switch.

❓ Help › **⚖️ Meshtastic or MeshCore?** compares them, and **🔌 Plugging in, swapping and reflashing radios** explains the bridge. **Step 10C** (Catch-up) works with either.

## Step 10A (optional): Meshtastic radio

**What you need:** a Meshtastic radio for nomad1 (the **base radio**, for example a muzi works SuperBase, RAK WisMesh Pocket v2 or Heltec V4) with a **USB data cable** (some cables only charge), plus an external antenna up high if you have one. Your handheld radios (the T1000-Es) don't plug into anything; each person uses the Meshtastic app on their phone with their own radio.

### 10a. Set up the base radio first (phone)
With the **Meshtastic app** on your phone, connect to the base radio by Bluetooth, like your other radios, and set:
- **Region:** the same as your other radios (US).
- **LoRa preset:** the same as your other radios (LongFast to start).
- **Channels:** the same as your other radios. For a family-only chat, give all your radios the same **private channel** (in the app: Channels › share the QR code from one radio to the others).
- **User › Long name:** something like `Camp Base` (people see this name in their Meshtastic app).

Leave **Settings › Device › Serial** on (it is on to start). Then plug the base radio into one of nomad1's USB ports.

### 10b. Check nomad1 sees the radio (SSH tab)
```bash
ls -l /dev/serial/by-id/
```
You should see a line for the radio, ending in `-> ../../ttyACM0` (or `ttyUSB0`), for example `usb-RAKwireless_WisCore_RAK4631_Board_...-if00`. If nothing is listed, try another USB cable (a charge-only cable shows nothing) and check `sudo dmesg | tail`. You don't need to copy the name: the bridge finds the radio by itself.

### 10c. Build the bridge (SSH tab)
nomad-mesh-bridge passes the USB radios to Nomad Messages (Nomad's app form can't give an app a USB device, so the bridge runs next to Nomad, on its own):
```bash
cd ~/nomad-messages/mesh-bridge
sudo docker build -t local/nomad-mesh-bridge:1.1.0 .
```
Wait for `naming to docker.io/local/nomad-mesh-bridge:1.1.0`. It uses the same `python:3.12-slim` base image, so no internet is needed.

### 10d. Start the bridge (SSH tab, once)
Only if you don't have a bridge yet (set up with 1.2.x? do **Step 10i** instead):
```bash
sudo docker run -d --name nomad-mesh-bridge --restart unless-stopped \
  -v /dev:/dev:ro --device-cgroup-rule 'c 188:* rmw' --device-cgroup-rule 'c 166:* rmw' \
  -e MODE=auto \
  -p 4403:4403 -p 4404:4404 -p 4405:4405 local/nomad-mesh-bridge:1.1.0
```
What the parts do:
- `-e MODE=auto`: one bridge for up to two radios. It watches for USB radios being plugged in, asks each which firmware it runs, and puts **Meshtastic on port 4403** and **MeshCore on 4404**. Port **4405** tells Nomad Messages what it found.
- `-v /dev:/dev:ro` and the two `--device-cgroup-rule` lines let the bridge see USB serial devices only (`ttyUSB`, `ttyACM`), so it notices radios being plugged in, unplugged or reset. It isn't given anything else and isn't `--privileged`.
- It starts by itself after nomad1 restarts. Radios can be plugged in before or after.

Check it:
```bash
sudo docker ps --filter name=nomad-mesh-bridge --format '{{.Names}}  {{.Status}}'
sudo docker logs nomad-mesh-bridge
```
You should see `nomad-mesh-bridge  Up …` and, in the log, `Nomad Mesh Bridge 1.1.0 (automatic)`, `accepting connections from: 127.0.0.0/8, 172.16.0.0/12`, then for your radio `new USB device ttyACM0 (usb-…): asking which firmware it runs` and `Meshtastic radio on ttyACM0 (usb-…) → port 4403`. With no radio plugged in yet, it says `no radio plugged in yet: plug one in any time`.

**Other USB devices** (a GPS dongle, a UPS cable, an Arduino): the bridge asks each new device once; one that doesn't answer like a radio is left alone (`… didn't answer as a Meshtastic or MeshCore radio; leaving it alone`). To keep the bridge away from a device completely, add `-e IGNORE=` with its name from `ls -l /dev/serial/by-id/` (or `ttyUSB3`) to the `docker run` line (after `sudo docker rm -f nomad-mesh-bridge`), for example `-e IGNORE=usb-FTDI_FT232R_USB_UART_A50285BI-if00-port0`.

**One program per radio.** While Nomad Messages uses a radio, other programs (MeshMonitor, the Meshtastic web app, meshtasticd, another serial bridge) can't use the same one: the bridge turns them away and logs `refused … another program is using the radio`. To use MeshMonitor too, give it its own radio, or untick the radio in ⚙ › 📡 Radios while MeshMonitor uses it. ❓ Help › **One program per radio** has the details.

**Only Nomad Messages can use the bridge.** It accepts connections only from nomad1 itself and from Docker apps on nomad1 (Docker's own `172.16–31.x.x` addresses). Other computers on your network are refused, and the log says `refused 192.168.1.23 (not a Docker app; …)`. To let one trusted computer in (for example a laptop running the Meshtastic app, while Nomad Messages has that radio turned off), add `-e ALLOW=` with its address, or a range like `192.168.1.0/24`, to the `docker run` line (after `sudo docker rm -f nomad-mesh-bridge`), for example `-e MODE=auto -e ALLOW=192.168.1.50`.

**The 1.2.x way** (one bridge per radio, given the radio's name) still works: leave out `-e MODE=auto` and give `-e DEVICE=/dev/serial/by-id/…` and `-p 4403:4403` (see the 1.2.2 directions). You don't need it with the automatic bridge.

### 10e. Turn it on in Nomad Messages (Firefox, as an Admin)
1. Open **http://nomad1:8580**, then **⚙ › 📡 Radios**. The top line shows what the bridge found, for example **🔎 nomad-mesh-bridge 1.1.0 (automatic) found: Meshtastic radio on ttyACM0 (port 4403)**.
2. Press **Turn on the Meshtastic radio** (or open the **📡 Meshtastic** box, tick **Use this radio (Meshtastic)**, leave **Address** as `auto` and **Port** `4403`, and click **Save**).
3. Within a few seconds the bar shows **🟢 Connected to Camp Base** (your base radio's name) with its firmware and how many radios it has heard. **🔌 Test** checks something answers. **↻ Refresh** updates the bar.
4. The bridge log now says `connected: 172.…`. If it says `refused …` with the address of Nomad Messages instead, see **Troubleshooting**.

### 10f. Choose which chats go over the radio
Still in ⚙ › 📡 Radios › Meshtastic, under **💬 Chats**:
- **Everyone** is set to **Channel 0** (the radio's primary channel) when you first turn it on. If that channel is the public default (LongFast), strangers nearby can read and write in Everyone: pick your **private channel** instead, or **Keep on nomad1 only**.
- **Groups** stay on nomad1 until you pick **a radio channel** (one chat per channel) or **Send to each member's own radio**.
- **Direct messages** go to the other person's radio when they have one linked. You can set a DM to **Keep on nomad1 only**.

You can also change one chat from its **ⓘ** panel › **📡 Meshtastic radio**.

### 10g. Link each person's radio
Either way works:
- **Each person:** ⚙ › 👤 My profile › **📡 My radio › Link my radio** shows a 4-digit code. In the Meshtastic app on their phone (connected to **their** radio), send the code as a **direct message** to **Camp Base**. Their radio answers `✓ Nomad Messages: this radio is now (name).`
- **An Admin:** ⚙ › 📡 Radios › Meshtastic › **📻 Radios**: pick the person beside each radio.

A radio that isn't matched shows as its own **📡 person** (for example "Dad T1000 📡") the first time it sends a message. Matching it later moves its messages to the person.

### 10h. Try it
1. On a phone with the Meshtastic app and a T1000-E, open the channel linked to Everyone and send `hello from the radio`. It shows in **Everyone** within a few seconds, with **· 📡** beside the time.
2. In Nomad Messages, send `hi radio` in Everyone. The T1000-E's phone shows `Mom: hi radio`, and the message gets **✓📡** beside the time when the radio confirms it.
3. Send a direct message in Nomad Messages to the person whose radio you linked. It arrives on their radio as a direct message from Camp Base. Their reply comes back into the same chat.
4. From the radio, send Camp Base `@Mom on my way` or `#Camping fire at 8`: it lands in that chat.
5. **Group replies (1.1.1):** set a group to **Send to each member's own radio** and link two radios to people in it. Send `#Camping hello` from one radio: it shows in the group, and the other radio gets `[Camping] Dad: hello`. The radio that sent it doesn't get a copy.

### 10i. Switch to the automatic bridge 1.1.0 (if you set up a radio before 1.3.0)
Skip this on a first setup (10c and 10d already started 1.1.0). With 1.2.x you had one bridge per radio (`nomad-mesh-bridge` for Meshtastic, and `nomad-mesh-bridge-meshcore` for MeshCore). The automatic bridge replaces both. After Step 1 copied the new files, in the SSH tab:

**1. Build it:**
```bash
cd ~/nomad-messages/mesh-bridge
sudo docker build -t local/nomad-mesh-bridge:1.1.0 .
```
**2. Remove the old bridge(s).** `No such container` for one you never had is fine:
```bash
sudo docker rm -f nomad-mesh-bridge nomad-mesh-bridge-meshcore
```
**3. Start the automatic bridge:**
```bash
sudo docker run -d --name nomad-mesh-bridge --restart unless-stopped \
  -v /dev:/dev:ro --device-cgroup-rule 'c 188:* rmw' --device-cgroup-rule 'c 166:* rmw' \
  -e MODE=auto \
  -p 4403:4403 -p 4404:4404 -p 4405:4405 local/nomad-mesh-bridge:1.1.0
sudo docker logs nomad-mesh-bridge
```
The log should show `Nomad Mesh Bridge 1.1.0 (automatic)`, and for each radio `Meshtastic radio on … → port 4403` or `MeshCore radio on … → port 4404`.

**4. In Nomad Messages** (⚙ › 📡 Radios): the top line shows what was found. Each box keeps its settings: Meshtastic on **4403**, MeshCore on **4404**. If a box shows **Move it to the … box** (for example a MeshCore radio you had on port 4403 in 1.2.x), press it. Within a minute each box shows 🟢 (**↻ Refresh**).

**Installed with the quick-install script (ready-made image)?** Instead of the steps above, run `sudo bash ~/nomad-messages/scripts/install.sh` and answer **y** to replace your bridge(s) with the automatic one.

**Using MeshMonitor (or another program) through the bridge?** A MeshCore radio is now always on port **4404** (and Meshtastic on **4403**): point the other program at the right port. Then remove the old bridge images (see **Cleaning up old versions**).

### 10j. Share radio positions with Nomad Navigator (new in 1.1.2, optional)
Do this once Nomad Navigator is installed (its own directions, port 8590). Both apps run on nomad1, so nothing else is needed.
1. **Nomad Navigator:** ⚙ › Admin › 📡 **Radio positions** › **Make one** (next to Shared key), then **📋** to copy it, and **Save**.
2. **Nomad Messages:** ⚙ › 📡 **Meshtastic**, scroll down to **🧭 Share radio positions with Nomad Navigator**. Paste the key into **Shared key**, tick **Share radio positions with Nomad Navigator**, and press **Save**. (Or press **Make one** here first and paste it into Nomad Navigator instead; what matters is that both have the same key.)
3. **Nomad Navigator:** leave the address as **auto**, tick **Show radio positions on the map**, and press **Test connection now**. It should say **✅ Connected — 4 radios reporting** (one for each radio that has sent a position, the base radio included if it has one).
4. The **Position** column in ⚙ › 📡 Radios › Meshtastic › 📻 Radios shows when each radio last sent its position, and the 🧭 box shows when Nomad Navigator last asked.

**If a radio has no position (—):** it has no GPS fix yet (take it outside for a few minutes), its position is turned off, or it shares only a rough position. In the Meshtastic app for that radio: **Position** › turn on GPS / smart position, and set a broadcast interval (15 minutes is the Meshtastic default; shorter moves the dot more often but uses more airtime and battery). On your private channel, set **Position precision** to full. A radio without GPS can use its phone's location (Meshtastic app › share phone location) or a fixed position.

If Nomad Navigator says **“Nomad Messages refused the key”**: the keys differ, or the box in step 2 isn't ticked.

## Step 10B (optional): MeshCore radio
**What you need:**
- A **base radio for nomad1** with MeshCore's **Companion USB** firmware (for example a RAK WisMesh, Heltec V4 or muzi works SuperBase; check the MeshCore Web Flasher lists it), with a **USB data cable** (some cables only charge).
- **People's radios** (for example your T1000-Es) with MeshCore's **Companion Bluetooth** firmware, and the **MeshCore** app on each phone.
- **Chrome or Edge** on the Mac for flashing (Firefox can't talk to USB devices). The radios stay usable: you can flash Meshtastic back later the same way.

**Only one base radio, switching it from Meshtastic to MeshCore?** Flash it as in 10B-1 and plug it back in: the automatic bridge notices and moves it to port **4404** by itself. In 10B-5, untick Meshtastic first, then turn on MeshCore.

### 10B-1. Flash the radios (Mac, Chrome or Edge)
1. Plug a radio into the Mac with the USB cable. Open **https://flasher.meshcore.co.uk** in **Chrome** or **Edge**.
2. Pick the radio (for the T1000-E: **Seeed Studio SenseCAP T1000-E**, in the Community Firmware group).
3. Choose the firmware:
   - **people's radios:** **Companion Bluetooth**;
   - **the base radio:** **Companion USB**.
4. Press **Flash** (pick the radio's port when Chrome asks), and keep the cable in until it's done. If the flasher offers **Erase**, use it first when switching from Meshtastic.
5. Do the same for each radio.

### 10B-2. Set up the radios
- **People's radios (phone):** open the **MeshCore** app and connect to the radio by Bluetooth (the PIN is **123456** unless the radio shows another). Set a **name** (for example `Dad T1000`). Set the **radio settings** for your area (the app's **USA** preset). In Channels, add your family's **private channel** (share it by QR code), or a hashtag channel with a name that's hard to guess (for example `#banes-camp`). Turn on sharing your **location** in Adverts if you want the radio on Nomad Navigator's map.
- **The base radio (Mac):** a Companion USB radio has no Bluetooth, so set it up over the cable. Plug it into the Mac and open the **MeshCore** app for Mac, or the MeshCore web app in Chrome (both linked from **https://meshcore.co.uk**), and connect by **USB / Serial**. Set:
  - its **name** (for example `Camp Base`);
  - the **same radio settings** as the other radios;
  - the **same private channel**.
- **Every radio must use the same frequency, bandwidth, spreading factor and coding rate.** Once it's connected, ⚙ › 📡 Radios › MeshCore shows the base radio's settings, so you can compare.
- Then **unplug the base radio from the Mac** and plug it into one of nomad1's USB ports.

### 10B-3. Plug the MeshCore base radio into nomad1
The automatic bridge (Steps 10c and 10d) looks after it: nothing to start for MeshCore. Haven't done 10c and 10d yet? Do them now. Set up with 1.2.x? Do **Step 10i** first.
```bash
ls -l /dev/serial/by-id/
sudo docker logs --tail 10 nomad-mesh-bridge
```
The radio's line is there, and within a few seconds the log says `MeshCore radio on ttyUSB0 (usb-…) → port 4404`. Radios with the same USB chip name (two CH340 radios show one line in `/dev/serial/by-id/`) are fine: the bridge tells them apart by asking each one.

### 10B-4. (Nothing to do)
With 1.2.x, this step started a second bridge for MeshCore. The automatic bridge does both, so there is nothing to start.

### 10B-5. Turn it on in Nomad Messages (Firefox, as an Admin)
1. Open **http://nomad1:8580**, then **⚙ › 📡 Radios**. The top line shows **… MeshCore radio on ttyUSB0 (port 4404)**.
2. Press **Turn on the MeshCore radio** (or open the **📡 MeshCore** box, tick **Use this radio (MeshCore)**, leave **Address** as `auto`, set **Port** to `4404`, and click **Save**).
3. Within a few seconds the box shows **🟢 Connected to Camp Base** with its firmware, and the base radio's settings (for example `910.525 MHz · 62.5 kHz · SF7 · CR5`).
4. The bridge log now says `connected: 172.…`.

### 10B-6. Adverts: let the radios find each other
A MeshCore radio only knows another radio after hearing its **Advert**.
1. In ⚙ › 📡 Radios › MeshCore, press **📣 Send an Advert**. That's the base radio announcing itself.
2. On each person's phone, in the MeshCore app, use **Advert** (choose **Flood** if the base radio is far away).
3. Each radio then shows in **📻 Radios** (press **↻ Refresh**), and the base radio (`Camp Base`) shows in each phone's Contacts.

### 10B-7. Choose which chats go over MeshCore
In the MeshCore box, under **💬 Chats**:
- **Everyone** stays on nomad1 until you pick a channel. That way it never lands on the **Public** channel by mistake: strangers can read Public. Pick your **private channel**.
- **Groups:** a channel, or **Send to each member's own radio**.
- **Direct messages** go to the other person's MeshCore radio when they have one linked.

You can also change one chat from its **ⓘ** panel › **📡 Radios**. A chat can use Meshtastic and MeshCore at the same time: then a message from a radio on one network is also sent on the other (❓ › **🔀 Passing messages between networks**).

### 10B-8. Link each person's radio
Either way works:
- **Each person:** ⚙ › 👤 My profile › **📡 My radios › Link my radio** shows a 4-digit code. In the MeshCore app, open **Camp Base** in Contacts and send it the code as a message. The radio answers `✓ Nomad Messages: this radio is now (name).`
- **An Admin:** ⚙ › 📡 Radios › MeshCore › **📻 Radios**: pick the person beside each radio.

A person can have one Meshtastic radio and one MeshCore radio; both show as them.

### 10B-9. Try it
1. On a phone with the MeshCore app, open the channel linked to Everyone and send `hello from meshcore`. It shows in **Everyone** within a few seconds, with **· 📡** beside the time.
2. In Nomad Messages, send `hi radio` in Everyone. The phone shows `Camp Base: Mom: hi radio` (MeshCore puts the base radio's name in front of channel messages). The message gets **📡** (channel messages get no delivery confirmation on MeshCore).
3. Send a direct message to the person whose radio you linked. It arrives as a message from Camp Base, and gets **✓📡** when the radio confirms it.
4. From the radio, send Camp Base `@Mom on my way` or `#Camping fire at 8`: it lands in that chat.

### 10B-10. Radio positions by asking (new in 1.3.0, optional)
MeshCore radios don't send their position by themselves. The base radio can **ask** each linked MeshCore radio where it is: privately (like a direct message), along the route to that radio, with nothing to press in the field. Positions (with height) show in ⚙ › 📡 Radios › MeshCore › 📻 Radios and, if you share positions (10j), on Nomad Navigator's map.

**1. Each person's radio** (in the MeshCore app on their phone, connected to their own radio). Each radio has to allow it for the base radio:
1. In **Contacts**, check that the base radio (`Camp Base`) is there. If not, press **📣 Send an Advert** in ⚙ › 📡 Radios › MeshCore.
2. In the app's telemetry settings: **Allow telemetry requests** → **From specific contacts**, and pick **Camp Base**. (**Yes** lets any radio that knows yours ask, which is simpler but less private.)
3. **Include location** → the same choice.
4. **Include environment data** → No is fine.

The menu names differ a little between MeshCore apps and versions: look for **Telemetry** or **Permissions**, in the settings or on the Camp Base contact.

**2. Turn it on (Firefox, as an Admin):** ⚙ › 📡 Radios › MeshCore › **📍 Positions (asking the radios)**: tick **Ask linked radios for their position**, leave **Every [15] minutes** (5 to 240), and click **Save**. Only radios matched to a person are asked (10B-8), one at a time. The box shows the airtime: each ask is one radio packet there and one back (4 radios every 15 minutes is about 32 packets an hour).

**3. What people see:** everyone with a linked MeshCore radio gets a note once, the next time they open Nomad Messages. In ⚙ › 👤 My profile › 📡 My radios:
- **📍 Let Nomad Messages ask my radio where it is**: ticked to start. Untick it and that radio is never asked. (Children in Simple view: an Admin changes it in the 📻 Radios list.)
- **📍 Check my radio** asks it once, now, and shows the answer.

**4. Check it works.** In the 📻 Radios list, the Position column shows for each radio:
- **✅ Position 3 min ago · asked · 412 m** (and the battery voltage): working.
- **⚠️ Answered without a location:** location isn't allowed for Camp Base (step 1.3), or the radio has no GPS fix yet (indoors, or just switched on).
- **⚠️ No answer:** telemetry requests aren't allowed for Camp Base (step 1.2), or the radio is out of range or off.
- **⚠️ Camp Base doesn't know this radio yet:** send an Advert from that radio.
- **⏸ Not asked:** its person turned it off.

**📍 Locate now** asks one radio right away (at most once a minute per radio). **Also keep sensor data** keeps temperature and other values a radio sends, if it allows environment data.

**It doesn't work when another program has the radio** (for example MeshMonitor between the radio and Nomad Messages): then that program does the asking.

## Step 10C (optional): Catch-up for radios that come back in range
Works with Meshtastic and MeshCore. **Off to start.**
1. ⚙ › 📡 Radios › **🔁 Catch-up**: tick **Catch up radios that come back in range**.
2. The numbers (change them if you like):
   - **Away for at least [30] minutes:** a radio counts as away after 30 minutes without being heard. It's also the shortest time between two catch-ups for the same radio.
   - **At most [10] messages.**
   - **None older than [2] hours.**
3. Click **Save**.

When a person's radio is heard again after being away, nomad1 sends it, as direct messages, the radio messages it missed in that person's chats. It starts with `📬 You missed 4 messages`. Messages the radio already confirmed (✓📡) are skipped. If there are more than the limit, it sends the newest ones and ends with `…and 7 more: open Nomad Messages`. Every caught-up message is sent over the air again, so keep the numbers small.

## Radios: don't do this
- **Don't connect two programs to the same radio at once** (for example MeshMonitor and Nomad Messages both on port 4403). They can't share it, and messages get lost. See ❓ Help › **One program per radio** for ways to use both.
- **Don't run another serial bridge or meshtasticd on the same USB radio** (for example `meshtastic-serial-bridge`). Only one program can open the radio: stop the other container first (`sudo docker stop NAME`). The install script warns about this.
- **Don't forward ports 4403, 4404 or 8580** on your router to the internet.
- **Don't use `ALLOW=any`** unless you know why: it lets every computer on your network talk to the radio.
- **Don't run the bridge with `--privileged`**, or give it more than these directions say.
- **Don't choose Meshtastic for a MeshCore radio** (or the other way round). Choose the firmware that's on the radio.
- **Don't swap two radios between USB sockets** when they're named by socket (10b). If you must, find them again and restart the bridges.
- **Don't use a charge-only USB cable or an unpowered USB hub** for a base radio.
- **Don't unplug the radio while a message is sending.** It's sent again after the radio is back, so it may arrive twice.
- **Don't use the base radio in the Meshtastic or MeshCore phone app over Bluetooth at the same time.** Use your own handheld radio for the phone app.
- **Don't use `docker system prune -a`** to clean up: use **Cleaning up old versions**.
- **Don't run the old bridges** (`nomad-mesh-bridge-meshcore`, or a 1.2.x `nomad-mesh-bridge` with `-e DEVICE=`) next to the automatic one: remove them (Step 10i).
- **Don't let other serial tools use the same USB radio** as the bridge; put other USB serial devices you care about in `IGNORE=` (Step 10d).
- **Don't choose "Yes (from anyone)" for location** in the MeshCore app unless you mean it: any radio that knows yours could then ask where it is. Choose the base radio only (10B-10).
- **Don't forward port 4405** either (what the bridge found).

---

## Changes in 1.3.0 (from 1.2.2), with nomad-mesh-bridge 1.1.0
- **MeshCore radio positions by asking.** The base radio can ask each linked MeshCore radio where it is (a MeshCore telemetry request), one at a time, every 15 minutes to start (5 to 240). Answers are private between the two radios and travel along the route to that radio, so they work beyond direct range and need nothing from the person in the field. **Off until an Admin turns it on** (⚙ › 📡 Radios › MeshCore › 📍 Positions).
  - Positions (with height) go into the same radio positions as Meshtastic's and Adverts, marked *asked*, and to Nomad Navigator when shared. Battery voltage is kept; sensor values only if an Admin ticks **Also keep sensor data**.
  - Each radio must allow telemetry requests and location for the base radio in its MeshCore app (checklist: **Step 10B-10**). The results say in plain words what's missing.
  - **📍 Locate now** (Admins) and **📍 Check my radio** (everyone, own radio) ask once right away, at most once a minute per radio.
  - **Each person can turn it off** for their radio in My profile (ticked to start; an Admin changes it for children in Simple view), and everyone with a MeshCore radio sees a note once when asking is turned on.
- **nomad-mesh-bridge 1.1.0: one automatic bridge for both networks** (`-e MODE=auto`). It notices USB radios being plugged in, unplugged, reset or reflashed, asks each new one which firmware it runs, and puts Meshtastic on **4403** and MeshCore on **4404**, whatever the radio is called and whichever socket it's in. A second radio of the same firmware waits as a spare. Other USB devices are asked once and then left alone; `IGNORE=` keeps it away from some completely. Each radio it uses is locked and kept open. Port **4405** tells Nomad Messages what it found. Everything from 1.0.2 stays (one program per radio, the busy notice, keep-alive, the allow-list). Without `MODE=auto` it works exactly like 1.0.2.
- **Nomad Messages shows what the bridge found** at the top of ⚙ › 📡 Radios, with **Turn on the … radio** and **Move it to the … box** buttons.
- **Quick-install script:** no radio questions. It starts the automatic bridge (asking before replacing older bridges), reports the radios it found, warns about other containers that may hold a radio, and never stops before showing the Add App values. `RADIO=none` skips the bridge; `BRIDGE_MODE=single` is the 1.2.x way.
- **❓ Help:** new topics **📍 MeshCore radio positions (asking)** and **🔌 Plugging in, swapping and reflashing radios**; Radios, MeshCore, Adverts, positions on the map, My radios, Two base radios, One program per radio and Radio troubleshooting updated.
- **Switch to the automatic bridge: Step 10i.** N-Messages (Android 1.0.6, Mac 1.0.2) keep working (they show the new settings from the page they carry once rebuilt; until then, use a browser for ⚙ › 📡 Radios).

## Changes in 1.2.2 (from 1.2.1), with nomad-mesh-bridge 1.0.2
- **nomad-mesh-bridge 1.0.2: the program using a radio keeps it.** Before, each new connection knocked the old one off, so two programs on one radio (for example Nomad Messages and MeshMonitor) took turns every minute or so, and each lost messages. Now a newcomer is turned away with a one-line notice while the first program is active, and the log says `refused … another program is using the radio`. A program that has been silent for about 5½ minutes (`ACTIVE=330`) can be replaced, so a crashed one can't lock the radio. `TAKEOVER=newest` brings back the old behaviour.
- **The bridge follows the radio by name.** It's given the radio's permanent name (`-e DEVICE=/dev/serial/by-id/…`, or `/dev/serial/by-path/…` for radios with the same name) and reopens it by that name after a reset, so it reconnects by itself. `DEVICE_FALLBACK=auto` uses the only radio there when the name is missing. It no longer gives up after 30 seconds without the radio; it waits.
- **The bridge notices a program that's gone** within about 90 seconds (keep-alive), and its log says who connected, for how long, and why each connection ended. It also says which network each side speaks, and warns when the program speaks one and the radio doesn't answer (a radio in the wrong box).
- **Nomad Messages:** ⚙ › 📡 Radios shows **Another program is using this radio** (with a ❓ link) and tries again now and then without knocking anyone off. When the bridge is running but the radio isn't plugged in, it says so. When the radio doesn't answer for 30 seconds, it says it may be set up in the wrong box. **🔌 Test** no longer opens a second connection while the radio is connected. Retrying after a failed connection now really backs off (5 seconds up to 5 minutes).
- **❓ Help:** new topics **One program per radio** (MeshMonitor and other tools, ports), **Two base radios at once** and **Radio troubleshooting** (commands, what the log lines mean, and a "don't do this" list). MeshCore, Meshtastic-or-MeshCore and the radio overview point to them.
- **Quick-install script:** asks which firmware is on the radio, uses the new `docker run` line (with the radio's permanent name), names radios by USB socket when two have the same name, and warns when another container already uses the radio.
- **Update the bridge: Step 10i.** N-Messages (Android 1.0.6, Mac 1.0.2) keep working.

## Changes in 1.2.1 (from 1.2.0)
- **Security hardening, found by GitHub's code scanning (CodeQL).** Wherever a browser sends a file name (backup downloads and restores, the Android download, pictures, and the type of an uploaded sound), nomad1 now finds that file in its own folder listing, or its own list of types, and uses that instead of the name it was sent. Download headers are built the same way.
- **A slow check made fast:** the backup-name check could take a long time on a very long, odd name (Admins only). It now has a length limit and checks names in one pass.
- **Nothing was a real hole:** every one of these names was already checked before 1.2.1. A test tried to escape each folder (`../`, long names, odd types) and was turned away every time, and downloads, pictures, sounds and restores work as before.
- No other changes. The bridge stays 1.0.1, and N-Messages (Android 1.0.6, Mac 1.0.2) keep working.

## Changes in 1.2.0 (from 1.1.2)
- **MeshCore radios.** Nomad Messages can use a **MeshCore** base radio with **Companion USB** firmware, through a second nomad-mesh-bridge on port **4404**.
  - Direct messages get delivery confirmations (✓📡).
  - Channels, each member's own radio, `@Name`, `#Group`, replies, the link code, 📡 radio people and the 📡 inbox all work the same as on Meshtastic.
  - Positions come from Adverts with a location, and are shared with Nomad Navigator like Meshtastic's.
  - A message holds about 150 bytes, a little less on a channel because the base radio's name goes in front.
  - **📣 Send an Advert** makes the base radio announce itself.
  - Everyone is **not** linked to a MeshCore channel to start, so it never lands on the public channel by mistake.
- **⚙ › 📡 Meshtastic is now ⚙ › 📡 Radios**, with a **Meshtastic** box and a **MeshCore** box. Each has its own **Use this radio** tick box, so you can use either, both or neither. Your Meshtastic settings carry over unchanged.
- **Passing messages between networks:** when a chat uses both, a message that arrives from a radio on one network is also sent out on the other (never back where it came from).
- **🔁 Catch-up** (off to start): a radio that comes back in range after being away gets the radio messages it missed, with limits (30 minutes away, at most 10 messages, none older than 2 hours). See Step 10C.
- **Each person can link one radio on each network** (⚙ › 👤 My profile › 📡 My radios). The 4-digit code works on either network.
- **Two marks per message** when a chat goes over both networks; hover to see which is which. **Send again** works per network.
- **❓ Help:**
  - 5 new topics: MeshCore: setting it up · Adverts · Meshtastic or MeshCore? · Passing messages between networks · Catch-up.
  - The radio topics are rewritten for both networks.
  - People, Backups, Simple view and Messages mention the radios.
  - ℹ️ About shows a line for each radio that's on.
- **Backups** include the MeshCore settings, its chat choices and radio matches, and catch-up, like Meshtastic's.
- The **GitHub files** (README, LICENSE, SECURITY and the checks) are now in the zip, for the public repository.
- The bridge doesn't change (nomad-mesh-bridge 1.0.1). N-Messages (Android 1.0.6, Mac 1.0.2) keep working: they show radio messages without the 📡 marks.

## Changes in 1.1.2 (from 1.1.1)
- **Radio positions.** Nomad Messages now keeps each radio's latest position (latitude, longitude, height) from the position reports radios send over the mesh, and from the base radio's list of known radios when it connects. Battery levels now also update from the radios' telemetry reports.
- **⚙ › 📡 Radios › Meshtastic › 📻 Radios** has a new **Position** column: 📍 and how long ago, or — if that radio hasn't sent one.
- **🧭 Share radio positions with Nomad Navigator** (new box in ⚙ › 📡 Radios › Meshtastic): off to start. With a shared key (**Make one**, **📋 Copy**), Nomad Navigator can read the positions over nomad1 (`/api/mesh/positions`; a wrong or missing key is refused). Each radio comes with its matched person's name and color, so the map shows “Dad” in Dad's color. Who can see them is chosen in Nomad Navigator.
- Up to **3 days** of each radio's trail is kept, in `data/mesh-positions.json`. Positions are **not in backups** and stay on nomad1. Names and battery are remembered across restarts.
- **❓ Help:** a new topic **Radio positions on Nomad Navigator's map**.
- The bridge (nomad-mesh-bridge 1.0.1) and N-Messages (Android 1.0.6, Mac 1.0.2) don't change and keep working with 1.1.2.

## Changes in 1.1.1 (from 1.1.0)
- **Group replies from a radio reach everyone's radio.** In a group set to **Send to each member's own radio**, a message that someone sends from their radio (with `#Group`, or as a reply) is shown in the app and also sent to every other member's linked radio as `[Group] Name: …`. It isn't sent back to the radio it came from. People who unticked **Send my chats to my radio too** don't get it on their radio. The forwarded message gets the same 🕓📡 / ✓📡 / ⚠️📡 marks.
  - **Encrypted over the air:** each copy is a Meshtastic direct message to one radio, encrypted for that radio only (Meshtastic firmware 2.5 or newer on every radio). Radios that pass it along can't read it. On nomad1 it is saved like every other message (and in backups).
  - **Airtime:** each reply sends one radio message per other member with a radio (4 radios in the group → 3 radio messages).
  - The same goes for direct messages: `@Tim …` from Dad's radio reaches Tim's radio too. A direct `#Group` message to the base radio for a group linked to a **channel** is passed on to that channel. Messages heard on a channel aren't sent out again (everyone on the channel already has them).
- **Admins can read all conversations (on or off).** A new setting in ⚙ › 🔑 Sign-in, **on** to start (the same as before). **Off:** Admins don't see direct messages or groups they aren't in at all: not in the list, search, export, pictures or ⚙ › 📡 Radios › Meshtastic, and they can't open, rename or delete them. **On again:** everything is back; nothing is deleted. Changing it (either way) asks for the Admin's PIN, and the sign-in screen and ℹ️ About always say which way it's set. **It is not encryption:** messages are still saved on nomad1 and in backup files.
- **nomad-mesh-bridge 1.0.1:** accepts connections only from nomad1 and its Docker apps; others are refused and logged. `ALLOW=` adds a trusted address. Update it with **Step 10i**.
- **❓ Help:** a new topic **Admins can read all conversations (on or off)**; the Meshtastic topics explain group replies, privacy and the bridge.
- **N-Messages (Android 1.0.6, Mac 1.0.2) keep working** with 1.1.1, and they follow the new Admin setting (they only ever hold the chats nomad1 lets them see).

## Changes in 1.1.0 (from 1.0.7)
- **Meshtastic LoRa radios (optional).** A base radio plugged into nomad1 by USB carries chats to people out of Wi-Fi range. They use the Meshtastic app on their phone with their own radio, and they don't need Nomad Messages. See **Meshtastic (LoRa radio)** below.
- **nomad-mesh-bridge 1.0.0**, a small helper started once from the SSH tab (Step 10), passes the USB radio to Nomad Messages on port 4403.
- **⚙ › 📡 Radios › Meshtastic** (Admins): turn it on, the connection status, which chats go over the radio, the radios heard (with battery and hops), matching radios to people, children's sending, and the reply time.
- **⚙ › 👤 My profile › 📡 My radio** (everyone): link your own radio with a 4-digit code, and choose whether your chats also go to your radio.
- **In each chat:** 📡 under the name of a chat that goes over the radio, a radio counter under the message box (about 200 bytes per radio message), marks beside the time (🕓📡 waiting, 📡 sent, ✓📡 delivered, ⚠️📡 not confirmed: click to send again, 📡✕ stayed on nomad1), and **· 📡** on messages that came in over the radio. The **ⓘ** panel shows how the chat travels; Admins can change it there.
- **Three new ❓ Help topics** (Meshtastic, Which chats go over the radio, My radio) and a **📡 Meshtastic radio** line in ℹ️ About.
- Radio settings and matches are part of **Export / Backup / Restore**, like everything else. Messages waiting for the radio are kept when Nomad Messages restarts.
- **Without a radio nothing changes**, and Meshtastic stays off until an Admin turns it on.
- **N-Messages (Android 1.0.6, Mac 1.0.2) keep working** with 1.1.0. They show radio messages like any other messages, without the 📡 marks and settings, until they're rebuilt with this page.

## Changes in 1.0.7 (from 1.0.6)
- **Fix for N-Messages (Android and Mac):** nomad1 keeps a counter that goes up whenever someone is typing (for "Ed is typing…"). The apps never remembered its new value, so once anyone typed, an open N-Messages checked nomad1 again and again, many times a second. That redrew the chat list constantly, so clicks on the list, **+ New** and the name button were lost, and on phones it wasted battery. Restarting Nomad Messages only helped until the next person typed. The page now remembers the counter.
- **Safety limit:** N-Messages never checks more than about once a second. If syncing keeps failing, it waits longer each time (up to 5 minutes) and the bar shows **⚠️ Couldn't sync with nomad1: (reason) · Try again**.
- **Browsers were not affected** and see no change.
- Build **N-Messages for Android 1.0.6** (`n-messages-1.0.6.zip`) and **N-Messages for Mac 1.0.1** (`n-messages-mac-1.0.1.zip`): the fix is in the page they carry inside.
- Nothing changes in your messages.

## Changes in 1.0.6 (from 1.0.5)
- **Web only? No Android mentions.** Until N-Messages has been built on nomad1 (no APK in `/opt/project-nomad/storage/nomad-messages/android`), these are hidden too:
  - **❓ › ℹ️ About:** the "N-Messages (Android) on nomad1" row and the **📝 Change log** button;
  - **⚙ › 📦 Android app** (Admins);
  - the **N-Messages on Android** Help topic, the N-Messages lines in other topics, and the ❓ links to it;
  - **http://nomad1:8580/android** answers "Not found".
  (1.0.5 already hid the Get N-Messages pop-up, the name-menu item and ⚙ › This device › Get the Android app.)
- **They all come back by themselves** as soon as an APK is built: no setting, no restart. Inside N-Messages nothing changes.
- The page now has **N-Messages for Mac's** Mac wording and settings built in (they only show inside the Mac app), so the Mac app and nomad1 use the same page again. Browsers and Android see no change.
- No new N-Messages (Android or Mac) is needed. Nothing changes in your messages.

## Changes in 1.0.5 (from 1.0.4)
- **Know when someone reacts to your message.** When someone reacts to one of **your** messages:
  - in a browser, the **chat's sound** plays and a short note says *"Ed reacted 👍 to "Dinner at 6?""* (while Nomad Messages is open in a tab);
  - in **N-Messages 1.0.4**, a notification, even when the app is closed (see the N-Messages directions).
- **Several reactions together are grouped:** *"Ed and TJ reacted to your messages (❤️ 😂)"*.
- **Setting for each device, on to start:** ⚙ › 📱 This device › **🔔 Tell me when someone reacts to my messages**. Untick it on a device (for example the kitchen computer) and that device stays quiet; your other devices still tell you.
- Not for: your own reactions, reactions on other people's messages, 🔕 muted chats, or the chat you're looking at. A reaction doesn't change the unread number.
- Ready for **N-Messages 1.0.4**, built separately with `n-messages-1.0.4.zip`.
- Nothing changes in your messages.

## Changes in 1.0.4 (from 1.0.3)
- **Reactions inside the message bubble:** 👍 2 ❤️ 1 now sit inside the bubble, right under the words (or the picture's caption), on the same line as the time, instead of below the bubble. Many reactions wrap to a second line inside the bubble. A message with no reactions shows just the time, as before.
- **Your own reactions are tinted blue.** Hover over one (or press and hold on a phone) to see who reacted; click or tap it to add or take off yours.
- The Simple view emoji limit still applies to reactions.
- Ready for **N-Messages 1.0.3**, built separately with `n-messages-1.0.3.zip`.
- Nothing changes in your messages or settings.

## Changes in 1.0.3 (from 1.0.2)
- **Simple view (for children):** an Admin ticks **Simple view** beside a person in ⚙ › 👥 People (or in their Edit box). See **"Simple view (for children)"** below.
  - **No Switch person or Sign out** for them, and **auto sign-out skips them**, so they stay on their own device. In N-Messages they also can't switch or remove servers.
  - They **can't delete** their own messages or pictures (an Admin still can).
  - **Editing:** only for **15 minutes** after sending (an Admin types any number of minutes; 0 = no editing). Everyone else can still edit at any time.
  - **Emoji limit:** up to **20 emojis every 10 minutes** to start (an Admin types both numbers, or unticks it). **Reactions count too.** When it's used up, the emoji picker, reactions and :shortcuts are greyed out, and extra emojis typed on the keyboard are taken out of the message (the rest is sent).
  - All of this is checked on nomad1 too, not just hidden on screen.
- **📱 Devices** (⚙ › 👥 People, Admins): nomad1 remembers every browser and phone that signs in, and whose it is. Change whose device it is, choose **— ask on the device —**, or **Remove** it. Devices not seen for 90 days are removed by themselves.
  - **A child's device stays theirs:** "Who's using this device?" shows only them (and signs them straight in if they need no PIN). **🔒 Someone else…** needs an Admin's PIN.
  - **N-Messages 1.0.2** is remembered even after it's reinstalled or its data is cleared.
- ⚙ › 🔑 Sign-in › **Ask for an Admin's PIN to choose any person on a new device or browser** (off to start).
- **Tooltips:** hover over a button or setting on a computer to see what it does.
- Two new ❓ Help topics: **Simple view** and **Devices**.
- **Backups** now include Simple view, its limits and the devices list.
- **N-Messages:** **Sync now** sends waiting messages right away.
- Ready for **N-Messages 1.0.2**, built separately with `n-messages-1.0.2.zip`.
- Nothing changes in your messages. Devices start being remembered the first time each one signs in after the update.

## Changes in 1.0.2 (from 1.0.1)
- **❓ Help** (top bar, and **❓ Help** in your name menu):
  - **📖 Help topics** with a search box, built into the app so they **work offline**: conversations, messages, pictures, emojis, search, sounds and custom tones, PINs, Admins, N-Messages, unused people, message cleanup, backups.
  - Small **❓** links beside the trickier settings (Unused people, Turn off PINs for everyone, Message cleanup, Backups, the sound settings, and the N-Messages server settings) open the right topic.
- **ℹ️ About** (in ❓ Help and in your name menu) lists every version: **the server** (with its address and whether it's connected), **this page** (✓ matches the server, or "press Cmd+Shift+R" if not), **N-Messages on this phone** (in the app), and **N-Messages on nomad1** with its build date and size.
- **Custom tones** (see **Sounds and custom tones** below):
  - **🎵 My sounds:** upload your own sounds (MP3, WAV, OGG or M4A, up to 1 MB each, up to 5 per person). They're **kept on nomad1 with your profile**, so they're on every device you sign in on. Rename or delete them in ⚙ › My profile.
  - **Each device chooses its own default sound** (⚙ › This device), and **each chat can have its own sound on each device** (the chat's ⓘ panel).
- **📱 Get N-Messages for everyone**, once the app is built:
  - ⚙ › This device › **Get the Android app**: version, build date, size, **⬇ Download**, **📝 Change log**, and on computers a **QR code** to scan with the phone's camera. The QR code is made on nomad1, so it **works with no internet**; the phone just has to be on your Wi-Fi.
  - **📱 Get N-Messages for Android** in your name menu.
  - **"Show the Get N-Messages box again"** if you'd chosen Never ask again.
  - The **Get N-Messages** pop-up on Android browsers now shows the version and a **What's new** link.
- **📝 Change log box:** the 3 newest versions open, older ones folded under **"Show older versions"**. Also on **http://nomad1:8580/android**.
- **Backups** now include everyone's **My sounds** (Restore puts them back).
- Ready for **N-Messages 1.0.1** (custom notification sounds), built separately with `n-messages-1.0.1.zip`.
- New folder `data/sounds/` (made by itself). Nothing changes in your messages.

## Changes in 1.0.1 (from 1.0.0)
- **Delete unused people** (Admins, ⚙ › 👥 People › **Unused people**): ☑ **Delete people who haven't used Nomad Messages in [365] days.** It starts ticked with 365 days; you can choose 30 to 3650, or untick it. See **"Unused people"** below.
- ⚙ › 👥 People has a **Last used** column ("Today", "3 days ago", "Mar 4, 2026", "Never"). Anyone within 30 days of the limit shows **"Will be deleted in 12 days"** in amber.
- **Because 1.0.0 didn't record when people last used it, everyone's Last used starts on the day you install 1.0.1.** Nobody can be deleted this way until 365 days after that (or your chosen number).
- **Ready for N-Messages, the Android app** (built separately with `n-messages-1.0.0.zip`):
  - **http://nomad1:8580/android** is the download page (with What's new), once the app has been built.
  - New Admin tab **⚙ › 📦 Android app**: a **server name** (shown in the app when a phone keeps several servers) and **Offer N-Messages to Android browsers**.
  - Android phones and tablets that open Nomad Messages in a **browser** see a **Get N-Messages** box (**Not now** asks again the next day, **Never ask again** stops it on that browser).
  - A message sent twice (for example the phone retrying after Wi-Fi dropped) is only saved once.
- New folder `/opt/project-nomad/storage/nomad-messages/android` (made by itself) for the app's APK file. A hidden server ID is kept in `data/server.json` (not in backups), so the app never sends messages to a different Nomad Messages server by mistake.
- Nothing changes in your messages.

## How to use it

### The screen
- **Top bar:** Nomad Messages · connection dot (green = connected, amber = connecting, red = "Offline – retrying") · **👤 your name ▾** · **Import ▾** (Admins only) · **Export ▾** · **⚙** Settings.
- **Left:** your conversations, newest first. **Bold** with a green number means unread messages. 📌 pinned ones stay at the top, and 🔕 shows muted ones. The search box is at the top, and **+ New** starts a conversation.
- **Middle:** the open conversation, with the message box at the bottom.
- **ⓘ** (or click the conversation name) opens the details panel on the right.
- **Phones:** one screen at a time. Tap a conversation to open it, and **←** goes back to the list.
- The browser tab shows the number of unread messages, for example **(3) Nomad Messages**.

### Conversations
- **Everyone:** a group chat with every person in it. It's made by itself.
- **+ New › 👤 Direct message:** pick one person. Only the two of you are in it.
- **+ New › 👥 Group chat:** give it a name and an emoji, then tick the people. You're included.
- **Details panel (ⓘ):**
  - **🔕 Mute on this device:** no sound for this conversation on this device. The unread number still shows.
  - **📌 Pin to the top** (just for you).
  - **Members:** anyone in a group can **+ Add** people. Only the person who made the group, or an Admin, can **Remove** people.
  - Groups can be renamed and given an emoji or a picture.
  - **Pictures:** every picture shared in the conversation. Click one to view it.
  - **Search this conversation**, **Export** it, **Leave group**, and **Delete conversation** (group: whoever made it or an Admin; direct message: Admins only).

### Messages
- Type in the box and press **Enter** to send. **Shift+Enter** starts a new line. (In ⚙ › This device you can switch to **Ctrl/Cmd+Enter** to send.)
- Links become clickable.
- **Hover over a message** (computer) to get the quick bar: 👍 ❤️ 😂 😮 😢 🙏, **➕** for any emoji, **↩ Reply**, and **⋯** for more (Copy text, Edit, Delete). **On a phone, press and hold** a message for the same choices.
- **Reply:** a strip of the original shows above your reply. Clicking it jumps to the original.
- **Edit** your own message (it shows "edited"). Tip: pressing **↑** in an empty message box edits your last message. **Esc** cancels.
- **Delete** your own message. It shows "Message deleted" for everyone. Admins can delete any message.
- **Reactions** show inside the message bubble, under the words, beside the time, with a count (👍 2 ❤️ 1). Your own are tinted blue. Hover to see who reacted, and click one to add or take off yours.
- **Seen by:** small round faces under a message show who has read up to there.
- **"Ed is typing…"** shows above the message box.
- A message that's only 1 to 3 emojis shows big.
- Day lines (Today, Yesterday, Mon Nov 24…) and a red **New messages** line help you find your place. **↓ New messages** appears if new ones arrive while you're scrolled up.
- **Load earlier messages** at the top shows older ones.
- What you've typed but not sent is kept as a draft for each conversation on that device.

### Pictures
- **🖼** next to the message box picks pictures (on phones and tablets it also offers the camera). You can also **drag** pictures onto the conversation or **paste** one (Ctrl/Cmd+V).
- Up to **6 pictures per message**. They show in a strip above the box; ✕ removes one. Anything you type is sent as the caption.
- Pictures are **shrunk before sending** (longest side 1600 pixels), so they send fast and backups stay small.
- **Click a picture** to see it whole. Use **‹ ›**, the arrow keys or a swipe to see others, **⬇ Download** to save it, and **🗑 Delete** (the sender or an Admin). **Esc** or **✕ Close** closes it.
- Some HEIC photos from an iPhone or Mac can't be opened by Firefox. Export them as JPEG first.

### Emojis
- **😊** next to the message box opens the emoji picker. It's built into the app, so it works offline.
  - Tabs: 🕘 Recently used, Smileys, People, Animals & Nature, Food, Activities, Travel, Objects, Symbols, Flags.
  - **Search** by name, for example *dog*, *pizza* or *heart*.
  - **✋ Skin tone** (remembered for you on this device).
- **Typing shortcuts** (⚙ › This device › Emoji shortcuts, on to start):
  - Type **:** and at least 2 letters, for example `:piz`. A list pops up; use **↑ ↓** and **Enter** or **Tab** to insert 🍕.
  - When you send, `:)` `:(` `:D` `;)` `:P` `<3` and similar turn into 🙂 🙁 😄 😉 😛 ❤️.

### Search
- Type in the search box at the top of the list. It filters conversation names right away. Press **Enter** (or click **Search messages for…**) to search the words inside your messages.
- In the results, pick **Anyone** or one person to see only their messages. Admins can tick **All conversations (Admin)**.
- Click a result to open the conversation at that message (it flashes yellow).

### Sounds and custom tones
- A sound plays when a new message arrives in a conversation that isn't muted, unless you're looking at that conversation.
- **This device's default sound:** ⚙ › This device › **Sound**: Soft Ping, Chime, Pop, Two-tone, Bubble, Bell, **your own sounds (🎵)**, or Off. **▶ Preview** plays it and **■ Stop** stops it. Each computer, tablet or browser keeps its own choice.
- **A sound for one chat on this device:** open the chat's **ⓘ** panel › **🔔 Sound for this chat on this device**. It starts as **Same as this device**. Pick any sound (or Off), and ▶ plays it.
- **🎵 Add your own sound:** ⚙ › This device › **＋ Add my own sound…** (or ⚙ › My profile › My sounds). Choose an MP3, WAV, OGG or M4A file (up to **1 MB**, so keep it short), give it a name and click **Add**. You can keep **up to 5**. Sounds longer than 10 seconds are cut off at 10 seconds when they play.
- **Your sounds are kept on nomad1 with your profile:** sign in on another device and they're in its lists too, and N-Messages copies them to your phone. Only you can hear or use your own sounds. **Rename** or **Delete** them in ⚙ › My profile › My sounds. If you delete a sound a device or chat was using, it goes back to Soft Ping.
- **🔔 Tell me when someone reacts to my messages** (⚙ › This device, on to start): when someone reacts to one of your messages, the chat's sound plays and a note says who reacted. Each device keeps its own choice.
- **Mute** (🔕 in the ⓘ panel) still silences a chat on that device completely, reactions included.
- In a browser, sounds play only while Nomad Messages is open in a tab.

### ❓ Help and ℹ️ About
- **❓** in the top bar opens **📖 Help topics** (type in the search box to find one) and **ℹ️ About**. They work with no internet.
- Small **❓** links beside settings open the topic that explains that setting.
- **ℹ️ About** shows the version of the server, this page, and N-Messages (on this phone and on nomad1), plus **📝 Change log** and the **Get N-Messages** button.

### Get N-Messages (Android)
- Anyone can get the app: ⚙ › This device › **📱 Get the Android app**, or your name menu › **📱 Get N-Messages for Android**, or open **http://nomad1:8580/android** on the phone.
- On a computer, a **QR code** shows. Point the phone's camera at it and tap the link. The phone must be on your home Wi-Fi.

---

## Radios: Meshtastic and MeshCore
Set up in **Step 10**. Everything here is off until an Admin turns a radio on in ⚙ › 📡 Radios. Unless it says otherwise, it works the same on **Meshtastic** and **MeshCore**.

### How it fits together
- **The base radio** is plugged into nomad1 by USB. **nomad-mesh-bridge** passes it to Nomad Messages on port 4403.
- **Everyone else's radios** (the T1000-Es) talk to the base radio over LoRa, hopping through other radios on the way (3 hops to start, set on each radio). Each person uses the **Meshtastic app** on their phone, connected to their radio by Bluetooth. They don't need Nomad Messages.
- **On Wi-Fi at home**, people keep using Nomad Messages as usual; the radio is only an extra path. N-Messages on a phone still needs Wi-Fi to reach nomad1.
- The base radio's own Bluetooth stays on, so you can still manage it from the Meshtastic app.

### Which chats go over the radio
| Chat | Choices (⚙ › 📡 Radios › Meshtastic › Chats, or its ⓘ panel) | Start |
|---|---|---|
| Everyone | Keep on nomad1 only · a radio channel (0–7) | Channel 0 |
| A group | Keep on nomad1 only · a radio channel · Send to each member's own radio | Keep on nomad1 only |
| A direct message | Yes, when one of you has a radio · Keep on nomad1 only | Yes |

- **A radio channel:** everyone with that channel on their radio sees it, as `Name: message`. One chat per channel. **Channel 0** is the radio's primary channel. If it's the public default (LongFast), strangers nearby can read and write in that chat; use a private channel on all your radios for family only.
- **Each member's own radio:** the message goes to each member's linked radio as a direct message, as `[Group] Name: message`. Replies sent from a member's radio go to every other member's radio too (1.1.1), but not back to the radio they came from.
- **Direct messages** go to the other person's linked radio as a direct message from the base radio, encrypted between the two radios (Meshtastic firmware 2.5 and newer).

### Sending to the radio
- A radio message holds about **200 bytes**, your name included (a plain letter is 1 byte, an emoji about 4). A chat that goes over the radio shows **📡 Radio: 54/200** under the message box. Longer messages go out as `(1/3) …`, `(2/3) …`, `(3/3) …`, about 4 seconds apart.
- **Pictures** go as `[📷 picture]`. **Edits, deletes and reactions** stay on nomad1: a radio message can't be taken back.
- **Marks beside the time:** 🕓📡 waiting for the radio · 📡 sent · ✓📡 delivered · ⚠️📡 not confirmed (hover for the reason; click to send it over the radio again) · 📡✕ stayed on nomad1 (Simple view).
- If the radio is unplugged or the bridge is stopped, messages wait (🕓📡) and go out when it's back, in order, even after Nomad Messages restarts.
- **Children** (Simple view) see radio messages, but their own stay on nomad1 unless an Admin ticks **Children (Simple view) can send over the radio**.

### Writing from a radio
- **On a channel** (in the Meshtastic app's channel chat): just type. It shows in the Nomad Messages chat linked to that channel, under the radio's person.
- **A direct message to the base radio:**
  - `@Mom on my way` goes to the direct message with Mom (it starts one if needed).
  - `#Camping fire at 8` goes to the Camping group (if that radio's person is in it).
  - Anything else is a **reply**: it goes to the chat that last sent that radio a message, for 60 minutes (an Admin can change the minutes).
  - In a group set to **each member's own radio**, the other members get it on their radios as `[Group] Name: …`; in a group linked to a channel, it goes out on that channel. In a direct message, the other person gets it on their radio.
  - Otherwise it goes to a **📡 (name)** chat with the Admins, and the radio gets a short tip (at most twice a day).
- The 4-digit code from **Link my radio** links that radio to the person who asked for it.

### Radios and people
- **⚙ › 📡 Radios › Meshtastic › 📻 Radios** lists every radio the base radio has heard: name, short name, ID (`!a1b2c3d4`), last heard, battery (🔌 = on power), hops, and (1.1.2) when it last sent its **position**.
- **This is:** pick the person. Their radio's messages then show under their name and picture, and their direct messages (and groups set to "each member's own radio") reach it.
- A radio nobody matched becomes its own **📡 person** the first time it sends a message (for example "Far Away 📡"). It can't sign in, isn't on the sign-in screen or in ⚙ › 👥 People, and is never deleted as unused. You can message it like anyone else. **＋ Make it a full person** keeps it as a real person who can also sign in.
- Matching a 📡 person to someone later moves its messages and chats to them.
- **Each person:** ⚙ › 👤 My profile › 📡 My radio: **Link my radio**, **Unlink**, and **Send my chats to my radio too** (on to start).

### MeshCore: what's different
- **Adverts:** a MeshCore radio is listed (and can get direct messages) only after the base radio heard its Advert. Send one from the MeshCore app; **📣 Send an Advert** in the MeshCore box announces the base radio.
- **Size:** about **150 bytes** per message (a little less on a channel, because MeshCore puts the base radio's name in front: `Camp Base: Mom: …`).
- **Confirmations:** direct messages get ✓📡; channel messages stay at 📡 (MeshCore doesn't confirm them).
- **Channels:** Public (usually channel 0) can be read by everyone; hashtag channels by anyone who guesses the name; private channels only by radios you shared the key with.
- **Repeaters and room servers** show in the 📻 Radios list; you don't need to match them to anyone.

### Both networks at once
- A chat can use Meshtastic **and** MeshCore. Messages written in the app go out on both.
- A message that arrives from a radio on one network is **passed on to the other** (as `Name: message`), never back to the network it came from, and never passed on twice.
- Each message can then show two marks; hover to see which network each is.
- Each person can have one radio on each network.

### Catch-up (both networks)
See **Step 10C**. Off to start. A linked radio heard again after being away gets the radio messages it missed, as direct messages, with limits.

### Privacy
- Everything on a radio channel can be read by anyone with that channel's key. The public default channel's key is known to everyone.
- Direct messages between radios are encrypted for that radio only (firmware 2.5 and newer). That includes group messages sent to **each member's own radio**, and replies passed on to the other members (1.1.1): each copy is encrypted for one radio.
- **On nomad1**, every message is saved like any other (and in backups). Admins can read every conversation unless **Admins can read all conversations** is turned off (see **Who sees what**).
- **Radio positions** (1.1.2) stay on nomad1. Only an app with the shared key (Nomad Navigator) can read them, and only after an Admin ticks **Share radio positions with Nomad Navigator**. Positions sent on a channel can be read by anyone with that channel's key, the same as messages.
- **The bridge** (1.0.1 and newer) only lets Docker apps on nomad1 use the base radio, so another computer on your network can't connect to it and read or send radio messages. That goes for both bridges.
- **MeshCore:** channel encryption is AES-128 (Meshtastic's is AES-256); direct messages are encrypted for one contact.
- **Catch-up and passing messages on** send messages over the air again. A message passed from a private Meshtastic channel to a MeshCore channel can be read by anyone with that MeshCore channel's key.

## PINs and signing in

### Each person's PIN
- A PIN is **4 to 8 digits**. nomad1 keeps PINs only in scrambled form, so nobody can read them, not even an Admin.
- **5 wrong PINs** lock that name for 1 minute.
- **Change my PIN:** ⚙ › My profile › **Change my PIN** (or 👤 name ▾ › Change PIN / No PIN).
- **Forgot your PIN:** an Admin clicks **Reset PIN** in ⚙ › People and gives you a temporary PIN. You choose your own right after signing in with it.

### "No PIN for this person" (per person)
- In **⚙ › People** (Admins) there is a **No PIN** checkbox for every person. Ticked means tapping their name signs them straight in.
- Each person can also tick **No PIN for me** in ⚙ › My profile. That needs their current PIN. Unticking it asks them to choose a new PIN.

### "Turn off PINs for everyone" (Admins)
In **⚙ › 🔑 Sign-in**:
- **Turn off PINs for everyone:** nobody is asked for a PIN, whatever their own No PIN box says. You confirm a warning and type your Admin PIN to turn it on.
- **Keep the Admin PIN on** appears under it **once it's turned on**, and starts ticked:
  - **Ticked:** everyone else signs in by tapping their name, and **Admins still type their PIN**. The sign-in screen shows 🔒 beside Admin names.
  - **Unticked:** Admins sign in without a PIN too. You confirm a warning and type your Admin PIN. Anyone on your network could then sign in as an Admin and read every conversation.
- While PINs are off for everyone, each person's own No PIN box is greyed out.
- **Turning it back off** brings back each person's own setting. Anyone who never set a PIN chooses one at their next sign-in.

### Other sign-in settings (Admins)
- **Auto sign-out:** Never (to start), or after 15 minutes, 1 hour or 4 hours with no activity, on every device. Children in Simple view are never signed out this way.
- **Ask for an Admin's PIN to choose any person on a new device or browser** (off to start). See **Devices** below.
- **Admins can read all conversations** (on to start). See **Who sees what** below.
- **Switch person / Sign out:** click your name button (top right). Not shown for children in Simple view.

## Who sees what
- **Members** see only the conversations they are in.
- **Admins (⭐)**: it depends on the setting **⚙ › 🔑 Sign-in › Admins can read all conversations**:
  - **On (to start): Admins see every conversation.** Their list has an extra section, **⭐ All conversations (Admin)**, with every direct message and group they're not in. Opening one shows a grey bar: **"Viewing as Admin — read-only."** Admins can't send or react there, and they don't show in "Seen by" or mark messages as read. They can still delete a message or picture. The sign-in screen and ℹ️ About say **"Admins can read all conversations on this server."**
  - **Off: Admins see only the conversations they are in, like everyone else.** Direct messages and groups they aren't in don't show at all: no ⭐ All conversations section, nothing in search (the **All conversations (Admin)** box is gone), and they can't be opened, exported, renamed or deleted by an Admin, or chosen in ⚙ › 📡 Radios › Meshtastic. The sign-in screen and ℹ️ About say **"🔒 Admins can't open chats they aren't in. Only the people in a chat can read it."**
  - **Changing it** (either way) shows a warning and asks for your Admin PIN. Turning it back **on** shows everything again; nothing is deleted. The change is written in the app's log.
  - **It is not encryption.** The messages are still saved on nomad1 and in the backup files, so anyone who can log in to nomad1 itself (SSH), or has a backup file, can still read them. Exports by an Admin (**Export ▾ › Full backup**) still contain everything. Keep nomad1's password and your backup files safe.
  - The 📡 (name) radio inbox chats always include the Admins, so Admins see those either way.
  - To take part in a conversation, someone in it adds them.
- **Admins** also manage people and PINs (⚙ › People), sign-in settings, message cleanup and backups. There is always at least one Admin.
- **Deleting a person** (⚙ › People › Delete) asks whether to **keep their old messages** (shown as "Name (former member)") or **delete their messages and pictures too** (which also deletes their direct message conversations).

## Simple view (for children)
Turn it on with the **Simple view** checkbox beside a person in **⚙ › 👥 People** (or ⚙ › 👥 People › Edit). It's saved on nomad1, so it applies on **every device** that person uses. Admins can't be in Simple view. Hover over the checkbox (or tap its ❓) to see what it does.

**What changes for them:**
- **No 🔄 Switch person or 🚪 Sign out** in their name menu, and **auto sign-out never signs them out**. In N-Messages, ⚙ › This device has no **Server › Switch…**, **When switching servers** or **Remove from this phone**.
- **No 🗑 Delete** on their own messages or pictures. An Admin can still delete anything.
- **Editing:** ✏️ Edit shows only for the minutes the Admin set. The message menu says *"⏱ You can edit this for 12 more min"*, then *"Too late to edit (15 minutes)"*.
- **Emojis:** the emoji picker shows *"🙂 12 of 20 left"*. Reactions count too (each one added is 1; taking one off doesn't give it back). When none are left:
  - the picker says *"🚫 No more emojis for 4 minutes."* and is greyed out, the 👍 ❤️ 😂 reaction buttons are greyed out, and `:` shortcuts and `:)` don't turn into emojis;
  - emojis typed on the keyboard (or pasted) that go over the limit are **taken out**, and the rest of the message is sent, with a note: *"2 emojis were taken out — you can send more in 4 minutes."* If nothing would be left, the message stays in the box.
- Everything else works as usual: new chats and groups, pictures, search, export, sounds, ❓ Help.
- nomad1 checks all of this too, so a browser can't get around it. N-Messages checks offline as well; anything over the limit is taken out (or refused) when the phone syncs, with a notice.

**The limits** (⚙ › 👥 People › **Simple view (for children)**, for everyone in Simple view):
- **Children can edit a message for [15] minutes after sending it.** Type 0 to 10080 (one week); **0 = no editing**.
- **☑ Children can send up to [20] emojis every [10] minutes.** Type 0 to 1000 emojis and 1 to 1440 minutes; untick for no limit. The count frees up as older emojis pass the time.
- Click **Save**.

## Devices (Admins)
**⚙ › 👥 People › 📱 Devices** lists every browser and phone that has signed in: its name (for example *💻 Firefox on Mac* or *📱 Google Pixel 7 · N-Messages*), whether it's signed in, when it was last seen, and **whose device** it is.
- **Whose device:** pick a person, or **— ask on the device —**. Whoever is signed in there is signed out, and the device shows "Who's using this device?" (with only that person if they're in Simple view).
- **Remove** forgets the device (and signs it out).
- **A child's device** (the person is in Simple view) shows only that child on "Who's using this device?", and signs them straight back in if they need no PIN. **🔒 Someone else…** shows everyone, but signing in as someone else needs **an Admin's PIN** (an Admin can also just type their own PIN when signing in as themselves).
- **How devices are recognized:** N-Messages by Android's ID for the app, which stays the same after reinstalling or clearing its data (it changes only after a factory reset). A browser by a code kept in the browser: clearing the browser's data, or a private tab, counts as a new device.
- **⚙ › 🔑 Sign-in › Ask for an Admin's PIN to choose any person on a new device or browser** (off to start): a device nomad1 hasn't seen needs an Admin's PIN before anyone signs in. Devices already used keep working.
- Devices not seen for **90 days** are removed by themselves (checked every night).

## Unused people (Admins)
**⚙ › 👥 People › Unused people**, for everyone on this server:
- **☑ Delete people who haven't used Nomad Messages in [365] days.** Change the number (30 to 3650) and click **Save**. If the new number would delete someone tonight, it asks first: *"Saving 90 days will delete 2 people tonight: TJ, Grandpa. Their messages stay for everyone else."*
- **What counts as using it:** signing in, opening Nomad Messages in a browser or opening N-Messages, sending a message, reacting, reading a conversation, or replying from a notification. **N-Messages checking for messages in the background does not count**, so a phone left signed in doesn't keep someone forever.
- **Admins are never deleted this way**, so there's always someone to manage the server.
- **Their messages stay for everyone else:** group chats and Everyone keep their messages, and direct messages with them stay for the other person. They show as "TJ (former member)". It's the same as ⚙ › People › Delete with **Keep their old messages**.
- The person can't sign in anymore, and N-Messages on their own phone removes its copy the next time it connects. Their profile picture is deleted.
- **When:** every night at about 3 AM, right after the nightly backup (so that backup still has them). Only a restore from backup can undo it.
- **Warning to Admins:** from 7 days before, when an Admin signs in (once a day) a box says *"TJ will be deleted in 5 days for not using Nomad Messages. Their messages stay for everyone else."* with **OK** and **Keep TJ**. **Keep TJ** resets TJ's Last used date to today.
- People who never sign in are counted from the day they were added.

## Web only (no Android app)
You don't have to build N-Messages. Without it, Nomad Messages works fully in any browser (computers, phones and tablets), and nothing mentions Android: no Get N-Messages box or menu item, no Android row in About, no 📦 Android app tab, no Android Help topic, and http://nomad1:8580/android says "Not found". If you build N-Messages later, all of it appears by itself. (The empty folder `/opt/project-nomad/storage/nomad-messages/android` is still made; it's where the app goes.)

## N-Messages (Android app)
N-Messages is Nomad Messages on Android phones and tablets, with notifications when the app is closed, Reply and Mark as read on the notification, and everything kept on the phone so it works away from home. It's built on nomad1 with the N-Checklist builder; see **N-Messages - Install Directions.html** in `n-messages-1.0.4.zip`. Install this server update (1.2.1) first. **N-Messages 1.0.6** fixes the app checking nomad1 many times a second after anyone typed; 1.0.5 fixed reaction notifications disappearing; 1.0.4 notifies you when someone reacts to your message; 1.0.3 showed reactions inside the bubble; 1.0.2 added Simple view and is remembered by nomad1 even after it's reinstalled. **N-Messages 1.0.1** adds custom notification sounds: N-Messages sounds, your 🎵 My sounds from nomad1, any sound on the phone or an audio file, Silent or Vibrate only, per phone and per chat.

## Message cleanup (Admins)
**⚙ › 🧹 Message cleanup** deletes old messages and pictures automatically, for everyone, to save space.
- **Delete messages older than:** Never (to start), 30 days, 90 days, 6 months, 1 year or 2 years.
- **Delete pictures older than:** the same choices. The message text stays, with a small "Picture removed (older than 90 days)" note.
- **Keep pinned conversations:** conversations anyone has 📌 pinned are never cleaned up.
- It shows the space used now, for example *Messages 4.2 MB · Pictures 610 MB*.
- **Save…** first tells you exactly what will happen, for example *"This will delete 1,204 messages and 318 pictures that are old enough right now, for everyone."* A backup is made before anything is deleted.
- After that it runs **every night at about 3 AM**, right after the nightly backup.

---

## Import / Export / Backup / Restore

### Export ▾ (top bar)
- **Export conversation as a web page (.zip):** the open conversation as `conversation.html` with a `pictures` folder. Unzip it and double-click the HTML file. Members can export only conversations they're in, and Admins can export any.
- **Export conversation as text (.txt):** just the words, with names and times.
- **(Admins) Export Full Backup (.zip)…:** everything (see below). It first shows the **What's in this backup** box, then **⬇ Download Backup** saves it to this computer. Copy it off nomad1 now and then (USB stick, another computer).

### Import ▾ (top bar, Admins)
- **Restore Full Backup file…:** choose a `nomad-messages-backup-….zip`. A box says exactly what will happen: *"This will REPLACE all people, conversations, messages and pictures for everyone with the backup from Nov 29, 2026 9:14 PM (5 people, 12 conversations, 3,410 messages, 210 pictures). A safety backup of your current data is made first."* Click **Restore** or **Cancel**. Afterwards **everyone signs in again**.
- **Restore from a backup on nomad1…:** the same as ⚙ › Backups › Restore from Backup.

### The "What's in this backup" box
**💾 Back Up Now** and **Export Full Backup** show this box first. Nothing is saved until you click its button.
- **Included:** people (with colors, Admin setting, Simple view, scrambled PINs, PIN settings and their own 🎵 sounds), the devices list, conversations and members, messages with replies, reactions and who read what, all pictures (plus profile and group pictures), and settings.
- **Not included:** who is signed in on which device, each device's own sound and mute choices, and earlier backups.
- **Size**, and **where it goes**. For Back Up Now it says how many backups are kept and, if you already have that many, which oldest one will be deleted to make room.
- **Backups contain every message and picture. Keep backup files private.**

### Automatic backups (⚙ › 💾 Backups, Admins)
- Saved on nomad1 **every night** (if anything changed), **before every restore**, and **before a message-cleanup change**. **💾 Back Up Now** makes one right away.
- **Backups to keep: 5** to start (1 to 50). The oldest are deleted first. The total size is shown.
- **↺ Restore from Backup…:**
  1. Pick a backup (date, reason, how many people, conversations and messages, size).
  2. Click **Next…**, read the summary, then click **Restore**.
  - A safety backup of your current data is made first.
  - The backup you chose isn't deleted during cleanup.
- **Download** beside each backup saves it to your computer.

---

## Your data is safe on rebuild
Everything is stored in `/opt/project-nomad/storage/nomad-messages`:
```
data/messages.json   people (scrambled PINs), conversations, messages, reactions, settings
data/pictures/       pictures (each one full size plus a small thumbnail)
data/sessions.json   which browsers and phones are signed in (not in backups)
data/server.json     this server's hidden ID, used by N-Messages (not in backups)
data/mesh-positions.json  the radios' latest positions and 3-day trails, both networks (not in backups)
                     (radio settings, radio matches, catch-up and messages waiting for either radio are in messages.json)
data/sounds/         everyone's own sounds (My sounds)
android/             the N-Messages app (APK) and its change log, offered at /android
backups/             automatic and manual backups (.zip)
```
The program lives inside the image (`/srv/nomad-messages`), never in this folder. Rebuilding or installing a new version never touches your data. Saves are written to a temporary file first and then swapped in, so a power cut can't leave a half-written file. A file that can't be read is kept as `messages.json.broken-<date>`.

Backup file names use UTC time (7 hours ahead of Arizona). The app itself shows your local time. The nightly jobs use the time zone of the Admin's browser.

## Limits to know
- Live messaging works for devices that can reach nomad1 (your network).
- In a browser, sounds and the unread number work only while Nomad Messages is open in a tab. For notifications with the app closed, use **N-Messages** on Android.
- If Wi-Fi drops, the dot turns red and the app keeps retrying. A message that couldn't be sent stays in the box so you can press Send again.
- **MeshCore:** one base radio. About 150 bytes per radio message. Direct messages only reach radios the base radio has as contacts (heard their Advert). Only one program at a time can use its bridge's port (4404).
- **Meshtastic:** one base radio. About 200 bytes per radio message; pictures, edits, deletes and reactions don't go over the radio. LoRa is slow and shared with everyone nearby, so keep radio chats short. Only one program at a time can use the bridge's port 4403. The bridge (1.0.1) refuses other computers on the network unless you add them with `ALLOW=`; a computer you allow pushes Nomad Messages off until it reconnects (within a few minutes).

## Ready-made image and quick install (optional)
GitHub builds two ready-made images from each release, so others (and you, if you like) can install without building:
- `ghcr.io/xxentre/nomad-messages:X.Y.Z` (and `:latest`), the app;
- `ghcr.io/xxentre/nomad-mesh-bridge:A.B.C` (and `:latest`), the radio bridge.

They're **Intel/AMD only** (nomad1 is Intel/AMD). They have exactly the same code as the zip, so your data works with either. Downloading them needs the internet once. On an ARM computer (Raspberry Pi), build it yourself as in Steps 1–10.

### Quick install for others
This is what the README on GitHub tells people. In a terminal on their NOMAD computer:
```bash
curl -fsSLO https://raw.githubusercontent.com/xxentre/nomad-messages/main/scripts/install.sh
less install.sh
sudo bash install.sh
```
`less` shows the script before it runs (press **q** to leave). The script:
1. checks for an Intel/AMD computer, Docker and Project NOMAD;
2. makes `/opt/project-nomad/storage/nomad-messages` (an existing one is kept);
3. downloads the newest image (or a given version: `sudo bash install.sh 1.3.0`);
4. starts the **automatic radio bridge** (no questions): base radios can be plugged in now or any time later, and it finds them by itself (Meshtastic on port 4403, MeshCore on 4404). It says which radios it found, asks before replacing an older bridge, and warns if another container may be holding a radio;
5. prints what to type into Nomad's **Add App** (the Docker Image with its exact version, like `ghcr.io/xxentre/nomad-messages:1.3.0`), and which radios to turn on in ⚙ › 📡 Radios.

It never deletes messages or backups, never stops before step 5, and it's safe to run again. `sudo RADIO=none bash install.sh` skips the bridge.

### Switching nomad1 to the ready-made image (optional)
You don't have to: `local/nomad-messages` keeps working. Switching means updates are just a download. The data folder stays the same, so nothing is lost.

**SSH tab** (the script is already on nomad1 from Step 1):
```bash
sudo bash ~/nomad-messages/scripts/install.sh 1.3.0
```
- When it asks **Replace it with the automatic bridge?**, answer **n** to keep your bridge (a `local/nomad-mesh-bridge:1.1.0` from Step 10i works the same), or **y** to use the ready-made one.
- It ends with the **Docker Image**: `ghcr.io/xxentre/nomad-messages:1.3.0`.

**Firefox:** open **http://nomad1:8080**, edit **Nomad Messages**, change the Docker Image to `ghcr.io/xxentre/nomad-messages:1.3.0`, then save and restart. Press **Cmd+Shift+R** in the browser. The bottom of ⚙ Settings still says **Nomad Messages 1.3.0**.

**Updating later with the ready-made image:** in the SSH tab run `sudo bash ~/nomad-messages/scripts/install.sh X.Y.Z` (answer **n** to keep your bridge, or **y** to update it too), then change the Docker Image in Nomad to `ghcr.io/xxentre/nomad-messages:X.Y.Z`. (The script on nomad1 comes from the newest zip; you can also download it again as in the Quick install.)

**Going back to building it yourself:** build `local/nomad-messages:X.Y.Z` as in Step 5, then change the Docker Image back in Nomad.

## Updating later (when a new version comes)
Don't run these now. They show the pattern for a future version: replace **X.Y.Z** with the new version number from its zip. The new version's own directions will have the exact commands.

Mac tab:
```
cd ~/Downloads && rm -rf nm-new && unzip -q nomad-messages-X.Y.Z.zip -d nm-new
scp -r nm-new/nomad-messages admin1@nomad1:~/
```
SSH tab:
```
cd ~/nomad-messages && sudo docker build -t local/nomad-messages:X.Y.Z .
```
Then edit **Nomad Messages** in Nomad, change the Docker Image to `local/nomad-messages:X.Y.Z`, then save and restart. Press **Cmd+Shift+R** in the browser.

**nomad-mesh-bridge** only needs updating when its own version changes (the zip's directions say so). Then, in the SSH tab, replace **A.B.C** with its new version:
```
cd ~/nomad-messages/mesh-bridge && sudo docker build -t local/nomad-mesh-bridge:A.B.C .
sudo docker rm -f nomad-mesh-bridge
sudo docker run -d --name nomad-mesh-bridge --restart unless-stopped -v /dev:/dev:ro --device-cgroup-rule 'c 188:* rmw' --device-cgroup-rule 'c 166:* rmw' -e MODE=auto -p 4403:4403 -p 4404:4404 -p 4405:4405 local/nomad-mesh-bridge:A.B.C
```
Add back any `-e IGNORE=…` or `-e ALLOW=…` you used.

Nomad Messages reconnects to the radios by itself.

## Cleaning up old versions
After an update works, remove the old version so it doesn't take up space. Your messages, people, settings, backups and the signing key are never touched.

**All apps at once (recommended):** use **Nomad Cleanup** (`nomad-cleanup-1.0.2.zip`, with its own Install Directions). In the SSH tab, `sudo sh ~/nomad-cleanup.sh` shows what it would remove, and `sudo sh ~/nomad-cleanup.sh --delete` removes it after you type `yes`. It keeps the newest version of every app, anything a container uses, and the Android builder.

**Just Nomad Messages, by hand (SSH tab):**
```bash
sudo docker ps --format '{{.Image}}   {{.Status}}' | grep nomad-messages
sudo docker images local/nomad-messages
```
The first line must show the newest version (`Up`). Then remove each older version listed, for example:
```bash
sudo docker rmi local/nomad-messages:1.0.0 local/nomad-messages:1.0.1 local/nomad-messages:1.0.2 local/nomad-messages:1.0.3 local/nomad-messages:1.0.4 local/nomad-messages:1.0.5 local/nomad-messages:1.0.6 local/nomad-messages:1.0.7 local/nomad-messages:1.1.0 local/nomad-messages:1.1.1 local/nomad-messages:1.1.2 local/nomad-messages:1.2.0 local/nomad-messages:1.2.1 local/nomad-messages:1.2.2
sudo docker image prune -f
```
`No such image` for a version you never built is fine. Don't use `docker system prune -a`: it would also remove `local/checklist-android-builder:1.0` and stopped apps' images.

**Ready-made images (`ghcr.io/...`):** Nomad Cleanup only tidies `local/...` images, so remove old ready-made versions by hand (SSH tab):
```bash
sudo docker ps --format '{{.Image}}   {{.Status}}' | grep -e nomad-messages -e nomad-mesh-bridge
sudo docker images ghcr.io/xxentre/nomad-messages
sudo docker images ghcr.io/xxentre/nomad-mesh-bridge
```
The first command shows the versions in use (keep those). Remove each older version listed: replace **X.Y.Z** with that older version (for example, once 1.2.2 is running, `1.2.1`):
```bash
sudo docker rmi ghcr.io/xxentre/nomad-messages:X.Y.Z
sudo docker image prune -f
```
**"image is being used by running container"** means Nomad (or a bridge) still uses it: keep it. After switching nomad1 to the ready-made image, the old `local/nomad-messages` images can go as above (Nomad Cleanup keeps the newest `local/` one; remove it by hand once Nomad uses `ghcr.io/...`).

**nomad-mesh-bridge:** Nomad Cleanup keeps it while it's running (a container uses it). After switching to the automatic bridge 1.1.0 (Step 10i), check it's the only bridge and it's running, then remove the older images:
```bash
sudo docker ps -a --filter name=nomad-mesh-bridge --format '{{.Names}}   {{.Image}}   {{.Status}}'
sudo docker rmi local/nomad-mesh-bridge:1.0.0 local/nomad-mesh-bridge:1.0.1 local/nomad-mesh-bridge:1.0.2
```
There must be one line, `nomad-mesh-bridge   local/nomad-mesh-bridge:1.1.0   Up …`. If `nomad-mesh-bridge-meshcore` is still listed, remove it: `sudo docker rm -f nomad-mesh-bridge-meshcore`. `No such image` means it's already gone. With the ready-made bridge (installed by the script), remove older ones with `sudo docker rmi ghcr.io/xxentre/nomad-mesh-bridge:1.0.1 ghcr.io/xxentre/nomad-mesh-bridge:1.0.2` once the bridge shows `ghcr.io/xxentre/nomad-mesh-bridge:latest` (1.1.0) and `Up`.

**Old containers from other radio tools** (for example a stopped `meshtastic-bridge` from MeshMonitor's serial bridge): if you no longer use them, remove them so they can't start again and take the radio: `sudo docker rm meshtastic-bridge` (use the name `sudo docker ps -a` shows).

**No longer using one network:** untick **Use this radio** in that box in ⚙ › 📡 Radios and Save, and unplug that base radio. The automatic bridge stays for the other one.

**No radios at all any more:** untick both boxes, then remove the bridge and its images:
```bash
sudo docker rm -f nomad-mesh-bridge
sudo docker rmi local/nomad-mesh-bridge:1.1.0 local/nomad-mesh-bridge:1.0.2 local/nomad-mesh-bridge:1.0.1 local/nomad-mesh-bridge:1.0.0
```
(or `ghcr.io/xxentre/nomad-mesh-bridge:latest` and its version tags, for the ready-made bridge). Radio messages already in your chats stay either way.

**On the Mac (Mac tab):** delete the older `nomad-messages-*.zip` files and the unzipped `nm1…` folders in Downloads; keep the newest zip.

## Troubleshooting (SSH tab)
Check that the app is running:
```bash
sudo docker ps --filter ancestor=local/nomad-messages:1.3.0
```
Read its log. A good start shows `Nomad Messages 1.3.0 listening on port 8580 (data in /app)`. With the radio on, it also shows `Meshtastic: connected to …`.
```bash
sudo docker logs $(sudo docker ps -q --filter ancestor=local/nomad-messages:1.3.0)
```
See what's saved:
```bash
sudo ls -l /opt/project-nomad/storage/nomad-messages/data /opt/project-nomad/storage/nomad-messages/backups
```
- **List the people:**
  ```bash
  sudo docker exec $(sudo docker ps -q --filter ancestor=local/nomad-messages:1.3.0) python3 /srv/nomad-messages/server.py list-people
  ```
- **Every Admin forgot their PIN** (or someone needs a reset and no Admin is around): this sets a temporary PIN while the app is running. Put the person's name in the quotes and the temporary PIN after it. It takes up to 5 seconds. They choose a new PIN when they sign in.
  ```bash
  sudo docker exec $(sudo docker ps -q --filter ancestor=local/nomad-messages:1.3.0) python3 /srv/nomad-messages/server.py reset-pin "Mom" 2468
  ```
- **N-Messages (phone or Mac) stops responding to clicks or taps on the chat list, + New or the name button:** that was the typing-counter problem fixed in 1.0.7. Install 1.0.7 and update N-Messages (Android 1.0.6, Mac 1.0.1). Until then, restarting Nomad Messages helps until the next person types:
  ```bash
  ID=$(sudo docker ps --format '{{.ID}} {{.Image}}' | awk '/nomad-messages/{print $1}')
  sudo docker restart $ID
  ```
- **The dot stays red ("Offline – retrying"):** the app isn't running, or this device can't reach nomad1.
- **No note when someone reacts:** check ⚙ › This device › 🔔 Tell me when someone reacts to my messages is ticked on that device, the chat isn't 🔕 muted, and the reaction is on **your** message.
- **📡 Meshtastic says 🔴 Not connected: nothing is listening on 172.…:4403:** the bridge isn't running. Check it, and read its log:
  ```bash
  sudo docker ps -a --filter name=nomad-mesh-bridge --format '{{.Names}}  {{.Status}}'
  sudo docker logs --tail 20 nomad-mesh-bridge
  ```
  - `no radio plugged in yet` or `… radio lost … (unplugged)` (1.1.0, automatic): plug the radio in; the bridge picks it up within a few seconds.
  - `waiting for the radio …` (1.0.2): the radio is unplugged, or not found by its name. Plug it in and check `ls -l /dev/serial/by-id/`. The bridge picks it up by itself when it's back. If its name changed (another USB socket or cable chip), start the bridge again with the new name (10b and 10d, after `sudo docker rm -f nomad-mesh-bridge`).
  - `radio not found … exiting` (and Status `Restarting`): an older bridge (1.0.1). Update it (Step 10i).
  - `No such container`: do Step 10d.
- **🔴 Not connected: … didn't answer** (or a timeout): something else is on port 4403, or the address isn't `auto`. Set **Address** to `auto` and **Port** to `4403` and Save. To check from nomad1: `sudo docker exec $(sudo docker ps -q --filter ancestor=local/nomad-messages:1.3.0) python3 -c "import socket;socket.create_connection(('172.17.0.1',4403),3);print('ok')"`.
- **Connected, but nothing comes in from the other radios:** all radios must have the same **region**, **LoRa preset** and **channel** (name and key) as the base radio. In the Meshtastic app on a T1000-E phone, check the base radio shows in the node list. In ⚙ › 📡 Radios › Meshtastic › 💬 Chats, check that channel is linked to a chat.
- **The radio connects for a minute or two, then drops** (and the bridge log says `new connection from 172.17.0.1 replaces the old one` again and again): two programs are using one radio, for example Nomad Messages and MeshMonitor, or MeshMonitor with two sources on the same port. That's bridge 1.0.1. Update it (Step 10i), then use one program per radio (❓ Help › **One program per radio**).
- **⚙ › 📡 Radios says "Another program is using this radio"** (and the bridge log says `refused … another program is using the radio`): something else has the radio, for example MeshMonitor, the Meshtastic web app, or a program you allowed with `ALLOW=`. Stop the other one, or give each program its own radio. Nomad Messages connects by itself within a few minutes once the radio is free.
- **The radio keeps resetting** (`sudo dmesg | grep -i -e ttyUSB -e ttyACM -e disconnect | tail` shows many `disconnect` lines, or the radio comes back as `ttyACM0` instead of `ttyUSB0`): try another USB cable, plug it straight into nomad1 (not through an unpowered hub), and update the radio's firmware. Bridge 1.0.2 reconnects by itself after each reset.
- **⚙ › 📡 Radios says "the radio hasn't answered in 30 s"** (or the bridge log says `is this a MeshCore radio?`): the radio is in the wrong box, for example a MeshCore radio in the Meshtastic box. Use the box for the firmware that's on the radio (MeshCore's bridge is on port 4404). With the quick-install script, run it again, choose the right firmware and answer **y** to replace the bridge.
- **Two radios with the same name** (one line in `ls -l /dev/serial/by-id/` for two radios): the automatic bridge (1.1.0) tells them apart by itself. With the 1.2.x way, name them by USB socket (`/dev/serial/by-path/`).
- **The Meshtastic (or MeshCore) box says "no … radio is plugged into the NOMAD computer":** the automatic bridge has no radio of that firmware right now. Check `sudo docker logs --tail 20 nomad-mesh-bridge`: is the radio listed as `… radio on …`? If it says `didn't answer as a Meshtastic or MeshCore radio`, the radio is still starting up or has other firmware (MeshCore needs **Companion USB**): unplug it, wait 5 seconds, plug it back in.
- **A radio runs the other firmware than the box:** ⚙ › 📡 Radios shows **Move it to the … box**. Press it.
- **`a second MeshCore radio was found … only one is used`:** two base radios with the same firmware. Only one is used per network; unplug the other (or flash it with the other firmware).
- **The top line of ⚙ › 📡 Radios (🔎 found) doesn't show:** the bridge isn't the automatic one (1.1.0 with `-e MODE=auto` and `-p 4405:4405`). Do Step 10i.
- **📍 Positions: a radio says "No answer" or "Answered without a location":** its MeshCore app doesn't allow telemetry requests, or location, for the base radio (Step 10B-10). After changing it, press **📍 Check my radio** (or **📍 Locate now**).
- **The bridge log says `refused 192.168.…`:** a computer on your network tried to use the base radio, and the bridge turned it away (1.0.1 and newer). That's expected. To allow a computer you trust, see **10d** (`ALLOW=`).
- **The bridge log says `refused` with the address of Nomad Messages itself** (Meshtastic stays 🔴 and the log shows `refused 10.…` or `refused 192.168.…` every minute): your Docker uses other addresses than `172.16–31.x.x`. Find Nomad Messages' address, then start the bridge again with it in `ALLOW=`:
  ```bash
  sudo docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' $(sudo docker ps -q --filter ancestor=local/nomad-messages:1.3.0)
  ```
  Use the address shown (for example `ALLOW=10.0.5.3`) in the `docker run` line in 10d.
- **Admins can't find a conversation:** check ⚙ › 🔑 Sign-in › **Admins can read all conversations**. When it's off, Admins only see chats they are in. The sign-in screen and ℹ️ About say which way it is set.
- **MeshCore says 🔴 Not connected: nothing is listening on 172.…:4404:** the MeshCore bridge isn't running, or the port isn't 4404. Check it:
  ```bash
  sudo docker ps -a --filter name=nomad-mesh-bridge-meshcore --format '{{.Names}}  {{.Status}}'
  sudo docker logs --tail 20 nomad-mesh-bridge-meshcore
  ```
  `No such container`: do Step 10B-4. `radio not found`: plug the radio in and check 10B-3.
- **MeshCore connects but says "the radio didn't answer", or nothing happens:** the base radio has **Companion Bluetooth** (or repeater) firmware instead of **Companion USB**. Flash Companion USB (10B-1).
- **⚠️📡 "not a contact on the base radio yet":** that radio's Advert hasn't been heard. Send an Advert from it (MeshCore app › Advert, Flood), then click the mark to send again.
- **A MeshCore radio isn't in 📻 Radios:** same: send an Advert from it and press ↻ Refresh. Check every radio has the same radio settings (frequency, bandwidth, SF, CR) as the base radio shown in the MeshCore box.
- **MeshCore channel messages don't arrive:** the radios and the base radio must have the same channel (name **and** key). Check the channel is linked to a chat in the MeshCore box's 💬 Chats.
- **"Port 4403 is Meshtastic's":** with both on, MeshCore needs its own bridge and port (4404). With only one base radio, untick Meshtastic first.
- **Catch-up sends nothing:** check it's ticked and saved (⚙ › 📡 Radios › 🔁 Catch-up), the radio is linked to a person, and the radio was away at least as long as "Away for at least". Messages it already confirmed are skipped.
- **The base radio is plugged in but `ls /dev/serial/by-id/` shows nothing:** try a different USB cable (charge-only cables have no data wires) or another USB port, and check `sudo dmesg | tail`. In the Meshtastic app, check **Settings › Device › Serial** is on for the base radio.
- **⚠️📡 on messages to one person:** their radio wasn't heard (out of range, off, or no route). Hover for the reason; click the mark to send it over the radio again. ⚙ › 📡 Radios › Meshtastic › 📻 Radios shows when each radio was last heard and how many hops away.
- **A radio's message landed in the wrong chat:** a plain reply goes to the chat that last messaged that radio. Start with `@Name` or `#Group` to choose.
- **No sound:** click anywhere on the page once, check ⚙ › This device › sound isn't **Off**, check the chat's ⓘ panel sound isn't **Off**, and check the conversation isn't 🔕 muted.
- **"That sound is bigger than 1 MB":** use a shorter sound, or save it as MP3 at a lower quality.
- **About says "This page 1.0.1 – press Cmd+Shift+R":** the browser kept the old page. Press **Cmd+Shift+R** (Mac) or **Ctrl+Shift+R** (Windows).
- **A child is stuck on their device / someone else needs to use it:** an Admin opens ⚙ › 👥 People › 📱 Devices on any device and changes **Whose device** (or picks **— ask on the device —**). Or, on that device, tap **🔒 Someone else…** and type an Admin's PIN.
- **"That's not an Admin's PIN":** type the PIN of any Admin (5 wrong tries wait 1 minute).
- **"Update N-Messages to sign in":** "Ask for an Admin's PIN… on a new device" is on, and the phone has N-Messages older than 1.0.2. Update the app, or turn the setting off for a moment.
- **A child's emoji or edit limit seems wrong:** check ⚙ › 👥 People › Simple view (for children), then click Save.
- **Picture won't add:** use JPG, PNG, GIF or WebP. Export HEIC photos as JPEG first.
- **Restore by hand** (only if the app won't start): stop Nomad Messages in Nomad, then unpack a backup. Replace the file name with one from the `ls` list above.
  ```bash
  cd /opt/project-nomad/storage/nomad-messages
  sudo mv data data-old
  sudo mkdir data
  sudo python3 -c "import zipfile; zipfile.ZipFile('backups/nomad-messages-backup-2026-11-30_10-00-00-nightly.zip').extractall('data')"
  sudo rm -f data/info.json
  ```
  Start Nomad Messages again. Everyone signs in again. When it works, you can remove `data-old` with `sudo rm -rf data-old`.
- **Port already in use:** another app is on 8580. Stop it, or use another port in the Nomad form and in the Dockerfile (`PORT=`), and rebuild.
