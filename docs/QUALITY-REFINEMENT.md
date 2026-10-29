# Arcade quality refinement

Active objective: continue refining the hub and all games for quality and smoother gameplay, and surface useful improvement ideas. This is an ongoing objective; the work below is one verified pass, not a claim that every game is finished.

## Launch reliability and Tank input — 2026-10-25

The shared iframe launcher now provides a slow-load message and an explicit retry after 15 seconds, while allowing the original load to finish. Frame errors expose the same recovery control. A retry replaces the frame without inflating launch counts or starting another play session. Load/error callbacks and timers are released on unmount or lifecycle abort, and callbacks from an old frame cannot change its replacement. Keyboard focus enters the loaded frame only while focus remains on the launch flow; another hub control keeps its focus. A page load is not treated as proof of GPU/gameplay readiness.

This launcher is reused by Chess, Skate and Arena's platform wrapper. The existing Arena bridge setup, game routes, saved data and standalone gameplay were preserved. Player-facing messages no longer refer to the retired sibling-folder layout. The About screen reflects consolidated game packaging.

Tank now stops held fire on pointer cancellation and lost pointer capture. A regression reproduced the original stuck-fire state before the fix. Its original combat/crew suite was extended to cover both interruption cases, without changing combat tuning or save formats.

Automated coverage: `tests/legacy-launch-quality.test.ts` covers slow loads, retries, session counting, focus, leaving during a load, frame errors and stale callbacks. Tank's `games/pokemon-tank/poke-tank/test.cjs` covers 18 combat/crew/input checks. Existing Arena mount tests verify the shared bridge still attaches and cleans up through the launcher.

Verified: all **253 Arcade tests across 40 files** pass, plus all 18 Tank checks. Type checking, lint, normal production build and release verification pass (1,237 release files, 396.5 MiB). No broad physical-device or all-gameplay certification is implied by these automated checks.

The Skate asset integration test intermittently exceeded its previous five-second whole-test budget. A request probe measured approximately 1.0 seconds for the JS bundle, .5 seconds for CSS and 1.3 seconds for the model on this machine, with additional entry/status requests. The test now consumes and checks asset response bodies, verifies the model's glTF signature, and has a scoped 15-second integration budget. The final full-suite run completed that test in approximately 3.8 seconds. This is test reliability/coverage work, not a claim that asset-serving performance has improved.

## Next investigations

- Continue startup work from the completed on-demand loading pass below; the shared catalog remains in the initial entry. Measure any further change against offline access, Continue previews and first-game responsiveness.
- Continue interruption/resume and control checks across inline games, War and Starting XI, plus game-specific rendering/frame pacing. Do not assume the first launch/input pass certifies those games.
- Tank, War and Starting XI remain standalone projects inside `games/`, not registered hub entries. Bringing them into discovery/launch remains separate implementation work within the broader refinement objective.
- Physical touch, browser GPU behavior and actual page-load latency require real browser/device evidence beyond DOM simulations.

No commit, push or deployment is authorized by this pass. The published site has not been updated.

## On-demand gameplay loading — 2026-10-25

Discovery now reads six DOM-free `src/games/<id>/metadata.ts` modules. Their `GameDetails` retain stable IDs, names, routes, versions, capabilities, instructions and synchronous validated Continue previews. Playable `index.ts` entries import only when selected. Native UI/rendering/styles now live behind those entries in `play.ts`; each implementation spreads its metadata object so registration does not drift. Existing direct game imports/mount contracts still work; gameplay/save fixtures are unchanged.

`loadRegisteredGame` validates the loaded implementation against the selected registration before mounting. The hub checks route revision, cancellation and load-attempt ownership after the asynchronous import; leaving a pending route or hiding the page cannot mount a late game. Failures show a retry without resetting saved state. Controls/lifecycle cleanup is installed before loading begins.

Measured normal production build: one initial JS file, **1,182,141 bytes / 195,404 gzip bytes**, and **35,592 initial CSS bytes**. The previous build reported approximately 1,754,980 JS bytes / 375,710 gzip bytes and 63,460 CSS bytes. That is approximately **33% less initial JS**, **48% less compressed JS**, and **44% less initial CSS**. These are asset-size reductions, not a measured time-to-interactive claim. The catalog remains in the initial entry; total game content is preserved in deferred chunks.

