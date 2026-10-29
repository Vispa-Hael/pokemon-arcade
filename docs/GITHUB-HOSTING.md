# GitHub hosting

The arcade now builds to a self-contained static dist/ folder, including snapshots of Chess and Arena. No desktop server or sibling folders are needed by visitors. The Tracker is excluded. Saves remain in each visitor's browser; desktop saves do not transfer to the website.

## Published arcade

Play and share [Pokémon Arcade](https://vispa-hael.github.io/pokemon-arcade/). Source is in [Vispa-Hael/pokemon-arcade](https://github.com/Vispa-Hael/pokemon-arcade).

Push verified changes to `main` to run **Deploy arcade to GitHub Pages**. The workflow installs root and game dependencies, builds current sources, checks packaged assets and the startup budget, and deploys `dist/`. Check the workflow for the pushed commit before treating that update as live. Visitors can refresh the page after deployment; their browser-local saves remain at the same origin.

The library has eight cards. Arena includes trainer battles, boss raids and War armies; the old War route remains compatible. Playability does not mean all planned battle polish is complete. See `RELEASE-2026-10-29.md` for this publication's verification scope.

## Build and verify locally

Run npm ci, npm run install:games, then npm run build and npm run test:release. Set ARCADE_BASE_PATH=/pokemon-arcade/ before building to test a repository subpath. The workflow obtains the base path from GitHub Pages automatically, supporting root/custom domains too. Hash routes need no server rewrite.

## Updating bundled games

Edit the canonical projects in games/chess, games/arena and games/pokemon-skate. Root npm run build builds and packages those current sources; no sibling directories or vendor snapshots are required on CI. Keep retained source READMEs, engine licenses and asset notices. Arena now uses a compact renderer and separately loaded per-species offline payloads; production entries receive content-hash revisions. War publishes only a compatibility entry into Arena. `test:release` enforces the single-entry War output, GitHub's 100 MiB file limit and the 1 GiB Pages site limit. See [folder migration](GAME-FOLDERS.md) for dependency installation, independent builds, compatibility links and preserved history.

## Desktop launch

Double-click Pokemon Arcade on the desktop, or Play Pokemon Arcade.cmd in F:\Pokemon Arcade. The shortcut starts/reuses the local server and opens the browser. Stop Pokemon Arcade.cmd stops launcher-owned servers.

## Current verification limits

Automated gameplay/platform, individual-game and packaging checks are documented in GAME-FOLDERS.md. Passing browser asset checks does not certify physical-device GPU or touch performance. No accounts, shared leaderboard, multiplayer service, or cloud saves are added.
