# Mobile integration audit — blocked by missing platform prerequisites

Audit date: 2026-10-24 (America/Denver). Game: Pokémon Skate v0.4.0, source `F:/Pokemon Skate`, Arcade route `/games/pokemon-skate`. This is a game-owned audit report, not a replacement for the missing shared integration guide or a new API specification.

## Blocking evidence

1. Read `F:/Pokemon Arcade/docs/PLATFORM-FOUNDATION.md` in full. Its “Iframe limitations” section states: “The parent adapter receives platform context; child windows do not.” It further explicitly says no postMessage protocol, service serialization, data injection or shared child-profile adoption is implemented. Its recommended migration sequence calls for designing an explicit versioned iframe bridge in future work.
2. `F:/Pokemon Arcade/docs/MOBILE-GAME-INTEGRATION.md` does not exist. There is also no `F:/Pokemon Skate/docs/MOBILE-GAME-INTEGRATION.md`. Filename searches across both documentation folders and the Arcade source found no alternative mobile integration guide or bridge adapter.
3. Verified actual platform source, rather than assuming the foundation document alone is current:
   - `F:/Pokemon Arcade/src/shared/platform/contracts.ts`: `PLATFORM_VERSION = 1`; `GamePlatform`, DeviceService, ProfileService, PokemonDataService, GameSaveService, GameAnalyticsService, GameLifecycle and navigation are version 1.
   - `device.ts`, `services.ts`, `launch.ts`: these compose in-process services and pass them through `context.platform` to the managed parent mount.
   - `F:/Pokemon Arcade/src/shared/legacy.ts`: constructs a deferred sandboxed iframe and starts its existing parent session. It passes a revision URL, but sends no platform context or messages to the child and registers no child transport.
   - `F:/Pokemon Arcade/src/games/pokemon-skate/index.ts`: declares `platformVersion: 1`, iframe launch, independent Pokémon data and game-owned saves; inputs remain keyboard/gamepad. This declares adoption by the parent launcher, not by Skate's child application.
4. `InputKind` enumerates keyboard/pointer/touch/gamepad, and device snapshots report capabilities. Those declarations are not shared touch/action primitives. No versioned shared input service or touch-control adapter was found in the platform modules or shared source.

The user's required-initial-audit rule explicitly says to report a blocker if the shared mobile guide or required contracts are unavailable rather than invent APIs. Implementation that depends on these prerequisites is therefore blocked. No local bridge, parent-window service introspection, guessed messages, duplicated platform services, or shared-platform edits were introduced.

## Current game architecture

| Area | Verified behavior / ownership |
| --- | --- |
| Bootstrap | `src/main.ts` builds the standalone UI, constructs the local four-species catalog and PlayerServices, mounts the game, and cleans it up on pagehide. It receives no Arcade platform object. |
| Contracts | `src/shared/game.ts` defines Skate's independent synchronous mount and GameContext; it contains no `platform` field. |
| Simulation | `src/game/engine.ts` owns the shared fixed 120 Hz XYZ physics, Easy Flow assists, trick/combo/rail state and replay. All modes use it. |
| Logical input | `src/game/index.ts` maps keyboard/gamepad state into held/pressed/released Action sets, then assigns them to simulation ticks. This is the correct game-owned seam for equivalent touch actions without altering mechanics. |
| Existing controls | Push/brake/steer, optional charged jump, held flip/spin/grab chains, manual, pump, signature, camera, pause and restart. Automatic landings and grinds are existing gameplay, not mobile simplifications. |
| Pointer handling | Canvas pointer capture/drag rotates the camera, with pointerup/pointercancel handlers. This is camera interaction only; there are no touch movement or action controls and no gameplay multi-touch ownership/release model. |
| Rendering | `src/game/render.ts`: Three.js WebGL 2 renderer, ResizeObserver, client-size aspect updates, DPR capped at 1.5, 2048-pixel shadow map, local async GLBs with a stale/disposed token guard, geometry/material/texture disposal and context release. |
| Responsive CSS | The canvas preserves a 1200/620 ratio. HUD wraps to three columns below 700px and auxiliary content wraps. There are no gamepad-sized touch targets, gameplay control dock, safe-area insets or phone gameplay layout. At 320px, the normal canvas ratio alone gives insufficient play area for full touch controls. |
| Pause/background | Blur/hidden document clears held inputs and pauses an active run. Explicit pause/resume resets timing/accumulator. The frame loop still schedules and renders while paused; it does not adopt the parent platform cancellation/visibility service. |
| Cleanup | Game cleanup records eligible banked score, cancels its animation frame, removes keyboard/blur/visibility listeners and disposes renderer resources/listeners. No platform subscription exists to dispose. |
| Navigation/profile | Standalone header reloads the game. It has no supported parent-library navigation call or shared trainer identity access. No source imports another game. |

## Existing saves must remain unchanged

`src/shared/player.ts` owns the `pokemon-skate:v1:` storage prefix and `{version: 1, value}` envelopes. Score lists are under `scores:pokemon-skate-3d-free` and `scores:pokemon-skate-3d-run`; settings are under `settings:pokemon-skate`. Duplicate result IDs are ignored and failures fall back to session memory with a warning. There is no saved active-run payload. The mount's `saveVersion: 2` metadata and exported version-4 replay logs are separate from the storage envelope.

