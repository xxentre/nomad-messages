# Third-party notices

Nomad Messages' own code is under the MIT license (see LICENSE). It includes these parts, each under its own license.

| Part | License | Where |
|---|---|---|
| QR Code Generator for JavaScript, © 2009 Kazuhiko Arase | MIT (notice at the top of the file) | `public/qr.js` |
| Emoji names and keywords from emojibase-data | MIT | `public/emoji.js` |

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

Nomad Messages has no other dependencies: the server and nomad-mesh-bridge use only Python's standard library, and the Docker images are built on the official `python:3.12-slim` image.

Nomad Messages talks to MeshCore radios using MeshCore's published companion protocol (MeshCore is MIT-licensed; no MeshCore code is included).

Meshtastic® is a registered trademark of Meshtastic LLC. Nomad Messages is not affiliated with or endorsed by Meshtastic LLC, the MeshCore project or Project NOMAD.
