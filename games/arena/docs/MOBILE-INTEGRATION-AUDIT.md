> Superseded on 2026-10-25: the shared guide and bridge now exist, and Arena integration is implemented. See [current implementation and verification](MOBILE-INTEGRATION.md). The text below is the historical 2026-10-24 audit.

# Mobile integration audit — 2026-10-24

## Status: blocked by required platform prerequisites

No gameplay, rendering, storage, registration, platform, or deployment changes were made. This document records the initial audit; it is not a mobile compatibility certification.

The requested `F:/Pokemon Arcade/docs/MOBILE-GAME-INTEGRATION.md` does not exist. Searches of both game and Arcade source trees found no alternative mobile guide or iframe bridge implementation. `docs/PLATFORM-FOUNDATION.md` exists and was read. Its **Iframe limitations** section explicitly states that no postMessage protocol, service serialization, data injection, save migration, or shared child-profile adoption is implemented. Its recommended sequence treats a versioned iframe bridge as future work.

## Verified architecture and contracts

| Area | Existing implementation | Integration consequence |
| --- | --- | --- |
| Game identity | Arena release 0.8.0, route `/games/arena`; standalone HTML/JavaScript and Electron wrapper | Keep identity and routes unchanged. |
| Platform registration | `src/games/arena/index.ts` declares platformVersion 1, pointer input, WebGL 2, iframe launch, independent data, no saves | This version describes the parent mount adapter, not child access to platform services. |
| Platform contracts | `src/shared/platform/contracts.ts`: PLATFORM_VERSION 1; GamePlatform, DeviceService, ProfileService, GameSaveService, GameLifecycle and navigation version 1 | These are in-process interfaces, not a transport protocol. |
| Launch | `src/shared/platform/launch.ts` supplies `context.platform` to the parent mount and manages abort/visibility/unmount | Arena's child cannot subscribe to the parent lifecycle through the current adapter. |
| Iframe adapter | `src/shared/legacy.ts`: deferred Launch button, revision URL, sandbox, session counting, iframe removal on cleanup | No child-ready handshake, service injection, message listener or bridge. |
| Device | `device.ts` reports viewport/layout, input capabilities, reduced motion and WebGL 2; subscriptions cover resize/orientation/media changes | Capability observation is available in the parent. It is not an input-action or gesture service. |
| Input primitives | Contracts define InputKind and device capability fields only | No shared action mapper, gesture/pointer ownership, cancellation or virtual-control adapter was found. Do not invent one. |
| Profile and navigation | `services.ts` supplies local profile identity and registry-checked navigation | Available to the parent; no child transport exists. |
| Saves | Scoped platform adapters delegate to existing PlayerServices keys | Arena currently owns session-only teams, loadouts and badges. It has no persistent payload to migrate. Do not introduce persistence as part of this work. |

## Arena-specific adaptation required once prerequisites exist

- **Actual mechanics:** automatic team/boss battles. Users select teams, moves and trainers, launch/pause matches, change camera, and inspect models. There are no manual combat keys to translate and no reason to add a joystick or attack pad. Preserve desktop native controls and simulation rules.
- **Touch:** enlarge native selection/toolbar targets; add pointer-ID ownership, capture release/lost-capture handling, and appropriate one-finger rotation/two-finger pinch zoom in Model View. Current inspector has one drag coordinate, pointerup/pointercancel, and mouse wheel zoom, but no pinch gesture or pointer-ID tracking. Apply scroll/zoom prevention only to the interactive model surface, allowing page and team-panel navigation.
- **Viewport:** replace the narrow-screen two-column sidebar arrangement where necessary; verify readable team cards, HUD and status cards; respect safe areas; test 320, 390, 820 and 1280 px and orientation transitions. Current media queries alone do not certify usable mobile gameplay.
- **Renderer:** retain Three.js/WebGL 2, ResizeObserver resizing and the existing pixel-ratio cap of 1.6. Evaluate the approximately 183.5 MiB embedded renderer/model bundle, 2048 shadow maps and effect load on mobile. Do not change battle difficulty or canonical stats for performance.
- **Lifecycle:** current game pauses on window blur; its requestAnimationFrame loop continues while paused. Add supported visibility/exit integration, cancellation of rendering, owned listener/observer cleanup, renderer teardown and handling of late model loads. A full view teardown is not currently exposed; `reset()` clears battle effects, not the renderer lifecycle.
- **Compatibility:** preserve single-boss mode, automatic team substitutions, survivor health/cooldowns, current session-only badge behavior, model cache bounds and offline/Electron launch.

