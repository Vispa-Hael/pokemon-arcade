# Mobile integration audit — 2026-10-24

Status: blocked by missing platform prerequisites. No gameplay, save, route, version, or shared platform changes made.

## Verified prerequisites

- Read `F:/Pokemon Arcade/docs/PLATFORM-FOUNDATION.md`.
- Required `F:/Pokemon Arcade/docs/MOBILE-GAME-INTEGRATION.md` does not exist. A filename search of the Arcade project found no replacement mobile integration guide or bridge implementation.
- `src/shared/platform/contracts.ts` exports `PLATFORM_VERSION = 1`. Device, profile, Pokémon data, save, analytics, lifecycle and navigation services are version 1. There is no shared input service in this contract.
- `src/shared/platform/launch.ts` supplies these services to the parent mount, with an abort signal and visibility notifications.
- `src/shared/legacy.ts` mounts Chess in a sandboxed iframe, starts its session after Launch, and removes the iframe on cleanup. It supplies no child service adapter or handshake.
- `src/games/chess/index.ts` retains ID `chess`, route `/games/chess`, release `1.0.0`, and `platformVersion: 1`. That declaration describes the parent adapter, not child adoption.
- The foundation guide's “Iframe limitations” section explicitly states: “No `postMessage` protocol, service serialization, data injection, save migration or shared child-profile adoption is implemented.”

## Existing Chess architecture and adaptation points

| Files | Existing behavior | Required mobile work after contracts are available |
| --- | --- | --- |
| `game.js` | Legal chess rules and DOM board; selection followed by destination activation; promotion dialog | Preserve the same actions and rules; verify touch selection, cancellation, accessible focus and promotion targets. No simultaneous controls are needed for turn-based chess. |
| `play-modes.js`, `engine-client.js` | Local/computer/puzzle modes, asynchronous computer search and puzzle replies | Coordinate pause, resume and exit with pending searches/replies without changing difficulty or position. |
| `tabletop3d.js` | Three.js renderer, click raycasting, pointer hover labels, ResizeObserver, continuous animation loop; pixel ratio capped at 1.7 | Touch hit testing and cancellation, readable selected-piece feedback, orientation sizing, background suspension, observer/listener/renderer disposal and late-load cleanup. Current rendering does not subscribe to platform lifecycle. |
| `scene.js`, `style.css`, `scene.css`, `index.html` | Camera controls, responsive styles and original artwork fallback | Verify safe areas, touch spacing and board/HUD visibility at 320, 390, 820 and 1280 pixels; test portrait/landscape without resetting state. |
| `league-app.js` | League UI, session persistence, coaching, replay, audio and heartbeat timer | Suspend/resume transient work and audio; clean up owned resources; adopt only supported profile/navigation services. |

Chess owns existing localStorage keys: `pokemon-chess-puzzles`, `pokemon-chess-session`, `pokemon-chess-badges`, `pokemon-chess-camera`, `pokemon-chess-duel-style`, and `pokemon-chess-audio`. Keep their formats and keys unchanged. The Arcade scoped save service uses a different namespace and is not a compatible replacement for those bytes. No save migration is authorized.

## Exact contract gap

The child needs a documented, versioned iframe adapter for device/viewport snapshots and subscriptions, lifecycle visibility and teardown, navigation to the library, and profile access where applicable. Its contract must specify initialization/version negotiation, source/origin validation, disposal/subscription behavior, and how game-owned saves remain independent. Any shared touch/input primitive and its cancellation semantics must be documented if provided. These are requirements for the platform owner, not newly invented APIs.

The user explicitly instructed reporting a blocker when the guide or required contracts are unavailable. Implementation is therefore held at this boundary rather than introducing a private protocol or rewriting Chess as an inline game.

## Verification and next steps

- Completed filesystem/source audit only. No mobile implementation is claimed.
- No tests, lint, typecheck or production build were run for this audit-only change. Chess currently defines `test`, `build` and `start` scripts, but no lint/typecheck scripts.
- GPU rendering, browser viewport behavior, physical touch devices and desktop regression gameplay were not verified in this audit.
- Once the guide and supported bridge are supplied, implement the game-owned changes above and add tests for touch/desktop action parity, release/cancel, pause/resume, save preservation, iframe launch/exit and cleanup. Run existing suites and production builds.
- Browser QA must cover widths 320, 390, 820 and 1280, orientation changes, selecting/moving/capturing/promoting, scrolling outside the board, background/resume, exiting during search/loading and reopening with original saves intact. Physical phone/tablet QA remains necessary after automated verification.

Only this audit document was added. Nothing committed, pushed or deployed.