`npm run test:startup` follows the initial script/static-import/module-preload closure and checks JS, gzip and CSS budgets. GitHub Pages verification now includes this gate. See README for the metadata-plus-entry contract when adding games.

Verification: **268 tests across 44 files passed**, typecheck/lint, normal combined production build, release checks (1,248 files, 396.5 MiB) and the startup gate passed. Regressions cover six metadata/implementation pairs, wrong loaded identities/versions/save contracts, load errors and retries, discovery without gameplay import, late-route cancellation, and exact mystery-save retention through a failed-load retry. Real production-browser checks on an isolated localhost origin opened Mystery, started Caravan and returned to the gallery, retained its Continue crew card, and opened Capsule's styled squad screen. Screenshot: `.cache/quality-lazy-capsule.png`. The temporary preview server/tab were closed afterward. No publication was performed.

Next startup investigation: measure whether deferring or restructuring the remaining shared catalog can help without breaking offline data access, synchronous save previews or first-game responsiveness. Continue game-specific interruption/rendering/input work and standalone-game hub integration under the original broader quality goal.



## Deferred catalog loading — 2026-10-25

The canonical `catalog.json` now loads through `src/data/loader.ts`, only when opening a game or validating an existing Continue save. Empty gallery, About and trainer routes do not request or initialize it. Concurrent consumers share one validated `CharacterDatabase`; rejected imports or invalid catalogs clear the pending load for explicit retry. Canonical data, projections and save validators were not replaced or reduced.

The hub renders game discovery immediately while saved-game previews are checked in the background. Failed preview checks provide a retry and retain exact save bytes. Route changes and page-hide cleanup invalidate pending preview updates. Game loading waits for both the playable module and database, preserving the existing stale-route protections. One shared profile service is reused before and after catalog loading, so trainer renames do not become stale inside games. The optional profile parameter on `createPlatformServices` is additive; existing calls retain their default behavior.

About-page counts are derived automatically from the real catalog in Vite/Vitest configuration and compiled as two numbers. There is no manually maintained count file or substitute catalog. The full catalog remains packaged locally as its own deferred production chunk; no external data API was introduced.

Measured initial dependency closure: **72,275 JavaScript bytes / 27,183 gzip bytes**, versus the previous pass's 1,182,141 / 195,404: approximately **94% less initial JavaScript and 86% less compressed initial JavaScript**. Initial CSS remains 35,592 bytes. This is an initial-script size comparison, not a latency claim. Visitors with existing Continue saves still request the full catalog in the background to validate them; the total catalog payload has not shrunk. Startup budgets are now 150 kB JS and 50 kB gzip, with the existing 40 kB CSS budget, to detect accidental eager imports.

Verification: **273 tests across 47 files passed**, plus typecheck, lint, normal production build, release verification (1,249 files, 396.5 MiB) and tightened startup budgets. New cases cover deferred/deduplicated loads, failed imports, invalid catalogs, canonical counts, empty-gallery/trainer independence, profile rename continuity, saved-preview retry and navigation cancellation, corrupt crew rejection, and byte-for-byte save retention. Real production-browser checks on an isolated localhost origin displayed the existing Mystery and Caravan Continue cards and resumed the unchanged mystery with five guesses and its existing silhouette/type clue. Screenshot: `.cache/quality-catalog-resume.png`. The temporary browser tab and server were closed. No commit, push or deployment was performed.

Next focus under the ongoing broader goal: moved standalone game discovery/integration and game-specific control, interruption and rendering quality. Whole-arcade completion remains unproven.

### Starting XI: remove reserves
New drafts contain eleven starters and allow one selection per pack. The bench UI and reserve rating contribution are removed. Existing fourteen-player save arrays remain intact; only the first eleven are active, and stored season results remain unchanged. Regression coverage exercises all eleven picks, season unlocking, 38 matches, and legacy reserve preservation.


### Starting XI: soccer scoring and tailored offers — 2026-10-25
New drafts carry rulesVersion 2 and use dist/soccer.js; existing drafts continue through Engine. The separate best-score key prevents comparing scoring models. Newly simulated seasons retain a rating snapshot. All canonical 1,025 rows remain unchanged; globally unsuitable Pokémon are excluded only from new offers (best default role fit below 50).

