# Arena mobile integration — 2026-10-25

## Result and ownership

Implemented against the current project at `games/arena`. Game release **0.8.0**, route `/games/arena`, existing stats/rules, trainer squads, cooldowns, knockout substitution and difficulty are unchanged. The iframe revision is `0.8.0-mobile1` to invalidate older launch pages. No commit, push or deployment was performed. The older `F:/Pokemon Arena` checkout was not edited by this implementation.

Arena is an **automatic battle simulator**. Its supported touch gameplay is choosing squads, trainer challenges and moves, starting/pausing matches, camera selection, and Model View—not manual movement or attack controls. Native buttons, selects, disclosure, mouse/wheel and keyboard activation remain available.

## Verified contracts and integration

The root `docs/MOBILE-GAME-INTEGRATION.md` and the implementations were re-read. The earlier missing-contract audit is superseded.

- Platform API v1, mobile API v1, iframe bridge v1.
- Parent: Arena's game-owned `src/games/arena/mount.ts` composes the existing deferred legacy launcher and `connectPlatformIframe`. It preserves launch/session ownership and disposes its bridge/observer on cleanup or abort. No other game's adapter was changed.
- Child: `src/mobile.ts` bundles the existing `createIframeClient`, `createPointerSurface` and `createViewportAdapter`; there is no custom wire protocol or new platform infrastructure.
- Grants: `device`, `viewport`, `lifecycle`, `profile.read`, `navigation`. No save access, cross-game navigation, profile writes, analytics session duplication or Pokémon-data translation.
- Origins: the configured Arcade deployment serves `/legacy/arena` on the hub origin. The parent authorizes the actual configured iframe URL's exact origin; the child trusts its own HTTP(S) origin. Query strings, referrers and wildcards do not establish trust. Separately hosted child origins would need explicit deployment configuration; they are not silently enabled.
- Top-level HTTP and `file:`/Electron play remain standalone. File play does not create an unsupported-origin bridge. Denied, timed-out, incompatible or disconnected bridges leave core local play available.
- Read-only trainer identity is displayed without replacing Arena team state. Library navigation uses the negotiated scoped service. Local parent viewport notifications are hints; the child measures its actual canvas separately, including DPR/visual-viewport changes.

## Touch and layout

- Model View uses one-finger/mouse rotation and two-finger centroid rotation plus pinch zoom with the existing zoom bounds. Mouse wheel remains supported; named rotate/zoom buttons provide native keyboard/touch alternatives.
- Shared pointer ownership handles independent fingers, release outside the surface, lost capture, cancellation, blur, hide, disabling and disposal. No held gesture is transferred to a new finger.
- Only the model surface owns gestures (`touch-action:none`). Battle viewing uses `pan-y`; page/setup scrolling and browser accessibility zoom elsewhere remain available. Native controls use `manipulation`, and selects use 16px text to avoid focus zoom on common mobile browsers.
- Controls have at least 44px targets and spacing. Team setup is a native disclosure and stays reachable after rotation. Starting a phone/tablet match collapses setup and brings the arena into view.
- At narrow widths the HUD, canvas and cooldown cards occupy distinct rows. The renderer measures the **canvas**, not the surrounding HUD container. Desktop overlays remain intact. Short landscape uses a compact spectator layout; the running match, health and cards remain available without a forced rotation/reset.
- `viewport-fit=cover` and game-owned CSS safe-area padding are applied. The shared viewport adapter preserves the **1.6 DPR cap**. Battle state is not rebuilt on resize/orientation changes.

## Lifecycle, performance and save compatibility

Background visibility/focus loss pauses simulation, cancels active gestures and cancels the animation frame loop. Returning restores rendering but leaves the match paused until the user explicitly resumes, preserving manual pauses. Inspector-only animation also stops while suspended. A back-forward-cache suspension retains local state; the shared client is recreated after restoration if its old session closed.

Leaving disposes bridge/input/viewport subscriptions, owned observers and listeners, queued animation, renderer resources and model rigs. Late model/inspection loads cannot revive a disposed game or mutate its UI. Cleanup is idempotent. The existing model cache bound remains in place. No render-quality or battle-rule reductions were introduced.

Teams, rearranged move kits and badges remain **session-only**. No persistent Arena save schema, key, migration, badge persistence or shared-save adoption was introduced. Existing Arcade/other-game save bytes are left alone. Hub-owned profile/session services retain their existing behavior.

## Automated verification

Results are updated after the final checks. Evidence is local, not a claim of physical-device certification:

| Check | Result |
| --- | --- |
| Arena simulation regression | Passed: all 12 fighters, 32 bosses, 15 trainer teams, immunity choices, substitutions; plus suspension/resume/session-state/idempotent teardown. |
| Arena mobile code | `npm run typecheck` and `npm run lint` passed. No dependency additions. |
| Arcade checks | `npm run typecheck` and `npm run lint` passed. |
| Full Arcade suite | 249 tests / 39 files passed, including 11 new Arena mobile/mount tests and existing shared input, viewport, iframe, save and boundary tests. |
| Desktop renderer regression | `node desktop/smoke.cjs` passed with actual sandboxed Electron/WebGL rendering, all 32 animated models, casts and real team-model substitutions. |
| Windows standalone package | `npm run build -- --config.compression=store` succeeded; `node desktop/smoke.cjs dist/Pokemon-Arena-0.8.0-Windows.exe` passed against the rebuilt portable app. No installer was published. |
| Mobile GPU harness | 320×740, 390×844, 820×1180, 1280×900, 740×320 passed: no horizontal overflow, visible controls ≥44px, positive canvas size, correct canvas/projection/backing aspect, DPR ≤1.6. |
| Orientation/state | 390 portrait → 844 landscape → 820 portrait retained the paused match/team; setup remained accessible, with no stuck pointer. |
| Input/lifecycle harness | Synthetic touch rotation/pinch, mouse wheel, buttons, pointer/lost-capture cancellation, focus interruption, explicit resume, standalone fallback and disposal during pending inspection load passed. |
| Real HTTP iframe | Actual Vite hub + sandboxed Arena iframe negotiated exactly the five grants, read profile identity, navigated back to the library, removed the frame and preserved seeded Arena/Chess save bytes. |
| Production build | Normal `npm run build` passed, including game builds and Arena packaging. Pre-existing large-chunk warnings remain. |
| Release artifacts | `npm run test:release` passed: 1,237 files / 396.5 MiB. Arena production script/CSS URLs are content hashed to avoid mixed cached releases. |

