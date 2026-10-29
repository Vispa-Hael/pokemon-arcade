# Pokémon Arcade platform foundation — 2026-10-24

## Audit and ownership

The starting repository was clean. Audited `src/main.ts`, the six `src/games/*/index.ts` entries, `shared/game.ts`, `registry.ts`, `player.ts`, `legacy.ts`, `play-controls.ts`, the character model and catalog coverage report, legacy availability middleware, packaging scripts, and existing regression tests. The earlier detailed data/save inventory remains in [GAME-REGISTRY.md](GAME-REGISTRY.md).

Existing architecture reused:

| Component | Ownership and reuse |
| --- | --- |
| Hash navigation and eager Vite module discovery | Hub-owned; all six IDs and routes stay unchanged. No second registry or hard-coded discovery list. |
| Registry and mount adapters | Existing typed metadata validation extended with platform version and declarative input/graphics requirements. Existing `mount(host, context)` and cleanup signatures retained. |
| `CharacterDatabase` | Canonical offline projections, species/form identity, named base stats and nullable fields. No data changed. |
| `PlayerServices` | Existing storage envelope, game save keys, scores, settings and local activity summaries. New adapters delegate to it. |
| `legacyMount` and Vite middleware | Chess/Arena/Skate retain deferred iframe launch, availability checks, revision URLs, game-owned state, and browser snapshots for static hosting. |
| Focus/fullscreen toolbar | Reused; game cleanup is now managed independently of toolbar cleanup. |

The hub owns discovery, navigation, local player identity and platform-service composition. Games continue to own mechanics, renderer, controls, derived stats, payload validators and cleanup of their own timers/listeners/renderers. No game-to-game imports were introduced. Shared code has no game implementation imports. New service modules use type-only references for contract dependencies; static runtime import cycles are tested.

## Completed implementation

- `src/shared/platform/contracts.ts`: version-1 contracts for device information, profile identity, canonical Pokémon data, scoped saves, local analytics, lifecycle and navigation.
- `device.ts`: viewport/layout, pointer/touch/hover, observed keyboard use, connected gamepad, reduced-motion preference, fullscreen and a one-time WebGL 2 probe. Media, viewport and input changes publish snapshots; disposal removes listeners. Device information is held in memory, not recorded in analytics.
- `services.ts`: local profile creation/rename, canonical-data projection facade, existing-key save adapters, existing local metrics adapters and registry-checked navigation.
- `launch.ts`: managed synchronous mounting, cancellation signal, visibility subscriptions, idempotent unmount, cleanup-error isolation, and preservation of existing inline/deferred-iframe session counting.
- The hub provides `context.platform` to every mount it manages. Existing `characters`, `player`, `legacyAvailable`, `reducedMotion` and `challenge` properties remain available unchanged.
- Every existing registration now declares `platformVersion: 1` and its input/graphics requirements. Version omission remains valid for older mount adapters; unsupported explicit versions are rejected. A version-1 iframe registration describes the parent launch adapter, not the child game's API adoption.
- The hub displays capability advice without blocking or hiding games. A narrow viewport never proves absence of a keyboard. Arena's current automatic battle UI declares pointer selection rather than obsolete keyboard combat requirements. The launcher notice was corrected accordingly; its gameplay is unchanged.
- Gallery layout is three columns on desktop, two on tablet and one on mobile. Search, filters, navigation, trainer records, profile form and toolbars wrap within the shell; mobile shell controls have usable touch targets. Game-owned canvases and layouts are not rewritten or certified for mobile.
- Trainer Record now has one browser-local profile ID and editable trainer name. Storage failure keeps a session identity and displays the existing storage warning.

There are no new npm dependencies, external services, remote analytics, cloud accounts, cosmetic rewards, developer sandbox, roster expansion or gameplay changes.

## Game boundaries retained

| ID / route suffix | Launch | Data | Existing persistence | Declared input / graphics |
| --- | --- | --- | --- | --- |
| `guess` | inline | shared catalog + trivia/art manifests | hub round payload v1, separate existing daily key | keyboard/touch; no WebGL requirement |
| `jungle-caravan` | inline | shared catalog → game-owned Crew/vehicle metrics | hub manifest v2, not active-run save | keyboard/touch; no WebGL requirement |
| `pocket-capsule-monsters` | inline | shared catalog → derived Fighter snapshots | hub match v1 | pointer/touch/keyboard; renderer retains its existing fallback |
| `chess` | iframe | local piece-symbol mapping and assets | game-owned puzzle progress/camera | pointer/touch; existing artwork fallback |
| `arena` | iframe | independent Arena3D catalog and move/type data | session battle/team state | pointer selection; WebGL 2 |
| `pokemon-skate` | iframe | standalone reduced catalog and derived rider profiles | game-owned score/settings namespace | keyboard/gamepad; WebGL 2 |

