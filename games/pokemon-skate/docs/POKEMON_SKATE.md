# Pokémon Skate v0.4 — Easy Flow implementation

The current user direction prioritizes easy riding and continuous tricks. It supersedes the strict timing/landing and fresh-press rail-catch requirements in the archived original specification and previous prototypes. There is no side-scrolling mode.

## Controls and default assistance

A/Left turns toward screen-left and D/Right toward screen-right in the standard chase view. Three.js views a rider travelling along +Z from behind; screen-right is therefore -X, not +X. The controller now uses left-minus-right consistently for ground yaw, air momentum rotation and sideways rail pop-offs. Regression tests project movement into the camera's right vector at four cardinal headings.

Holding J/K/L repeats flips/spins/grabs. A trick button on ground starts an assisted hop. W adds at most 2 m/s of ground push per hop toward 7 m/s cruise so holding W + J from rest genuinely rides through the park. Gravity is 16 m/s²; manual ollies range from 7.2 to 9.5 m/s before profile effects. The automatic hop is 7.2 m/s before profile effects. This is intentional arcade assistance, not a claim of unassisted skateboard realism.

Walking/rolling off a height discontinuity grants a 4.8 m/s minimum edge pop. Rail endpoints give the same pop and immediately start buffered held tricks. Ground contact automatically realigns the board and completes unfinished tricks, with an Assisted landing outcome. Normal landings do not bail for incomplete flips or board-angle mismatch. Only extreme normal impact (32 m/s scaled by stability and the active Squirtle signature) fails landing evaluation. Curb rises up to 1.1 m receive a step assist; small static obstacles get a recovery hop. Park walls stop the outward component rather than triggering ordinary-speed bails.

Air steering rotates the existing horizontal velocity vector without increasing its magnitude. Holding Space retains the optional charge/release ollie. Lip grace is 0.25 s and landing jump buffering 0.3 s; neither allows an arbitrary double-jump. Ground combo banking waits 1.25 s, giving time to link the next action. Repeated identical tricks diminish in value; each validated action scores once.

## Rails

`rails.ts` defines 3D endpoints, tangent/normal frames, board contact offset and swept sample queries. Automatic catches require actual nearby airborne contact within 1.15 m horizontally and 0.65 m vertically of the rail's board-contact frame. Rising, distant, stationary or extreme-impact approaches are rejected. C and a fresh input window are no longer prerequisites. Sideways approaches redirect into the rail; retained horizontal momentum is bounded at 90% of incoming horizontal speed and total catch speed cannot exceed the pre-catch kinetic-speed envelope. The bounded position alignment is an explicit assist.

Unfinished tricks complete when the rail catches. The rider aligns to the rail tangent; slope gravity, low friction and validated distance scoring govern travel. Space pops off; A/D selects a side. A short recatch cooldown prevents an immediate snap back. Rails glow and emit cosmetic sparks while grinding. Grounded manuals still use C, consume speed, and have a finite endurance-scaled duration.

The Rail practice drop-in is (-9, 0, -7) facing along the straight rail. Hold W + J: the rider pushes, repeats flips and catches without Space or C. A real browser smoke test verified this sequence with GRINDING displayed and an active multi-action combo.

## Architecture, assets and persistence

All game code, tests and assets live in `F:\Pokemon Skate`. Arcade owns only discovery, iframe launch and optional static build packaging. The independent Vite project runs on port 4176. Its `dist` works under a subfolder and contains all required data/models.

`engine.ts` owns the fixed 120 Hz simulation and gameplay state. `heightAt(x,z)` feeds both contact queries and the rendered height-field mesh. Riders move freely along both horizontal axes through a radial bowl, a half-pipe, kickers, quarter ramp, platform, gap, rails and obstacles. This is a custom 3D skating controller, not a general-purpose rigid-body engine; inverted riding and overhangs are outside the current park geometry.

Rendering never rewrites physics. Pikachu and Squirtle use local textured GLB models; Machop and Gengar use procedural volumetric meshes. The same collision/contact rules apply to all bodies. See `public/MODEL-CREDITS.md` and `public/models/SOURCE-LICENSE.txt` for existing model provenance.

The independent catalog snapshot provides six stats for species 25, 7, 66 and 94, bounded into 0.9–1.1 gameplay attributes. Signature cooldowns and effects remain separate from ordinary stats. Records/settings are local to the serving origin. Version-4 input logs include `physicsVersion: 0.4.0`, initial conditions and tick-indexed logical action edges; `replay` reproduces that simulation. Old-version logs use different physics. Logs cap at 12,000 action edges.

## Verification

61 tests cover camera-projected steering signs, W + J movement from rest, repeated held-input flips/spins, forgiving late-trick landings, grounded hops, curb/obstacle assists, edge and rail-end pops, automatic/sideways rail catches, assist distance bounds, kinetic bounds, slope/friction, manual costs, combo linking/banking, charged ollies, no arbitrary double-jumps, frame-rate equivalence, deterministic replay, bounds/recovery and UI lifecycle. Lint, typecheck and production build also pass. Real gamepad hardware and a hardware performance matrix have not been verified. League, multiplayer and progression remain out of scope.
