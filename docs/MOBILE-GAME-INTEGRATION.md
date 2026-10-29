# Mobile game integration — implemented API v1

This guide describes code in this repository, not a proposed contract. The existing platform API remains version 1. Mobile and iframe APIs are additive, independently versioned at 1. No game was migrated as part of this implementation. The six existing registrations, launch routes, gameplay and save formats remain in place.

## Audit and ownership

The hub owns discovery, navigation, local trainer identity and shared services. Games own rendering, controls, gameplay, derived Pokémon stats and their save payloads. Existing device, lifecycle, profile and scoped-save services are reused. `GamePlatform.mobile` is optional so existing v1 contexts remain source-compatible; the current service factory supplies it. No shared module imports game code.

Inline games receive `context.platform` from the launch adapter. Legacy Chess, Arena and Skate currently use the existing deferred iframe launcher. That launcher does **not** automatically grant the new bridge or change those children. Bridge adoption requires a separate, explicitly configured parent adapter and child integration. The game projects now live under `games/chess`, `games/arena` and `games/pokemon-skate`; their bridge adoption remains a separate task. See [folder migration](GAME-FOLDERS.md).

Reviewed audits: `games/chess/MOBILE-INTEGRATION-AUDIT.md` and `games/arena/docs/MOBILE-INTEGRATION-AUDIT.md`. Chess and Arena use the same bridge contract below. They do not require separate platform implementations.

## Source paths and versions

All imports below are source imports relative to the Arcade repository root; there is no published npm package or runtime module served at these TypeScript paths. Games inside this repository can import the shared source through relative paths supported by their bundler. A separately hosted game outside the repository must vendor these files or consume a deliberately packaged copy, keeping relative imports intact. The client bridge has only type dependencies on platform contracts and no runtime dependency on hub services or game modules.

| Source | Public API |
| --- | --- |
| `src/shared/platform/contracts.ts` | `PLATFORM_VERSION = 1`, existing `GamePlatform`, lifecycle, device, profile, data, saves, analytics |
| `src/shared/platform/mobile-contracts.ts` | `MOBILE_API_VERSION = 1`, pointer/button/stick and viewport interfaces |
| `src/shared/platform/input.ts` | `createPointerSurface`, `createActionButton`, `createVirtualStick` |
| `src/shared/platform/viewport.ts` | `createViewportAdapter` |
| `src/shared/platform/mobile.ts` | `createMobileServices(lifecycle)`; lifecycle-bound factories |
| `src/shared/platform/bridge-contracts.ts` | `IFRAME_BRIDGE_VERSION = 1`, capability/message/error/client/host types |
| `src/shared/platform/iframe-bridge.ts` | `createIframeClient`, low-level `createIframeHostBridge` |
| `src/shared/platform/platform-iframe.ts` | `connectPlatformIframe(frame, platform, options)`; authorized shared-service adapter |
| `src/shared/platform/bridge-schema.ts` | Wire validation used by both ends |

## Inline controls and cancellation

```ts
// Inside an inline game's mount(context), using its own DOM elements:
const mobile = context.platform?.mobile;
if (!mobile) return mountExistingControls(); // older v1 context
const stick = mobile.stick(moveSurface, {deadZone: 0.15});
const action = mobile.button(actionSurface);
const offMove = stick.subscribe(({x, y}) => setMovement(x, y));
const offAction = action.subscribe(held => setActionHeld(held));
return () => {
  stick.dispose(); action.dispose(); offMove(); offAction();
};
```

These are pointer primitives, not UI widgets, keyboard bindings or game rules. Keep keyboard/gamepad controls game-owned. Buttons still need accessible names, focus behavior and keyboard activation; use native buttons for ordinary menus. Do not replace native click handling with a continuous action button unless the gameplay needs held state.

`pointers(element, options)` returns independent pointer IDs via `snapshot()` and `subscribe(event)`. Events contain `version`, `type` (`start`, `move`, `end`, `cancel`), `pointer`, remaining `active` pointers, and cancellation `reason` when present. Samples include client coordinates, element-relative CSS coordinates, normalized coordinates, buttons and pressure. Normalized coordinates can exceed [0,1] outside the element. End/cancel events exclude the released pointer from `active`.