GPU harness results/screenshots: `F:/Pokemon Arcade/.cache/arena-mobile/report.json`, `bridge-report.json`, `viewport-*.png`, and `battle-*.png`. These are ignored QA artifacts. Desktop scrollbar width is accounted for separately from the requested viewport width.

### Reproduction

From `games/arena`: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build:renderer`, `node desktop/smoke.cjs`, `npm run test:mobile`, `npm run test:bridge`.

From the Arcade root: `npm run typecheck`, `npm run lint`, `npx vitest run --maxWorkers=1 --pool=threads`, `npm run build`, `npm run test:release`.

The HTTP harness starts/stops its own Vite server and uses an isolated test-only browser profile; it does not use an existing player's browser storage. The production build regenerates other projects' normal ignored build outputs through the existing build script; no unrelated gameplay source was changed.

## Remaining manual testing and limits

No concrete missing-contract blocker remains. The implemented deployment is same-origin; separately hosted origins/hosting headers have not been certified. Physical iOS Safari, Android Chrome and tablet hardware have **not** been tested. Desktop Chromium synthetic Pointer Events do not certify native pinch arbitration, browser interruption quirks, safe-area cutouts, OS back-forward-cache behavior or sustained mobile GPU/memory performance. The approximately 183.5 MiB embedded renderer/model bundle and 2048px shadows remain substantial mobile resource risks.

On actual phones/tablets:

1. Open through the local Arcade, select/reorder teams and moves, choose a trainer, start and pause/resume an entire match, and observe several substitutions. Repeat in portrait and landscape.
2. Open Model View; use one and two fingers, add/release a finger mid-gesture, interrupt with notifications/app switching, then rotate/pinch again. Verify no jump, stuck rotation, page scroll or model gesture leaks.
3. Rotate during a paused and running match; test safe-area cutouts, browser chrome/keyboard appearance and high DPR. Confirm HUD, cards and Library remain reachable.
4. Background a running match and an animated preview; confirm no battle advancement, return to a paused match and explicitly resume. Navigate to the library, relaunch repeatedly and use browser back/forward.
5. Test standalone HTTP and direct-file/Electron operation, deny/disconnect the bridge, confirm local play remains usable and no shared saves are created/migrated. Check existing save bytes before/after, rather than assuming matching names imply matching formats.
6. Run sustained elemental effects and repeated trainer matches on low-memory WebGL 2 hardware. Record failures and frame responsiveness without changing difficulty or stats.

## File-by-file changes

| File | Change |
| --- | --- |
| `games/arena/src/mobile.ts` | Shared bridge, raw pointer gestures, viewport sizing, native alternatives, identity/navigation and lifecycle ownership. |
| `games/arena/game.js` | Mount mobile hooks; cancel/restart rendering; safe background pause, explicit resume, disposal guards; remove replaced inspector listeners; mobile setup disclosure behavior. |
| `games/arena/src/arena3d.js` | Bundle shared integration; viewport-aware resize; renderer/model teardown; late-load/disposed inspection guards. |
| `games/arena/index.html` | Viewport fit, native setup disclosure, profile/library elements and accessible inspector buttons; compatible asset revision URLs. |
| `games/arena/style.css` | Touch sizing/spacing, safe areas, phone/tablet/short-landscape layouts and unclipped model controls/HUD. |
| `games/arena/smoke-test.cjs` | Background/cancellation/resume/session/disposal regression coverage, without rewriting combat checks. |
| `games/arena/desktop/mobile-check.cjs`, `mobile-test.cjs`, `bridge-check.cjs` | Repeatable GPU viewport/input/lifecycle harness and actual HTTP iframe/service/save/exit checks. |
| `games/arena/package.json`, `tsconfig.mobile.json`, `eslint.mobile.config.mjs` | Existing-toolchain type/lint/mobile/bridge test commands; game version/dependencies unchanged. |
| `src/games/arena/mount.ts`, `index.ts` | Arena-only shared host-bridge configuration and truthful touch/native-keyboard metadata; stable route/version. |
| `scripts/legacy-packaging.mjs` | Only Arena packaging gains content-hashed script/CSS URLs. Shared contracts and other game packagers remain unchanged. |
| `tests/arena-mobile.test.ts`, `tests/arena-mount.test.ts` | Pointer, gesture, permission/fallback, lifecycle, storage, deferred launch and cleanup tests. |
| `games/arena/docs/*`, `README.md` | Current integration report and superseded-audit pointer. |

Generated renderer and ignored build/QA artifacts were rebuilt locally. No source changes were made to another game or to shared platform implementations/contracts.
