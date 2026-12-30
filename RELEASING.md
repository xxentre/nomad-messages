# Making a release

Each new version arrives as **nomad-messages-X.Y.Z.zip**. To publish it, after it's installed and working on the NOMAD server:

1. Copy the new files into your working copy (see *Every new version* in the GitHub setup guide).
2. `bash scripts/check-version.sh X.Y.Z` must say ✅.
3. Look over the changes: `git status`, then `git diff --stat`.
4. Commit: `git add -A` then `git commit -m "Nomad Messages X.Y.Z"` (signed automatically).
5. Tag: `git tag -s vX.Y.Z -m "Nomad Messages X.Y.Z"`.
6. Push both: `git push` then `git push origin vX.Y.Z`.
7. On GitHub: **Releases › Draft a new release**, choose tag `vX.Y.Z`, title `Nomad Messages X.Y.Z`, paste the release description (what's new, from *Changes in X.Y.Z* in the directions), attach **nomad-messages-X.Y.Z.zip**, and press **Publish release**.
8. Wait for the ready-made images: **Actions › image** starts by itself and should show a green ✓ in a few minutes. It builds `ghcr.io/xxentre/nomad-messages:X.Y.Z` and `ghcr.io/xxentre/nomad-mesh-bridge` from the tag and moves `:latest` to them. If it fails, open it and read the red step; you can re-run it with **Actions › image › Run workflow** (version `X.Y.Z`).

## Which number goes up (Semantic Versioning)

- **PATCH** (1.2.0 → 1.2.1): fixes only.
- **MINOR** (1.2.0 → 1.3.0): new features that keep working with existing installs and data.
- **MAJOR** (1.x → 2.0.0): a change that needs something more from people updating, beyond the usual steps (for example, data that must be converted).

nomad-mesh-bridge keeps its own version (`VERSION` in `mesh-bridge/bridge.py`); the directions say when it needs updating.

A version number is never reused, and a published tag is never moved. If a release has a problem, fix it in the next PATCH version.