`button(element, options)` exposes `pressed()` and boolean subscriptions. It remains held until its last finger releases. `stick(element, {deadZone})` exposes `value()` and vector subscriptions; first pointer owns the stick, radial magnitude is capped at 1, y is positive downward, and releasing it returns to zero without handing ownership to another held finger. The default dead zone is .15; valid values are [0,1).

All three expose `setEnabled`, `cancel(reason?)`, and idempotent `dispose`. Cancellation clears held state on pointer cancellation, lost capture, window blur/pagehide, hidden document, disabling, abort or disposal. Window listeners handle releases outside the element; pointer capture is used when available. Separate controls support simultaneous fingers. Games implement pinch/rotate gestures using the raw pointer surface rather than changing stick semantics.

`InputOptions` accepts `signal` and `touchAction` (`none`, `auto`, `pan-x`, `pan-y`; default `none`). Only the supplied surface is styled; its previous touch action is restored on disposal. Owned pointer down/move events prevent default; other surfaces remain available for scrolling. Choose the smallest appropriate control surface. Coordinates assume an axis-aligned element; CSS rotation/skew needs a game-specific coordinate transform.

The `platform.mobile` factories bind both the caller signal and platform lifecycle signal, so a caller cannot override game-unmount cancellation. Direct imports accept `signal` explicitly:

```ts
import {createPointerSurface} from '../src/shared/platform/input';
const pointers = createPointerSurface(modelSurface, {signal: gameAbort.signal});
const off = pointers.subscribe(event => updateGameOwnedGesture(event.active));
// Unsubscribe listeners and dispose controls when the game leaves.
```

## Viewport and renderer ownership

```ts
import {createViewportAdapter} from '../src/shared/platform/viewport';
const viewport = createViewportAdapter(container, {
  signal: gameAbort.signal, maxPixelRatio: 1.6,
});
function resize() {
  const view = viewport.refresh();
  // For a plain canvas; changing backing dimensions clears its context state.
  viewport.resizeCanvas(canvas); // preserves CSS dimensions by default
  updateProjection(view.width, view.height);
}
const off = viewport.subscribe(resize);
resize();
```

For Three/WebGL renderers, consume the snapshot and use the renderer's sizing API instead of resizing its canvas behind its back. `resizeCanvas(canvas, {cssSize: true})` additionally sets CSS width/height; it returns whether backing dimensions changed. No renderer is resized automatically.

Snapshots contain element **border-box** CSS width/height, raw `devicePixelRatio`, capped `pixelRatio`, rounded backing `pixelWidth/Height`, element orientation (`portrait`, `landscape`, `square`), screen orientation type/angle, safe-area insets and optional visual-viewport width/height/offsets/scale. Default DPR cap is 2; explicit caps must be positive and at most 8. Keep the existing game-specific DPR caps when adopting this API. Dimensions may be zero for hidden containers.

ResizeObserver, window/orientation, visual-viewport and DPR media-query changes are coalesced per animation frame. `refresh()` measures immediately; `snapshot()` returns the last measurement. Subscriptions report changes, not an initial notification. Disposal/abort removes listeners, observers, pending frames and the hidden CSS safe-area probe. Without ResizeObserver, window events and explicit refresh remain available.

Use `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` when edge-to-edge layouts need nonzero CSS `env(safe-area-inset-*)`. Insets describe the document viewport, not automatically applied padding or an intersection with the game element. Apply them once, with layout ownership decided by the game. Iframe parent snapshots describe the frame's rectangle and parent document; a child should also measure its own content and virtual keyboard with a local adapter.

## One iframe contract for Chess, Arena and other games

The bridge works with same-origin or separately hosted HTTP(S) iframe games. Both sides must bundle the client/host implementation and use the same stable registry game ID. Configure trusted **exact origins** from deployment configuration; never trust a wildcard, arbitrary query parameter or unverified referrer. Parent `childOrigin` must match `frame.src`. Child `parentOrigin` must match the actual hub origin (including localhost port). Sandbox settings must preserve the child's real origin; opaque `null` origins and `file:` are intentionally unsupported. Hosting CSP/frame-ancestors/X-Frame-Options must permit the intended embed.

Parent example, in a future game's launch adapter after the iframe is attached:

```ts
import {connectPlatformIframe} from '../src/shared/platform/platform-iframe';
const bridge = connectPlatformIframe(frame, platform, {
  childOrigin: 'https://games.example',
  permissions: ['device', 'viewport', 'lifecycle', 'profile.read', 'navigation'],
  allowedGameIds: [], // library requests allowed; no cross-game navigation
});
// launch cleanup:
bridge.dispose();
```

