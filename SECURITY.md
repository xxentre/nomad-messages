# Security policy

## Supported versions

Only the newest release gets security fixes. Please update to it before reporting.

| Version | Supported |
|---|---|
| Newest release | ✅ |
| Older | ❌ |

## Reporting a vulnerability

**Please don't open a public issue for security problems.**

Use GitHub's private reporting: on this repository, open the **Security** tab, then **Report a vulnerability**. Only the maintainers see the report. Please include what you found, the steps to reproduce it, and which version you tested.

You should get a reply within 7 days. Once a fix is released, the report can be published as a security advisory, with credit to you if you like.

## What to know about Nomad Messages' security

- It's designed for a **trusted home or camp network**. Don't forward port 8580 (Nomad Messages), 4403, 4404 or 4405 (nomad-mesh-bridge) on your router or put them on the internet. It uses plain http on your network.
- **PINs keep people apart; they are not strong passwords.** 5 wrong PINs pause a name for 1 minute, but anyone on your network can try to sign in.
- **"Admins can read all conversations" is a rule in the app, not encryption.** Messages are stored unencrypted in `/opt/project-nomad/storage/nomad-messages` on the server and in backup files. Anyone who can log in to the server, or has a backup file, can read them.
- **Backups contain every message, picture and scrambled PIN.** Store them like any private file.
- **nomad-mesh-bridge** (1.0.1 and newer) accepts connections only from the server itself and its Docker apps. Adding addresses with `ALLOW=` lets those computers use the radio.
- **Radio channels** (Meshtastic and MeshCore) can be read by anyone with the channel's key; the public default channels' keys are known to everyone, and MeshCore hashtag channels' keys come from their names. Use a private channel for family chats. Direct messages between radios are encrypted for one radio (Meshtastic firmware 2.5 and newer; MeshCore per contact). MeshCore channel encryption is AES-128.
- **Passing messages between networks and catch-up** re-send messages over the air: a message passed on to a channel can be read by anyone with that channel's key.
- **Radio positions** are shared with Nomad Navigator only after an Admin turns it on, and only with the shared key.
