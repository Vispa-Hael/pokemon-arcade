# Pokémon Arcade

A local, independent arcade. Tracker is outside this project and has no runtime, data, or build dependency here.

**Play and share:** [Pokémon Arcade](https://vispa-hael.github.io/pokemon-arcade/). No installation or account is needed. Progress stays in each browser. The library contains Mystery, Jungle Caravan, Capsule Monsters, Chess, Skate, Tank, Starting XI and Arena; War is available inside Arena. Arena/War are playable prototypes and require WebGL 2. Desktop keyboard and mouse are recommended for testing action games; physical phone compatibility is not certified.

## Start locally

**Easiest on Windows:** double-click `Play Pokemon Arcade.cmd` in this folder. It opens the arcade and starts or reuses its local server. Use `Stop Pokemon Arcade.cmd` to stop a server created by that launcher. No terminal commands are needed. Node.js and dependencies must be installed (they are already present on this machine). A manually started dev server is stopped with Ctrl+C in its own terminal.


Node.js 22.18+ (tested on 24.19). From PowerShell:

```powershell
cd 'F:\Pokemon Arcade'
npm ci
npm run install:games
npm run build:games
npm run dev
```

Open http://127.0.0.1:4173/. On this machine dependencies are already installed. For the production build:

```powershell
npm run build
npm run preview
```

Stop the dev server before preview: both use port 4173. Keep the same host and port to retain browser saves. `npm run build` builds all games and creates a self-contained static `dist/`, including the iframe games. The GitHub Pages workflow uses the same build.

## Game folders

Eight current Arcade games and the retained War route identity have their source inside this repository:

- `games/chess`: complete Chess project, engine, models and tests.
- `games/arena`: unified trainer/raid/War battle runtime, renderer, local models, desktop packaging and tests; shared battle modules are in `games/battle-shared`.
- `games/pokemon-skate`: complete Skate project, assets, dependencies and tests.
- `games/pokemon-war`: retained original source/reference tests; the public War entry opens Arena army mode and no longer ships a separate engine/model set.
- `games/pokemon-tank`, `games/starting-eleven`: independent browser games, registered and packaged with the hub. Starting XI uses eleven single-pick rounds, position-aware scouting and soccer scoring in new drafts.
- `src/games/guess`, `src/games/jungle-caravan`, `src/games/pocket-capsule-monsters`: existing inline game source.

The iframe metadata/launch adapters remain in `src/games`. Development serves the canonical projects; production builds them rather than using old snapshots. Each external game retains its own package manifest, locked dependencies and standalone commands. No game-to-game imports or save migration are introduced. Arena supports manual/automatic trainer battles, raids and army scenarios with WebGL 2; Chess retains its artwork fallback. See [folder migration and compatibility details](docs/GAME-FOLDERS.md).

## Extend the arcade

Add `src/games/<id>/metadata.ts`, exporting default `GameDetails`, and `index.ts`, exporting a default `GameModule` from `src/shared/game.ts`. Metadata is discovered eagerly; the playable entry is imported only when its route opens. Share the metadata object with the playable module rather than duplicating it. Use route `/games/<id>` and provide `mount(host, context)`, returning cleanup for listeners, timers or renderers. Keep metadata DOM-free and avoid importing renderers or gameplay UI from it. Avoid game-to-game imports; route aliases share a canonical launcher in `src/shared`. An optional direct `aliasOf` registration preserves an old route while hiding its duplicate library card; missing targets and alias chains are rejected. The host injects `CharacterDatabase` and `PlayerServices`. Settings, saves and score recording are optional services; `saveVersion` documents the game's state version. Every game validates its own restored state. `npm run test:startup` checks the initial production dependency sizes after a build.

Request only the fields needed:

```ts
context.characters.getForm(25, ['types', 'stats']);
context.characters.getSpecies(25, ['displayName']);
context.characters.queryForms(['id'], { defaultOnly: true });
```

Species IDs, Pokémon variety/form IDs and individual instance UUIDs are distinct. A species variety list may reference forms outside the bundled snapshot; missing lookups return undefined. Null attributes mean unavailable, never a made-up zero. The model uses PokéAPI Pokémon-resource IDs for battle forms; cosmetic pokemon-form resources are not yet ingested.

## Character data

Current coverage: **1,025 species / 1,351 forms**, with **1,025 playable guessing entries** and **3,347 sourced trivia facts**. Every species has a local portrait, default form, stats, types and at least one hint. Source: [PokéAPI bulk tables](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv). See the National Dex coverage section below for exact availability, import/resume commands and remaining data gaps.

Species, Pokémon-resource forms and individual Pokémon IDs remain separate. The database exposes typed projected lookups and queries. Missing attributes remain null. Existing seeded data and original eight move-reference lists are preserved; this expansion does not supply new 3D models for the full roster. See [asset sources](public/characters/ASSET-SOURCES.md), [source license](docs/POKEAPI-LICENSE.md), and [coverage manifest](docs/CHARACTER-COVERAGE.json).

## Verification

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

See [implementation report](docs/IMPLEMENTATION_REPORT.md) for architecture, coverage, integration results, limitations and next steps.

## Jungle Caravan

Open `http://127.0.0.1:4173/#/games/jungle-caravan` after starting the arcade with `npm run dev`. It is also a playable card in the library and works in the static production build. No sibling game or external character API is needed. See [Jungle Caravan design and verification](docs/JUNGLE_CARAVAN.md) for roles, balance, controls, and scope.

## Pocket Capsule Monsters

Open `http://127.0.0.1:4173/#/games/pocket-capsule-monsters`. Four-Pokémon squads battle on an 8×8 tactical board against the computer or a second local player. Version 1.2 adds directional attack patterns, Ghost/Flying diagonal movement, an arena flyover, elite summon reveals, and a fusion-inspired Capsule Resonance link. Includes textured 3D Pokémon figures, joint animation, movement/attack/hit/knockout reactions, and animated squad/inspection previews. Models and fallback portraits are bundled locally; the game works in the static build. WebGL is required for moving models; still Pokémon artwork is used if unavailable. Existing saved matches remain compatible. See [game notes](docs/POCKET_CAPSULE_MONSTERS.md) and [asset provenance](public/capsule/ASSET-SOURCES.md).

Reference research: see [inspection and adaptation report](docs/CAPSULE_REFERENCE_RESEARCH.md). Read-only inspection scripts keep extracted research in `work/capsule-reference`, outside runtime assets.

## National Dex coverage

The offline catalog now includes all 1,025 species in the imported PokéAPI source (Bulbasaur through Pecharunt), and 1,351 Pokémon-resource forms, including default, regional and battle varieties. Who’s That Pokémon? uses the 1,025 default forms: every entry has a verified local PNG and at least one sourced English trivia fact. The original eight Capsule figures and Jungle Caravan roster remain curated and unchanged.

`src/data/catalog.json` contains identity, species/form relationships, generations, classification, descriptions, available habitat/evolution references, types, measurements, abilities and all six base stats. Nine recently added forms have unavailable abilities (null). Detailed move metadata, comprehensive learnsets, cosmetic form resources and full evolution conditions remain future work. The original eight move-reference lists are preserved; other forms have null move lists.

There are 3,347 trivia facts: 649 species have four, 100 have three, 175 have two and 101 have one. Hints stop at the real available count; missing facts are never invented. Original source game-version names are retained per fact. Pokédex lore can differ between game versions.

```powershell
npm run import:all
```

This explicitly downloads the bulk CSV tables if uncached, stages/validates the catalog, downloads missing portraits sequentially with throttling, then publishes locally. It caches data and completed PNGs for resume; existing completed files are reused. The original seed files are backed up once under `.cache/national-dex/before-national-dex`. No saves, sibling game files, user databases or existing model binaries are overwritten. This command does not refresh an already cached upstream snapshot; source refresh/reconciliation remains a separate maintenance step. See `docs/CHARACTER-COVERAGE.json` for actual counts and SHA-256 fingerprints of the imported tables, and `public/characters/ASSET-SOURCES.md` for asset attribution.

The new portraits occupy about 132 MB. Catalog/trivia are bundled locally, with no runtime external character-data or image requests. Full National Dex expansion concerns the database and guessing game; it does not provide 3D models for every Pokémon.

## Pokémon Skate

Open `http://127.0.0.1:4173/#/games/pokemon-skate` or choose Pokémon Skate in the library. Pokémon Skate is an independent project in `games/pokemon-skate`, with its own source, assets, tests, npm dependencies and build. The arcade contains only its metadata/iframe launcher, like Chess and Arena. Build it with `npm run build` in that folder; the arcade reads its `dist` folder. Run it independently with `npm run dev` at `http://127.0.0.1:4176/`. Fully 3D Free Skate and timed Skate Run require WebGL 2. Easy Flow is on by default: hold W + J for continuous riding/tricks, with automatic nearby rail catches and assisted landings. See [Skate guide and build gates](docs/POKEMON_SKATE.md) for controls, architecture, verification and current presentation limitations.


## Hub features

The hub now includes eight current gameplay preview cards, a featured game, search/category/input filters, validated Continue cards, a trainer dashboard and achievements, focus/fullscreen controls, and a Daily Pokémon Mystery with separate saves and daily win streaks. Daily challenges reset on the Mountain Time date, independently of free play. All records stay local. See [hub upgrade notes](docs/HUB_UPGRADE.md) for behavior, commands and verification limits.

## Share through GitHub Pages

The build now includes browser-only Chess/Arena snapshots and supports repository subpaths. See [GitHub hosting setup](docs/GITHUB-HOSTING.md). Source attributions remain with the bundled games.



## Shared game registry

Game entries declare stable identity, routes and launch/data/save ownership capabilities. The metadata registry validates entries without launching games or accessing storage. See [registry audit and data-service recommendation](docs/GAME-REGISTRY.md).

## Platform foundation

The hub provides version-1 device, profile, Pokémon data, scoped save, lifecycle, navigation and local analytics adapters while retaining existing game integrations and storage. See [platform integration guide and migration sequence](docs/PLATFORM-FOUNDATION.md). The gallery supports desktop, tablet and mobile; individual games retain their existing device requirements.

Mobile integration APIs (input, viewport and the shared authorized iframe bridge) are documented in [Mobile game integration](docs/MOBILE-GAME-INTEGRATION.md). These are opt-in contracts; individual games require separate adoption and device testing.



## Unified battles (Arena 0.12.0)

Choose Pokemon Arena for trainer teams, boss raids or War armies. The old `#/games/pokemon-war` bookmark opens its army mode with canonical Arena platform services. There is one battle card, listed under Action and Strategy. Direct `/legacy/pokemon-war/index.html` links also open the shared runtime. Existing activity and unrelated saves are retained.

The original War source remains available for comparison and `npm run build:war`, but root production builds no longer publish that separate engine or its duplicate 50-model collection. Current package verification measures approximately 468 MiB. Individual species refinement and the full battle goal remain active; see [battle merge evidence](docs/BATTLE-MERGE.md). The older portable Windows executable is not updated by the browser build.
