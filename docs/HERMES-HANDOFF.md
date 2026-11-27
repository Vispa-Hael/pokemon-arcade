# Pokémon Arcade — handoff for Hermes

Prepared November 26, 2026. Repository locations and Git state below were checked against the local checkout. This report does not commit, push, or deploy anything.

## Start here: repository locations

| Item | Location |
| --- | --- |
| Authoritative local working copy | `F:\Pokemon Arcade` |
| GitHub repository | https://github.com/Vispa-Hael/pokemon-arcade |
| Git clone URL | `https://github.com/Vispa-Hael/pokemon-arcade.git` |
| Published arcade address | https://vispa-hael.github.io/pokemon-arcade/ |
| Current branch | `main` |
| Current local HEAD | `8b432b7527048bd8eadef89e186c79cb9e4ec592` |
| HEAD description | October 29, 2026 — Publish current Arcade games and consolidated battle platform |

**Use the existing local checkout to recover all current work.** Git reports 124 local status entries, including changes made after the last commit. A fresh clone will only contain committed and pushed work. The published arcade can also differ from the local version. Remote freshness and current website availability were not checked for this report.

This is one consolidated repository. No nested `.git` directory/file was found directly inside any `games/*` project, and Git lists one worktree. Separate historical War/Arena repository URLs have not been verified. Do not invent or assume a second repository is required.

Preserve the working tree. Inspect changes before doing anything that could replace files; do not reset, clean, or switch branches over the existing work. Read the applicable AGENTS.md and referenced policies before continuing development.

## Where the code lives

All paths in this section are relative to `F:\Pokemon Arcade`.

| Folder/file | What Hermes will find |
| --- | --- |
| `games/arena/` | Main merged battle game. This is the production runtime for trainer battles, bosses/raids, and War army battles. |
| `games/arena/game.js` | Actual combat rules, controls, Auto behavior, teams, armies, statuses and boss schedules. |
| `games/arena/index.html`, `style.css` | Battle interface and styling. |
| `games/arena/src/arena3d.js` | Three.js battle rendering, cameras and effects. |
| `games/arena/src/characters.js` | Pokémon model animation and character overlays. |
| `games/arena/assets/models/` | Local model payloads for the 53-species battle roster. |
| `games/battle-shared/` | Shared move/species data, dodges, movement profiles, tactics, abilities, sizing, deployment, environments and cinematic cameras. |
| `games/battle-shared/catalog.json` | Generated battle catalog. Find its source definitions before editing. |
| `scripts/build-battle-catalog.mjs` | Battle catalog builder and kit/move definitions. Also inspect `games/battle-shared/move-source.json` and `extra-kits.json`. |
| `scripts/build-battle-payloads.mjs` | Battle model packaging. |
| `games/pokemon-war/` | Retained original War source and data for reference. The published compatibility entry launches Arena army mode; avoid developing a second combat engine here by accident. |
| `src/` | Arcade launcher, game registry, shared services and browser saves. Some games live directly under `src/games/`. |
| `src/data/catalog.json`, `public/characters/` | Broader National Dex database and portraits. The documented 1,025 species / 1,351 forms are distinct from the 53 battle models. |
| `games/chess/`, `games/pokemon-skate/`, `games/pokemon-tank/`, `games/starting-eleven/` | Other game projects within this same repository. |
| `tests/` | Regression tests. `tests/helpers/arena-simulation.ts` exercises the actual Arena game logic with the renderer stubbed. |
| `.github/workflows/pages.yml` | GitHub Pages publishing workflow. |
| `scripts/package-legacy.mjs` | Packages the standalone games into the arcade build. |

Generated output includes root `dist/`, game build folders and `games/arena/assets/arena3d.bundle.js`. Edit source and rebuild rather than treating these outputs as the primary source code.

## Read these documents first

