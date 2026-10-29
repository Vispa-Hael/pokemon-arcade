# Current battle consolidation - 2026-10-27

Eight games are visible in the hub. Nine stable route IDs remain registered because `pokemon-war` now aliases `arena`. The production War folder contains only a compatibility page opening Arena's War mode. Source `games/pokemon-war` and its tests remain reference material; explicit `npm run build:war` still works. Root builds no longer build or publish that separate runtime/model set. Arena/War share the source in `games/battle-shared` and the canonical Arena launcher. Existing player storage is retained. The dated migration notes below are historical.

# Consolidated game projects

Current status (2026-10-26): nine games are registered. Tank, War and Starting XI are available through the hub and included in production packaging. The dated move reports below describe their earlier migration state; their “not yet registered” statements are historical. Starting XI has since received the scoring/scouting changes documented in QUALITY-REFINEMENT.md.

## Starting XI move — 2026-10-25

`F:\Starting 11 Pokemon` was physically moved to `F:\Pokemon Arcade\games\starting-eleven`. All 16 files matched their pre-move SHA-256 hashes; the original folder is absent. Launch with `games/starting-eleven/Play Starting XI.cmd`; its relative paths and existing `http://127.0.0.1:8765` address are unchanged, preserving browser-save origin. Python remains required by its existing launcher.

Editable browser source remains in `games/starting-eleven/eleven/dist` and is explicitly retained by Git. Hosting metadata in `.openai` and the old deployment tarball are preserved locally but ignored. Original Git metadata, verified complete history bundle and file manifest are in `.cache/game-migration/starting-eleven/`; preserve that archive before clearing `.cache`. No nested Git repository was added to the canonical game source.

Validation checked syntax of all three gameplay scripts, local HTML asset references and Pokémon JSON. Gameplay was not changed or browser-tested. Starting XI is not yet registered in the Arcade hub. No commit, push or deployment was performed.

## Additional local moves — 2026-10-25

The remaining requested folders were physically moved, with all 77 files verified against pre-move SHA-256 hashes:

| Original location (now absent) | Current location |
| --- | --- |
| `F:\Pokemon Tank` | `F:\Pokemon Arcade\games\pokemon-tank` |
| `F:\Pokemon War` | `F:\Pokemon Arcade\games\pokemon-war` |
| `F:\Pokemon Capsule Monster` | `F:\Pokemon Arcade\work\capsule-reference\pokemon-capsule-monster` |

Tank's playable project remains in `games/pokemon-tank/poke-tank`; its `dist` contains the existing editable browser source and is explicitly retained by Git. Run `node games/pokemon-tank/poke-tank/test.cjs` from Arcade, or use `games/pokemon-tank/Play Pokemon Tank.cmd` to launch it at its unchanged localhost port 4178. War remains a standalone `games/pokemon-war/index.html` page. These two games are **not yet registered in the Arcade hub**; registration is a separate task. No gameplay or save formats were changed. Existing six-game registrations remain unchanged.

The Capsule Monster folder contains a console-game ISO and extracted reference data, not browser-game source. It is preserved under the existing ignored `work/capsule-reference` area and is excluded from Git, hub builds and hosting. Fire Ash and the previously consolidated games were not relocated in this additional move.

Tank's original Git metadata and a verified complete history bundle are preserved under `.cache/game-migration/additional/pokemon-tank.git` and `pokemon-tank-history.bundle`. This local archive also contains `before.json`, recording all 77 files and their old/new paths and hashes. Preserve the history archive before clearing `.cache`. Tank's old deployment tarballs and `.openai` hosting metadata were moved intact but excluded from Git. There is no nested Git repository in its canonical project.

Verification: all 16 Tank combat/crew checks passed; War's unchanged inline gameplay script compiles. Browser interaction/GPU/device testing of these two games was not performed. The old three folders were removed by the successful directory moves, so no further deletion is required. No commit, push or deployment was performed.

## Original six-game consolidation

Canonical source for all six registered games now lives in `F:\Pokemon Arcade`. The migration moved the complete Chess, Arena and Skate projects, including existing dependencies, assets, build outputs, audits and uncommitted Skate work. Mystery, Caravan and Capsule were already inside Arcade and were not relocated. Unrelated F-drive games and the Tracker were not part of this move.

| Game | Source / future task working directory | Hub adapter |
| --- | --- | --- |
| Who's That Pokémon? | `src/games/guess` | same folder |
| Jungle Caravan | `src/games/jungle-caravan` | same folder |
| Pocket Capsule Monsters | `src/games/pocket-capsule-monsters` | same folder |
| Pokémon Chess | `games/chess` | `src/games/chess` |
| Pokémon Arena | `games/arena` | `src/games/arena` |
| Pokémon Skate | `games/pokemon-skate` | `src/games/pokemon-skate` |

Each moved project keeps its own package manifest, lockfile, source, tests, rendering and standalone launch commands. Root Git now owns canonical source; there is no nested `.git` under `games/`. Runtime iframe boundaries, stable registry IDs and existing routes remain unchanged. The bridge is still opt-in; moving a project does not migrate it to shared services or certify mobile gameplay.

## Install, build and launch

Use Node 22.18+ (verified on 24.19). From the Arcade root:

```powershell
npm ci
npm run install:games
npm run build
npm run test:release
npm run dev
```