Grant `save.read` / `save.write` only after defining a parent-side `validateSave(value)` for that game's actual shared-save schema. Validation is mandatory for either save permission. `save.load` returns null for missing/invalid payloads; `save.store` rejects invalid payloads. No child can name a storage key, profile ID, namespace or another game's scope. The adapter delegates to the already bound `platform.saves`, retaining its existing envelope/storage-failure behavior. It does not convert or adopt legacy standalone storage. Save-store acknowledgement is not a guarantee of durable disk storage: the existing player service may use its memory fallback when browser storage fails.

Child example (identical implementation for either game; only configured identity/origin differs):

```ts
import {createIframeClient} from '../src/shared/platform/iframe-bridge';
const arcade = createIframeClient({
  gameId: deployment.gameId, // 'chess' OR 'arena'
  parentOrigin: deployment.arcadeOrigin,
  capabilities: ['device', 'viewport', 'lifecycle', 'profile.read', 'navigation'],
});
const offStatus = arcade.subscribeStatus(status => {
  if (status.state === 'ready' && status.capabilities.includes('profile.read')) {
    void arcade.profile.get().then(showTrainer).catch(showLocalTrainer);
  }
});
const off = arcade.subscribe(note => {
  if (note.type === 'lifecycle') {
    setPlatformSuspended(note.value.visibility === 'hidden'
      || !note.value.focused || note.value.phase === 'leaving');
  }
  if (note.type === 'viewport') applyParentLayoutHints(note.value);
  if (note.type === 'device') updateControlHints(note.value);
});
// On teardown: off(); offStatus(); arcade.dispose();
```

Status subscriptions immediately receive current status. Notification subscriptions only receive subsequent messages. The parent sends initial device/viewport/lifecycle snapshots after readiness, then updates. Register child notification listeners immediately after construction. `arcade.signal` represents the current negotiated session and aborts on reconnect, timeout, incompatibility or disconnect. Read it again after reconnect; an old signal stays aborted. Explicitly connect lifecycle notifications to game-owned timers/rendering and input cancellation. The bridge cannot pause an unmodified game.

Client services:

- `profile.get(): Promise<PlayerProfile>` — read-only `{version:1,id,displayName}` local trainer identity. No rename, account login or cloud identity.
- `saves.load(validator): Promise<T|null>` and `saves.store(json): Promise<void>` — negotiated, parent-validated current-game shared-save scope only.
- `navigation.library()` / `navigation.openGame(stableId)` — requests, not arbitrary URLs. Cross-game destinations need both a parent allowlist and registry membership.
- `request(request, {signal?})` — typed low-level RPC with optional cancellation of the caller's wait. Cancellation cannot undo a completed service operation and does not remotely cancel an individual request.
- `status()`, `subscribeStatus`, `subscribe`, `reconnect`, `dispose`; host additionally exposes `publish(notification)` (false if not ready/permitted/valid).

There are no bridge APIs for profile mutation, arbitrary storage, analytics, Pokémon catalog transfer, fullscreen, audio, or game-specific commands. Inline games retain existing v1 APIs. Canonical Pokémon data remains separate from game stat interpretations; a future read-only data bridge needs explicit bounded query DTOs and versioning, not serialization of database objects.

### Negotiation, validation and failures

Wire channel is `pokemon-arcade.bridge`. Client `announce` and parent `offer` advertise supported versions `[1]` and capabilities; a fresh parent-generated session nonce binds `accept` and `ready`. The client accepts only the intersection of its requested capabilities and the parent's permissions. Host rejects escalation. Incompatible versions fail closed without granting services. Version-1 sessions validate every envelope, known method, exact object keys, source window, origin, game ID, session, response shape and notification sequence. Request IDs increase within a session and duplicates are ignored. Do not send custom messages under this channel.

Permissions are `device`, `viewport`, `lifecycle`, `profile.read`, `save.read`, `save.write`, `navigation`. Parent grants are authoritative and explicit. The high-level adapter cannot grant service access outside its game-bound platform context. Use the low-level host only when supplying an equally constrained handler; it checks permissions and schema but the handler owns application authorization. Its handler receives a session abort signal; asynchronous handlers must check it before side effects.