Each registered route is still `/games/<id>` and the browser uses `#/games/<id>`. Existing hub routes `#/`, `#/trainer`, `#/about` and `#/daily` remain. The daily save/result adapters retain the same current keys and game behavior.

## Version-1 integration contract

### Registration and launch

Keep a stable ID when changing a display name. `version` is the game release version; `platformVersion` is its integration contract version; `saveVersion` and a saved payload's own version are independent. Registration validates declarations and duplicates without mounting anything or accessing storage.

`requirements.inputs` is a nonempty list of alternative supported inputs (`keyboard`, `pointer`, `touch`, `gamepad`), not a list of simultaneously required devices. `graphics` is `none` or `webgl2`. These declarations guide discovery/advice, not security or device certification. Keep existing `controls` human-readable and accurate.

Mount is synchronous and returns a cleanup function or nothing. Do not return a Promise. Start asynchronous assets inside mount, observe the lifecycle signal and dispose late-loaded resources when aborted. Unmount aborts the signal, removes platform subscriptions, invokes game cleanup once and ends the existing inline session once. A failed mount is aborted and reported through the hub's existing recovery UI. Because a throwing mount cannot return cleanup, it must attach any partial resources to the abort signal as they are created.

The hub sends visibility notifications but does not force pause/resume or change simulation rules. Games decide whether to pause and must avoid background-input bugs. Device-service subscriptions made through the game platform are automatically unsubscribed on abort; explicit early unsubscribe also works.

```ts
// In a game-owned mount function; no imports from another game.
const platform = context.platform;
if (!platform || platform.version !== 1) throw Error('Platform v1 required');
const initialDevice = platform.device.snapshot();
const offDevice = platform.device.subscribe(device => {
  // Adapt only this game's presentation/controls if supported.
});
const offVisibility = platform.lifecycle.onVisibilityChange(visibility => {
  // Apply this game's existing pause policy, if appropriate.
});
platform.lifecycle.signal.addEventListener('abort', releasePendingAssets, {once: true});
return () => {
  offDevice();
  offVisibility();
  disposeGameRenderer();
};
```

### Saves and identity

`platform.saves.load(gameValidator)` and `.save(payload)` are scoped to the current game/mode key. Games supply their existing validator and payload without translation. The hub does not interpret or migrate gameplay state. The adapter delegates to the same `PlayerServices.load/save` calls, including corruption/future-version fallback and in-memory storage-failure behavior.

Existing keys remain `pokemon-arcade:v1:save:<game>`, with the existing `guess-daily:<date>` special case. There is no profile-ID prefix or reassignment of historical saves. Chess and Skate retain their separate namespaces; Arena's memory state is unchanged. Profile identity is stored only at the new `pokemon-arcade:v1:profile` envelope, with a version-1 payload containing a local UUID and display name.

`platform.profiles.current()` returns a copy of that local identity; `.rename(name)` validates 1–32 characters. This phase supports one local profile per browser/origin. It does not add multiple save slots, login, authentication, cloud sync, cross-device identity or attribution of old results to a new identity. A name change never resets a save.

### Pokémon data

`platform.pokemon` exposes service version 1, catalog schema version 1, and `characters.getSpecies/getForm/queryForms`. This wraps the current database without exposing write methods. Returned projections remain isolated clones; their modification cannot change the canonical catalog. Missing values stay null and unknown IDs stay undefined.

Keep species IDs and form IDs distinct, types canonical/lower-case, stats named, and dimensions in documented units. Keep Crew, Fighter, chess roles, Arena positional stat arrays/move loadouts and Skate rider attributes in game-owned adapters. Do not replace saved derived match rosters with current canonical base stats. The catalog still has incomplete move/learnset/evolution/cosmetic coverage; this foundation does not fill those gaps.

### Analytics and navigation

`platform.analytics` reuses existing local launch/duration summaries and deduplicated round results. It adds no network calls, raw event stream, keystroke logging or device fingerprint history. `recordResult(roundId, value)` is bound to the current game's existing result key; stable round IDs prevent duplicates.