`install:games` runs each project's locked install with lifecycle install scripts disabled. This supports the browser builds without downloading Electron. To run/build Arena's optional desktop Electron application after a fresh install, run `npm rebuild electron` inside `games/arena`, then its existing desktop command. No Electron executable or desktop installer is included in the web release.

`build:games` builds Chess's worker/renderer, Arena's browser renderer, then Skate's browser build. Root `build` runs that step automatically, builds the hub and packages all three iframe games from **these canonical sources**. GitHub Actions installs their dependencies and uses the same build. There is no sibling-directory or old-snapshot fallback.

For local development after a fresh checkout, build the games once, then run `dev`. After editing a game's bundled renderer, rerun `build:games` (or its individual build command). The desktop Arcade launcher remains at `Play Pokemon Arcade.cmd`; the hub URL stays `http://127.0.0.1:4173/`. `preview` serves the packaged release; stop `dev` before using the same port.

`test:games` runs Chess's complete Node tests, Arena's gameplay smoke tests and Skate's Vitest suite. Root `npm test` runs only root `tests/`; it does not discover nested game tests with the wrong configuration. Root lint similarly leaves independent game source to its own tooling; Skate retains `lint` and `typecheck` commands. Chess and Arena do not currently define those commands.

## Packaging and path repairs

Development serves allowlisted browser files from `games/`; preview serves `dist/legacy/`. Source, package manifests and arbitrary node_modules files remain blocked through the legacy routes. Chess's two explicitly allowlisted Stockfish assets are mapped from its installed dependency during development and copied into the release with their license. The engine worker URL is relative to the child document so standalone, iframe and GitHub repository-subpath launches all resolve it correctly.

The complete current Chess page's supporting scripts and gym/animation/model assets are packaged, instead of the older snapshot's smaller file list. Arena's original renderer is split into ordered script parts for the static release to stay below GitHub's 100 MiB per-file limit; game source and mechanics are not translated. Its two asset-maintenance scripts now resolve the Arcade catalog relative to their location rather than hardcoding an F-drive path. Those scripts were not run; no data was reimported.

An existing incomplete Skate change called `renderer.cancelDrag()` without defining it, breaking reset and the source build. The missing method now ends the existing drag state; its UI regression and all gameplay tests pass. No simulation/balance rules were changed.

Generated dependencies, builds, the 183.5 MiB Arena renderer and generated Chess bundles are ignored in Git and rebuilt from source. Models, notices, source and lockfiles remain eligible for the Arcade repository. Old tracked `vendor/legacy` snapshots, including Arena's duplicate source copy, were moved to the local archive below. Optional snapshot commands can still create browser archives, but the build never reads them.

## Compatibility and preservation

Windows kept handles open on all three original folder containers, even after other windows were closed. Their **contents were physically moved**, and the original locations now contain per-directory junctions and per-file hardlinks to the canonical files. These are compatibility paths for existing shortcuts and open project references, not independent game copies. Do future work in the new canonical paths: an editor that atomically replaces a top-level file through an old hardlink can break that particular link. Once Windows releases the old containers, they can be replaced with single folder junctions in a separate cleanup. Arcade itself has no dependency on those old containers.

Before code repairs/building, SHA-256 verification confirmed all **405 game files** (including existing build outputs, excluding dependency caches and Git internals) were unchanged by relocation. Preservation records are local, ignored files under `.cache/game-migration/`:

- `before.json` and `verify.mjs`: pre-move hashes and verification tool. Later intentional repairs and rebuilt outputs naturally differ from this initial manifest.
- `compatibility-links.json`: exact old/canonical file and directory mappings.
- `pokemon-skate-history.bundle`: verified complete bundle of Skate's Git refs/history; existing uncommitted work was preserved in the moved tree, not committed into this bundle.
- `pokemon-skate.git/`: original complete Skate Git metadata, still accessible through the old `.git` junction. New canonical source belongs to the Arcade root repository. Keep this archive or export it elsewhere before clearing `.cache` if historical Skate metadata is needed.
- `legacy-snapshots/`: previous tracked browser snapshots and old duplicate source, preserved locally for reference.

No game browser storage, profile directory or save payload was moved or rewritten. Keep existing origins/ports to retain each browser's saves. Standalone Chess's local server and Edge profile remain unchanged; Arena remains session-based. Filesystem relocation alone does not transfer saves between the website and desktop, or between browser origins.

No commit, push, deployment, game-service adoption or desktop installer rebuild was performed by this migration. The public share link remains unchanged until publication is separately authorized.

## Verification

`tests/game-folders.test.ts` verifies canonical source containment, absence of nested Git repositories, all three current game entries and their script/style dependencies in development **and** production preview, Stockfish JS/WASM delivery, relative engine addressing and blocked private files. Existing Arcade tests remain the gates for the six routes, saves, controls and platform APIs. Run the full root suite, `test:games`, root/Skate lint and type checking, normal root `build`, and `test:release` after future structural changes. Real GPU/touch hardware QA remains game-specific.

Final migration verification (2026-10-24): **238 Arcade tests across 37 files passed**; all Chess test scripts passed (including 6,506 puzzle fixtures and real Stockfish startup); Arena's gameplay smoke suite passed; **61 Skate tests across 4 files passed**. Root and Skate type checking/lint passed, as did the normal combined production build, release verification (1,237 files, 396.4 MiB) and desktop launcher ownership/start/stop tests. Existing large-chunk warnings remain. No physical GPU/device certification or publication is implied.