## Exact shared contract gap

Before implementing the requested platform-integrated mobile support, the shared platform must provide the missing integration guide and a supported, versioned parent/iframe adapter. It must document at least:

1. Child initialization/readiness, supported-version negotiation and standalone fallback behavior.
2. Validated parent/child source and origin boundaries and subscription cleanup.
3. Device/viewport snapshots and updates usable in the child.
4. Visibility, focus/background, exit and disposal notifications with cancellation semantics.
5. Approved child navigation and applicable profile/save access, retaining existing game scope and payload ownership.
6. The supported input primitives, if any, or explicit guidance that game-owned inspector gestures should use Pointer Events directly.

These are missing capabilities to define centrally, not proposed API names or an Arena-local protocol. No bridge was created and no platform file was modified.

## Verification and completion limits

Existing tests are baseline regression evidence only: they do not exercise a new mobile integration, and no such implementation is claimed.

| Check | Result |
| --- | --- |
| Arena `npm test` | Passed: combat, all 12 autonomous fighters, 32 bosses, 15 trainer teams, substitutions and type-immunity decisions. |
| Arena JavaScript syntax checks | `node --check game.js` and `node --check src/arena3d.js` passed. |
| Arcade full suite, single worker | 203 passed; one existing Skate asset-serving test exceeded its 5-second timeout. No source or timeout changes were made. |
| Focused server-suite retry | All 11 passed with the original timeout; the previously timed-out Skate check took 3.77 seconds. This does not turn the initial full run into a clean full-suite pass. |
| Platform tests in the full run | All 22 service/lifecycle tests, two boundary tests and the profile UI test passed. |
| Arcade lint | `npm run lint` passed. |
| Arcade type checking | `npm run typecheck` passed. Arena itself has no separate lint/typecheck scripts. |
| Production build | Normal minified `npm run build` passed, including browser-game packaging. The pre-existing large-chunk warning remains. This local build does not publish the site. |
| Release artifacts | `npm run test:release` passed: 1,119 packaged files, 411.7 MiB. |

No new mobile tests were added because the required integration contract is missing. Desktop GPU/Electron checks and physical-device checks were not rerun for this documentation-only audit. The existing Arena logic checks passed; touch equivalence, viewport fit, orientation handling, cleanup and physical-device behavior are unverified.

## File-by-file changes

- Added `F:/Pokemon Arena/docs/MOBILE-INTEGRATION-AUDIT.md`: verified contracts, architecture findings, exact blocker, future game-specific adaptations, baseline check results and remaining device-test instructions.
- No other source files changed. Existing Arcade work in progress was preserved. The requested local production build regenerated ignored Arcade `dist/` artifacts; no deployment was performed.

New touch-equivalence tests, 320/390/820/1280 layout checks, orientation checks, bridge launch/exit/abort tests, and physical mobile GPU/browser checks remain blocked or unperformed. No save bytes were intentionally written, migrated, or replaced by Arena. Existing Arcade work in progress was left untouched. Nothing was committed, pushed, or deployed.

## Manual device checklist after the prerequisites are supplied

On iOS Safari and Android Chrome, test phone portrait/landscape and tablet layouts, safe areas, team/move/trainer selection, match start/pause/resume, camera, inspector rotation and pinch, interrupted gestures, app switching, hidden tabs, navigation back to the Arcade and relaunch. Confirm the same match state survives rotation and pause; ensure no held gesture survives cancellation/exit, no background simulation continues, session-only badges remain session-only, and existing browser storage is unchanged. Test sustained elemental effects and several consecutive team substitutions on real WebGL 2 devices. Desktop mouse, wheel, native keyboard selection and standalone/Electron behavior must also regress cleanly.