Five-player offers target the chosen empty position, mixing two specialists, flexibility, available chemistry and a wildcard. Offers persist until a pick, including when inspecting other positions or refreshing; formation/weights lock at first scouting. Each draft has eleven single-pick rounds. No reserves contribute.

Defense base is exactly GK 20%, back line 40%, midfield 30%, frontline 10%, with bounded chemistry and weak-link adjustments shown separately. New role fits blend core soccer priorities with user priorities, curved base attributes, modest physical adjustments and capped type bonuses. Chemistry uses type, region, curated animal families and body shape. build-chemistry.cjs generates the browser table during build: 1,025 body profiles and 663 curated family profiles. Family groups are fan interpretations, not official taxonomy; unknown families are excluded from the denominator. All22's public scouting concepts informed the approach; these soccer formulas are original game rules, not a reproduction of its undisclosed formula.

Calibration: 30 seeds, 4-3-3, random choice versus highest current role fit from each fixed offer: average scores 71.43 vs 78.45; points 68.37 vs 83.00; ranks 5.23 vs 2.07; champions 2/30 vs 14/30. This is preliminary simulation evidence, not human difficulty or exploit testing. Further playtesting, alternate formation calibration, real-device checks and updated screenshots remain pending.

Verification: 291 tests across 51 files pass, including full eleven-round UI/season completion, fixed offers, all-formation offer constraints, defense decomposition, trait links, legend cap, bounded fit and preserved legacy reserve bytes. The exhaustive offer sample has a 15-second test allowance for contention during the full suite (isolated runtime about 3 seconds). No publication performed.

### Browser verification and launch correction — 2026-10-26
Real production-preview browser testing confirmed new scoring startup, goalkeeper scouting, candidate selection, placement, next-round offers and original scouted-position restoration after refresh. New-draft cards use fit bands and weakest critical-attribute notes rather than exact team-delta previews. Pace displays the same burden-adjusted value used in scoring. Script/style version queries prevent mixed releases; serving tests now follow query-bearing assets. Screenshot: .cache/quality-starting-xi-scouting.jpg; updated public preview matches the new UI.

The through-hub check exposed a production-preview defect: allowlisted /legacy middleware rejected /legacy/status.json, causing all iframe games to be labeled unavailable. The exact packaged manifest route now passes to Vite static serving during preview; arbitrary legacy files remain blocked. A regression first reproduced the 404, then verified all six iframe availability flags and browser dependencies. Actual hub launch resumed the saved XI draft successfully; screenshot .cache/quality-starting-xi-hub-launch.jpg. A stale preview process was explicitly stopped/restarted after its manifest/config changed; no duplicate server was started.

Verification after this pass: 292 tests / 51 files passed; lint/typecheck passed; production Vite build, six-game packaging, release verification (1278 files / 398.0 MiB) and startup budget (75,668 JS bytes / 28,158 gzip / 35,592 CSS) passed. Existing deferred large-chunk warnings remain. No commit, push or deployment. Real mobile/touch testing and broader game-specific quality passes remain unfinished.

User resource constraint for the continuing goal: stop/pause work when account weekly usage reaches 50%; recheck periodically through the native usage tool. Latest checked reading during this pass was 26% weekly. Shared account activity can change between reads; never assume the stored number remains current.

### Pokémon War: interruption and resize quality — 2026-10-26
War v0.1.1 pauses active battles on blur, hidden-document and page-hide events. Returning never resumes combat; the existing button or Escape resumes explicitly. Escape is ignored in setup/completed states and for key repeats. Resuming resets the frame timestamp; simulation steps clamp negative deltas and avoid catching up time spent paused. Battle-start feed entries are emitted only on setup-to-running transition, preventing duplicate start messages if paused before the first simulation step.

Resize now applies both-axis scale to fighters, in-flight projectiles and effect particles together, retaining shot target references. Zero/invalid transient dimensions are ignored. Canvas pixel ratio is bounded to 1–3. Damage, matchup multipliers, armies, win conditions and save ownership are unchanged. This remains a standalone canvas integration, not a claim of shared mobile adapter migration.

Four regression cases first exposed the missing pause/shortcut and mismatched resize, then passed with the fixes. Coverage includes frozen state while paused, no automatic resume, both-axis/zero-size resize, normal battle completion after resume and single battle-start logging. Full suite: 296 tests in 52 files passed; the final logging correction was reverified by all four War cases. Lint/typecheck, production build/package, release and startup gates passed. Real production browser start/Escape/resume/Escape flow passed; screenshot .cache/quality-war-pause.jpg. Physical touch/orientation testing and other games' interruption audits remain pending. No commit, push or deployment.