Only JSON DTOs are accepted: finite numbers, no functions/binary/cycles, reserved prototype keys rejected, depth at most 20, bounded node/collection counts, UTF-8 envelope at most 64 KiB. This limit includes headers; large game saves need a separate design rather than bypassing validation. Invalid messages are ignored without executing services. Request/service errors expose stable codes, not exception details: `forbidden`, `invalid-request`, `invalid-save`, `service-error`, `not-ready`, `timeout`, `disconnected`, `cancelled`, `incompatible`, `busy`.

Defaults: handshake/request timeout 5 seconds, parent heartbeat 10 seconds, disconnect threshold 30 seconds (detected at the next heartbeat check). Timing options permit 10–300,000 ms and disconnect must be at least twice heartbeat. Max 32 in-flight requests per endpoint. Client rejects pending calls on disconnect/reconnect/disposal; host invalidates queued work and old session responses. Reload starts a fresh session. Close/pagehide, iframe removal, lifecycle abort and explicit dispose remove host timers/listeners; client disposal removes its listeners/timers. High-level subscriptions and owned viewport resources are released on host disposal. Timeout/disconnect retains transport listeners to permit explicit reconnect; call dispose to end ownership. Cleanup is idempotent.

When opened as a top-level page, the client enters `standalone` and sends nothing. Existing children with no bridge simply continue running while the parent handshake times out. Games must continue existing local/standalone gameplay when the bridge is absent, denied or incompatible, and catch rejected service calls. Adding a bridge must not make core gameplay wait indefinitely for the hub or silently replace standalone saves.

## Game-specific follow-up work (not implemented here)

- **Chess:** install/configure the common client; wire lifecycle into engine/search/timers and renderer cleanup, cancel late loads, improve touch targets and safe-area layout. Keep its existing DPR cap 1.7 and all `pokemon-chess-*` keys (session, puzzles, badges, camera, duel style, audio). Any shared save adoption requires a separate explicit schema decision; no automatic conversion is provided.
- **Arena:** install/configure the same client; wire lifecycle into battle timers/model previews/renderer cleanup and implement game-owned two-pointer model gestures using the raw surface. Current v0.8 automatic team/boss battles do not call for invented movement/attack controls. Preserve DPR cap 1.6, session-only teams/loadouts/badges, and standalone operation. Its large model bundle needs physical-device memory/GPU testing separately.
- **Caravan and other inline games:** opt into the lifecycle-bound controls/viewport only where needed; retain existing save validators and game stat adapters. Skate can adopt the same bridge later; mobile gameplay is not certified by this platform task.

## Required verification

`tests/mobile-input.test.ts` covers independent pointers, cancellation, simultaneous stick/button use, cleanup and lifecycle binding. `tests/mobile-viewport.test.ts` covers sizing/DPR/orientation/safe-area/visual-viewport updates and cleanup. `tests/iframe-bridge.test.ts` uses representative iframe clients for **both actual registry IDs**, exercising the same generic parent adapter and client APIs with no game-specific branch. It checks capability limits, schema/origin/source/session rejection, scoped storage isolation, untouched legacy Chess keys, navigation limits, reload, timeout, heartbeat, abort and standalone fallback. These are simulated clients, not a claim that the game projects already consume services.

Run `npm run typecheck`, `npm run lint`, `npx vitest run --maxWorkers=1 --pool=threads`, `npm run build`, then `npm run test:release`. Existing launch/save/server tests remain regression gates for all six games. For each later game integration, additionally verify physical touch multi-pointer use, interruptions while held, rotation/DPR/keyboard/safe-area changes, renderer disposal and repeated launch/leave, wrong-origin/version failures, denial/disconnect fallback, and exact old save bytes/keys. Test real separately hosted origins and hosting headers in that game's deployment. Automated DOM tests do not certify browser GPU performance, hardware gestures or a game's mobile compatibility.

Verified on 2026-10-24: **236 tests passed in 36 files**, including 32 new mobile/iframe tests (9 input, 5 viewport, 18 bridge). Type checking, lint, the normal minified production build, and release verification passed. The release contains 1,119 files (411.7 MiB), including all bundled game entry dependencies. The existing large-chunk build warning remains. The shared API foundation is ready for game integration; the games themselves have not adopted it and are not certified mobile-ready. No commit, push or deployment was performed.