The parent scoped GameSaveService instead delegates to Arcade's existing `pokemon-arcade:v1:save:<game>` payload keys; it is not a compatible substitute for Skate scores/settings. Foundation documentation explicitly retains Skate's separate namespace. Mobile integration must not migrate these keys, apply a profile prefix, overwrite envelopes, reassign historic results or double-report sessions/results. This audit did not call any game save/record/settings operations.

## What the Arcade already provides

- Versioned device/input-capability detection, viewport layout snapshots, resize/orientation notifications and reduced-motion information.
- Managed parent launch/abort/visibility lifecycle and deferred iframe session accounting.
- Validated library/game navigation, local profile identity and canonical Pokémon data services for managed mounts.
- Existing save/result adapters for their existing Arcade keys.
- Responsive hub shell, input advice and focus/fullscreen toolbar.

These are useful parent-owned services. They are not accessible to the independent iframe through any currently supported transport. Same-origin storage or `window.parent` access does not establish a supported versioned contract.

## Exact contract gap to resolve

The platform owner needs to provide the referenced shared mobile guide and a supported, versioned iframe-child adapter/transport. For this game it must define:

- How a child discovers/negotiates the supported platform version, and how standalone launch remains supported.
- How device/viewport/reduced-motion snapshots and updates reach the child, with subscriptions and teardown.
- How parent visibility, launch cancellation and exit/unmount reach the child so active input is released and background work stops safely.
- How the child requests library navigation and reads the applicable profile identity through supported services.
- Origin/source validation, message/payload validation, readiness/error handling and ownership of subscriptions/pending requests.
- The supported input primitives, if any, or explicit guidance for game-owned pointer-to-logical-action controls. The current input-kind enum alone is not an action API.
- Confirmation of game-owned save preservation and existing iframe session ownership; save translation or migrations are neither needed nor authorized here.

This list describes missing capabilities, not invented method names, message schemas or an implementation. No unrelated platform change is proposed as if it already existed.

## Game work that remains after prerequisites are supplied

- Map independent per-pointer holds to the existing Action sets, with simultaneous ride/steer/trick controls; optional ollie, manual, pump, signature, camera, pause/restart and supported exit navigation. Keep keyboard/gamepad mappings and simulation unchanged.
- Release/cancel controls on pointercancel, lost capture, pause, background, parent abort, orientation/layout replacement and exit. Avoid conflicts with canvas camera drag. Use actual shared primitives if the guide supplies them.
- Create a compact phone/tablet HUD and control arrangement with safe-area CSS, at least 44–48px targets, multi-touch support and practical portrait/landscape play. Prevent scrolling/zoom only on game interaction surfaces, preserving normal page/form use.
- Adapt viewport/DPR/render scheduling using the supported services; stop unnecessary background/paused rendering and verify cleanup without changing physics or difficulty.
- Add touch-equivalence, desktop regression, rotation, focus/input release, save-byte preservation, child launch/exit and bridge contract tests against the real adapter.

## Baseline verification performed

| Check | Result |
| --- | --- |
| `npm test -- --maxWorkers=1 --pool=threads` | 61 existing tests passed in 4 files. Includes current desktop UI lifecycle and physics/replay regressions; these are not mobile certification. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed. |
| `npm run build` | Passed, including normal minification. Existing >500kB chunk advisory remains. |
| Mobile 320/390/820/1280px | Not performed; no mobile input/platform implementation exists to certify. Existing CSS inspection is not viewport verification. |
| Orientation, touch hardware, physical controller, mobile GPU/browser | Not performed. |

No gameplay source, rules, routes, game version, save schema, platform module, other game, or checked-in browser snapshot changed. The production build regenerated ignored `dist` output. No commit, push or deployment was made.

## File-by-file change summary

Only `docs/MOBILE-INTEGRATION-AUDIT.md` was added: audit evidence, verified versions/adapters, save/lifecycle inventory, exact blockers, baseline results and the remaining verification checklist. No new mobile behavior tests were added because there is no new mobile behavior or authorized replacement contract to test.

## Remaining manual verification once integrated

1. On physical phone/tablet hardware, launch Skate both directly and through the Arcade's supported child adapter. Verify origin-specific existing saves remain intact.
2. At 320, 390, 820 and 1280px, check that gameplay, HUD, all controls and pause/exit remain visible without overlap/overflow; include portrait, landscape, display cutouts and browser toolbar changes.
3. Hold throttle, steering and a trick simultaneously with separate fingers. Cross controls, release outside them, cancel capture, rotate, switch apps and return; ensure nothing remains held and the session resumes only according to the existing pause policy.
4. Verify keyboard, mouse camera drag and standard gamepad still produce the same logical inputs. Play both modes, charged ollies, tricks, manuals, pumping, signature, rails and record banking without altered difficulty.
5. Exercise pause/resume, restart, parent navigation, child teardown and repeated launch. Check that frame/listener/GPU resources are released and late model loads cannot revive an unmounted scene.
6. Verify saved envelope/key bytes and prior results/settings before and after play and under storage denial. Confirm that parent session accounting is not duplicated.
7. Record browser/GPU/device details and frame/input performance. Desktop DOM emulation does not certify iOS Safari/Android Chrome touch routing, WebGL availability, memory pressure or safe-area behavior.