### User scope restriction — 2026-10-26
Do not do further work on Skate, Caravan, Chess or Starting XI. Continue the broader quality goal only for the hub and other games, subject to the 50% account weekly-usage stop threshold. Do not commit, push or deploy without explicit authorization.

At the stop instruction: the Skate keyboard-focus fix and three regression cases had been edited locally; its 64 tests, typecheck and lint passed. Version edits to 0.4.1 exist locally, but that Skate change was not rebuilt or browser-verified. Stop applies immediately: do not continue that integration, build or verification work unless the user reauthorizes it. Preserve existing uncommitted changes; no revert was requested. Root suite had passed 296 tests before the final Skate version edits. No live test/build processes remain from that work.

## War 50-species expansion — 2026-10-26

Implemented 50 selectable Pokémon across Vanguard (9), Defender (8), Skirmisher (8), Ranger (8), Artillery (8), and Support (9). All have local 3D models and portraits; class filtering and name search are available. Added automatic dodging, directional projectiles, mass-aware knockback, artillery lift/splash, and support healing. Original six base stats and pause/resize behavior preserved. Model transforms use a stable wrapper so animation cannot overwrite normalized battlefield scale.

Verification: 13 focused War/model/shared-physics tests passed. Root suite: 304/305 initially; one existing server integration test exceeded its 5-second timeout under concurrent load; the entire 11-test server file passed on isolated retry. Root lint/typecheck and War renderer lint/typecheck passed. War build, hub production build, six-game packaging, release validation and startup budget passed. Packaged release: 1,385 files, 584.6 MiB; initial JS 76,106 bytes (28,348 gzip). Browser confirmed 25 distinct model species loaded in a randomized battle, combat advanced with KOs, and pause worked; class filter displayed 8 Defenders.

Limitations: simplified existing primary-type chart remains; roster balance and physical mobile/GPU performance need further playtesting. Local model payload totals about 179 MiB and loads on demand. No commit, push or deployment. Arena manual controls and shared-physics integration remain pending; War completion does not imply Arena is complete. Excluded game repositories were not modified or rebuilt during this expansion.

War stadium presentation (2026-10-26): replaced the 3D grid with Indigo Stadium: striped turf, center emblem, pitch boundaries, team-colored technical areas, tiered seating, emissive barriers and floodlight banks. Seating uses one instanced mesh. Camera framing includes the stadium; deployment ground and combat coordinates remain unchanged. Classic 2D retains its existing background. War build/typecheck/lint, 8 focused regression tests and packaged release validation passed; final browser screenshot verified. No publication.

### Starting XI targeted debugging — 2026-10-26
The direct request to debug/fix Starting XI reauthorized this bounded pass after the earlier broader-quality scope exclusion. No other game source was changed by this pass. Canonical files are in games/starting-eleven; the former F:\Starting 11 Pokemon path is absent. Port 8765 now belongs to an existing MCP proxy, not the game, and was left untouched. The game launcher now uses the existing Arcade readiness/reuse launcher and opens http://127.0.0.1:4173/#/games/starting-eleven. Browser data at the former origin is not migrated or erased.

Six reproduced restore failures were fixed: missing/invalid draft structure, formation or priorities; malformed best-score JSON; legacy completed XI with empty old reserve slots; malformed saved-season results. Original malformed draft/season bytes are retained in the corresponding -recovery storage key. Damaged seasons retain the completed squad for a new simulation. Valid in-progress offers and legacy reserve bytes remain preserved. Script/style queries were advanced to 0.2.2. Current eleven-player, single-pick, position-aware rules and soccer scoring are unchanged.

Verification: 19 focused tests across four files passed, including a served-HTML/script JSDOM integration test using actual DOM clicks for eleven scouting rounds, restore, 38 matches, 20 clubs, standings arithmetic, completed-season restore and new-run reset without script errors. All six save regressions were observed failing before fixes. Shared launcher integration passes start/readiness/reuse/owned-stop checks. Script syntax and root TypeScript checks passed. Arcade health and the updated game page return HTTP 200. No native/browser visual or physical-device verification is available in this session. No commit, push, build of unrelated games or deployment performed.