1. `README.md` — arcade setup, game inventory and public link.
2. `docs/BATTLE-MERGE.md` — main merge design, implementation history, verification and remaining work. It contains older progress snapshots; use the latest relevant workstream rather than an earlier count.
3. `docs/VOLCANIC-DUEL.md` — Mewtwo versus Charizard cinematic implementation and reproduction details.
4. `docs/GITHUB-HOSTING.md` — existing GitHub Pages hosting setup.

## Cinematic battle work

The user specifically requested using the existing coded Pokémon fight mechanics. Do not substitute Higgsfield-generated footage.

| Source | Purpose |
| --- | --- |
| `games/arena/desktop/mechanics-demo.cjs` | Battle mechanics demonstration recorder. |
| `games/arena/desktop/cinematic-duels.cjs` | Arcanine–Venusaur, Pidgeot–Aerodactyl and Gengar–Mewtwo cinematic recordings. |
| `games/arena/desktop/volcanic-duel.cjs` | Mewtwo–Charizard recording using real combat/Auto behavior and cinematic cameras. |
| `games/battle-shared/cinematic-volcano.ts` | Capture-only volcanic film set, lighting and effects. It does not add lava damage or replace combat rules. |
| `games/arena/assets/cinematic-volcano.bundle.js` | Generated capture-only stage bundle. |
| `docs/battle-merge-assets/` | Delivered videos, sampled images and capture reports. |

The latest volcanic film is `docs/battle-merge-assets/mewtwo-vs-charizard-volcanic.mp4`: 32 seconds, 1920×1080, 24 fps, with stereo sound. Earlier match videos are `arcanine-vs-venusaur.mp4`, `pidgeot-vs-aerodactyl.mp4` and `gengar-vs-mewtwo.mp4` in that same folder. Consult `docs/VOLCANIC-DUEL.md` before rebuilding or recording; local Electron and FFmpeg dependencies matter.

## Progress and remaining scope

The overall merge remains unfinished. The current documented movement milestone is **44 of 53 species with distinct movement implementations**. This is not a claim that 44 complete move kits, bosses and balance passes are finished.

Remaining documented species queue: **Gastly, Haunter, Onix, Rhyhorn, Rhydon, Chansey, Starmie, Electabuzz and Pinsir**. The user reversed an earlier request to skip Gastly and Haunter; both remain in scope. Gastly is the next documented species.

Other remaining work includes the complete roster/boss audit, balance, cinematic and War polish, physical-device performance checks, current desktop packaging, and an audit against the original requirements. Existing environment visuals include prototypes; do not assume lava/water hazard physics are implemented.

Historical verification recorded in the prior work: 1,040 tests across 128 files passed at the October 31 source milestone. The later capture-only volcanic addition passed root and explicit stage typechecks and video decoding, but the full gameplay suite was not repeated for it. These are historical results, not fresh checks performed for this handoff.

## Opening and checking the project

Run commands from `F:\Pokemon Arcade`:

```powershell
git status --short
git remote -v
git log -1 --oneline
npm run dev
```

Open `http://127.0.0.1:4173/`. README says dependencies are already installed on this machine. For a fresh machine, install root dependencies with `npm ci`, then use `npm run install:games` for the separate game projects; consult their package files for runtime requirements.

Useful root commands:

```powershell
npm run typecheck
npm test
npm run test:games
npm run build
```

`npm run build` builds the game projects, typechecks, builds the arcade and packages its standalone games into `dist/`. Let the build finish before running release checks. Stop the development server before `npm run preview`, because both use port 4173. Keep the same browser host/port when inspecting existing saves.

## Suggested first actions for Hermes

1. Open the existing checkout and inspect its uncommitted changes before relying on GitHub alone.
2. Read the current merge and volcanic handoff documents, then locate the actual source folders above.
3. Compare local source, committed source and published output if deployment is the next task; this report does not establish that they match.
4. Continue only the user's requested work. The handoff itself does not authorize discarding local changes, publishing, or replacing the existing game with generated footage.