Session ownership is unchanged: the hub starts inline sessions, while iframe adapters start only after Launch is selected. Existing games still use their old player calls for results; when adopting `platform.analytics`, replace the old reporting call rather than calling both. Regular game code must not start another session on top of the hub's session. The adapter's `startSession` is available for platform launch adapters and independent integration testing.

`platform.navigation.library()` and `.openGame(id)` retain hash navigation. Open-game requests validate membership in the central registry. No game should import or mount another game directly.

### Iframe integration

The original parent adapters retain their existing standalone child behavior. The additive version-1 mobile controls, viewport adapter and authorized iframe bridge are now implemented; see [Mobile game integration](MOBILE-GAME-INTEGRATION.md) for actual APIs, permissions, source paths and adoption requirements. Children must explicitly adopt the client in separate game tasks. No save migration or automatic shared child-profile adoption is performed. Same-origin storage does not make payload formats compatible.

## Recommended migration sequence — future work

1. Review and stabilize the v1 contract, then keep metadata/input declarations current in each game's own task.
2. Migrate Mystery first: replace data/save/result calls with equivalent scoped services, preserving exact fixtures and keys. Remove the replaced legacy reporting calls to avoid duplication.
3. Migrate Caravan's manifest adapter separately from gameplay; preserve v2 crew/seed validation and game-owned stat derivations.
4. Migrate Capsule data/save/result access with saved-roster compatibility fixtures, then optionally adopt visibility and cancellation subscriptions. Keep rendering/balance changes in separate tasks.
5. Adopt the implemented version-1 iframe bridge in Chess/Arena/Skate separately, with explicit permissions and game-owned lifecycle/rendering work. Do not force a common save payload or renderer.
6. Evaluate lazy loading and smaller legacy bundles independently. Multi-profile slots, online services and telemetry would require separate requirements and migration decisions.

## Earlier foundation verification and limits

Automated coverage includes the old gameplay/save/server suite plus platform contracts, unknown games/versions, malformed requirements, persistent profile identity and storage failure, old save bytes/keys, daily isolation, cloned canonical data, local analytics deduplication, all six real mount adapters, deferred iframe launch, mount failure, visibility notifications, abort/unsubscribe/idempotent cleanup, game dependency boundaries and shared runtime import cycles.

Browser viewport checks: 320×740 and 390×844 (one column), 820×1180 (two columns), 1280×900 (three columns), all without shell horizontal overflow. Screenshots are in `.cache/platform-mobile.jpg`, `platform-tablet.jpg`, and `platform-desktop.jpg` on this desktop. Mystery forfeit/reveal and Caravan startup were verified on an isolated localhost origin; existing user saves were not altered by those checks.

Windows hit its paging-file limit during later browser/test verification. Temporary QA tabs and servers were closed; subsequent verification uses a single test worker. The attempted live Chess iframe check was interrupted by that resource limit. Automated adapter checks do not certify full GPU gameplay, touch hardware, physical gamepad operation, or mobile suitability of the legacy games. These remain targeted device/game QA tasks.

The existing large-chunk warning remains. The later [folder consolidation](GAME-FOLDERS.md) removed the sibling-versus-snapshot build split. Source changes to gameplay rules, catalogs, player envelopes and legacy bundles are outside this task.

Final results: **204 tests passed across 33 files** in a full `npx vitest run --maxWorkers=1 --pool=threads` run. Lint is clean. Typecheck and normal minified builds passed earlier in the phase; later final normal-build retries were blocked by Windows paging-file/commit exhaustion, including an out-of-memory termination in TypeScript rather than a type diagnostic. These retries are not reported as successful final production builds.

The final source also passed an unminified modern-browser build (`vite build --minify false --target esnext`), browser-game packaging and `npm run test:release`: 1,119 files, about 413 MiB. This is a local verification fallback, not a change to the project's default build configuration or a production browser-support policy. It restored a complete usable `dist/` after the failed build. Rerun the normal `npm run build` and release check after machine memory pressure clears, before publication. No page-file settings or unrelated applications were changed.

Changes are prepared locally; this phase does not automatically publish an architectural migration. Browser verification limitations above remain explicit.


## Mobile platform extension verification (2026-10-24)

The implemented contracts and adoption requirements are documented in [MOBILE-GAME-INTEGRATION.md](MOBILE-GAME-INTEGRATION.md). All 236 tests in 36 files, type checking, lint, the normal minified production build and release verification now pass; this supersedes the earlier memory-limited build status above. Release verification reports 1,119 files, 411.7 MiB. Large bundle warnings remain. No game migration, save conversion, commit, push or deployment was performed. Physical-device GPU/touch QA remains separate from automated platform verification.

