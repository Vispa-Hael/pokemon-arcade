# Pokémon Skate — standalone 3D game (v0.4)

All game source lives in `F:\Pokemon Skate`. Pokémon Arcade contains only a launcher and a browser-build snapshot; this project runs independently.

## Play: Easy Flow

Open `http://127.0.0.1:4176/` after starting the dev server. WebGL 2 is required.

- Hold **W + J** to ride and continuously flip. Hold **K** for spins, **L** for grabs; combine buttons to chain categories.
- **A/Left turns left; D/Right turns right** from the chase camera. Ground, air and sideways rail pop-offs use the same corrected steering convention.
- The rider automatically hops for tricks, pops off ledges and rail ends, aligns landings, and completes late tricks at contact.
- Glide close to a rail while airborne to **grind automatically**. No C or precision catch timing is needed. The Rail practice drop-in lines up a straight approach.
- **Space** optionally charges/releases an ollie. **C** holds a ground manual. **E** pumps curved transitions. **Shift** activates the rider's signature.
- **V** changes camera; dragging rotates it. **Escape** pauses, **R** restarts.
- Release trick buttons and ride on stable ground for **1.25 seconds** to bank. That grace period lets another trick continue the combo.

Holding W adds a bounded ground push when an assisted hop starts, so W + a trick button travels and builds cruising momentum from rest. Air steering redirects existing momentum; it does not add horizontal speed. Nearby low curbs and small obstacles are assisted rather than causing routine crashes. Extreme impacts and leaving the park below its recovery floor still have a reliable bail/recovery path.

Gamepad: left stick/D-pad moves; hold X/B/Y for flip/spin/grab; A optional ollie, LB manual, RB signature, left trigger pump, right trigger camera, Start pause. Controller hardware has not been physically tested.

## Run, verify, build

```powershell
cd 'F:\Pokemon Skate'
npm ci
npm run dev
```

Dependencies are already installed here. Stop dev before `npm run preview`; both use port 4176.

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

`dist/` is a standalone static site with local character data and models, including support for subfolder hosting. No runtime external Pokémon API is needed. The current suite has **61 tests** covering steering projection, continuous held-input chains, forgiving landings, edge/rail pops, automatic catches, bounded assists, slope/gravity, replay consistency, scoring, recovery and UI lifecycle. Browser smoke testing confirmed W + J from rest into repeated flips and an automatic grind without C/Space.

## Structure

- `src/game/engine.ts`: 120 Hz XYZ skating, surface contact, flow assists, tricks, scoring, recovery and deterministic replay.
- `src/game/rails.ts`: explicit 3D rail frames and swept proximity/contact checks.
- `src/game/render.ts`: Three.js park, 3D riders, board, lighting, camera and GPU cleanup.
- `src/game/index.ts`: session UI, logical keyboard/gamepad input and lifecycle.
- `src/game/profiles.ts`, `src/data/`: bounded stats and an independent four-species offline snapshot.
- `src/shared/`: game-owned persistence and contracts.
- `public/models/`, `public/MODEL-CREDITS.md`: bundled Pikachu/Squirtle models and attribution. Machop/Gengar use original procedural 3D meshes.
- `docs/`: current implementation notes and archived original specification.

## Arcade and records

Build this project, then launch Pokémon Skate from the arcade library. The local arcade serves only this folder's `dist` at `/legacy/pokemon-skate/`; it imports no gameplay source. Its release packager embeds browser output for static hosting. Source remains here. Refresh the arcade's browser snapshot after rebuilding before publishing.

Local records belong to the serving origin: direct port 4176 and arcade port 4173 have separate saves. Tick logs export version 4 with the physics version; older logs describe different tuning and should not be compared as identical runs. No accounts or cloud synchronization are used.

Pokémon and existing models retain their original ownership/attributions. The small character snapshot was copied from the local PokéAPI-derived catalog, not imported from the arcade at runtime. This remains a fan-game prototype.
