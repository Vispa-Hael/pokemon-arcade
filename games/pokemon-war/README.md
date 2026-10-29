# Retained War reference source

The current Arcade uses Arena 0.12.0 for War armies. `#/games/pokemon-war` and the packaged `/legacy/pokemon-war/index.html` entry open that shared mode. This folder retains the original standalone implementation and source assets for reference and regression checks; it is no longer the production War runtime. Use root `npm run build:war` and its game-local Vitest configuration for reference verification. Make current merged battle changes in `games/arena` and `games/battle-shared`. The original documentation below describes the retained implementation.

# Pokémon War — Battle Lab

War offers 50 selectable Pokémon across six combat classes. Launch it through the Arcade or serve this directory over HTTP; 3D model loading requires HTTP rather than a file URL.

- Vanguard (9): close-range pressure and heavy hits.
- Defender (8): high health, mass and knockback resistance.
- Skirmisher (8): fast flanking and frequent automatic dodges.
- Ranger (8): ranged attacks and distance management.
- Artillery (8): lobbed splash attacks and vertical knockback.
- Support (9): light attacks and healing nearby wounded allies.

Filter by class or search by name. Select a team and Pokémon, then click its half of the battlefield to deploy. Shift-click places five; right-click removes a unit before combat. Start battle runs automatic movement, attacks and dodges. Escape pauses/resumes; leaving the window pauses. Quick battle draws from all 50 species. The initial armies use the original six. Armies allow 160 total units.

All 50 have local animated 3D models and portraits. The 3D camera looks down at 50° for a clearer spectator view of faces and combat animations while keeping the whole field visible. Models load on demand with two concurrent requests. Classic 2D is available for lower-powered devices or model failures; switching view preserves battle state. Retry models retries failed loads. Credits and source revisions are in assets/MODEL-CREDITS.md and assets/model-manifest.json.

Build from the Arcade root with `npm run build:war`. This generates roster.js from roster-source.json and the canonical Arcade catalog, then bundles the independent renderer. Shared impulse physics lives in ../../src/shared/combat-physics.ts. Runtime has no imports from another game.

Original six base stats remain intact. Other stats use capped class profiles derived from canonical stats; these are game-specific interpretations. Type matchups retain the original simplified primary-type table, not the full Pokémon type chart. Class balance and mobile GPU performance need further playtesting. Models total approximately 179 MiB; only encountered species load, but decoded model memory can be larger. Animated mixers are capped at 64 visible units.

Verification: root Vitest includes roster/model integrity, filtering, automatic dodging, knockback, healing, pause/resize and model-rig regression tests. Run `npm test`, `npm run lint`, `npm run typecheck`, and the War build before packaging.

Camera framing and deployment projection checks live within this game. Run them from the Arcade root with `npx vitest run --config games/pokemon-war/vitest.config.ts`.

During deployment, 3D Pokémon tilt upward 25° toward the player. Once engaged they return upright and face their targets. Combat presentation adds short anticipation/lunge poses, melee slash arcs, launch and impact rings, and elemental projectile trails. These effects do not alter damage, AI, or attack timing. Effects freeze while paused, recycle a maximum of 128 meshes, and respect the device's reduced-motion preference. The game-local tests also cover facing, attack poses, pause behavior, and effect limits.

## Expanded battlefield and camera controls

The field now occupies the main page width beside the roster, with army details below. On a 1720 × 1100 viewport the playable canvas measures approximately 1409 × 902 rather than 993 × 480. Full screen expands it further. Classic 2D keeps the same combat rules.

- Tactical view retains the angled deployment view. Zoom up to 3× and Alt-drag to pan.
- Top view looks straight down and supports the same zoom control.
- Cinema drone automatically selects crowded, active skirmishes and smoothly orbits them, holding its subject for five seconds between evaluations.
- Pokémon POV starts in the tactical overview: click a Pokémon to follow from head height. The followed model is hidden so it does not block its own view. If it falls, a surviving Pokémon becomes the next viewpoint. Switch to Top view at any time.

All cameras preserve battle state, pause and damage rules. Reduced motion disables drone orbiting and additional body choreography. The renderer now uses larger normalized models, sharper texture sampling, filmic tone mapping and warm/cool directional lighting. Existing meshes and texture artwork are retained; these changes improve presentation rather than replace the 50 model designs.

Attacks play as complete one-shot clips with crossfades and class-specific anticipation, lunges, twists and recovery instead of being cut off with the short firing pulse. Elemental ribbon trails are batched into one draw call; particle meshes remain capped at 128. Authored idle and walk animations resume after the strike.

## Combat direction — 2026-10-26

The user chose **smaller, highly detailed fights with combos, counters, and destructible terrain** over large-army-first combat. The current army engine remains playable, but it is not yet that combat model. Current hits follow cooldown projectiles and simplified circular body physics, while choreography is presentation only.

Recommended next implementation is a focused 2v2 encounter before extending the system across all 50 species:

1. A fixed-step action state machine with anticipation, active contact, recovery and interruption windows; a combat event stream drives the animation and cameras.
2. A small authored move set with a branching combo, a readable counter and a dodge whose invulnerability matches its animation. Targeting, reach, hurtboxes and impacts determine real hits.
3. Grounded movement, species-appropriate body sizes, hit stop, stagger and knockback with stable collision handling. Preserve existing shared physics until a game-local replacement is proven; do not change other games.
4. One breakable obstacle with collision, health, a broken state and temporary debris. Debris is cosmetic; broken terrain changes routes and line of sight.
5. Validate anticipation/contact synchronization, counter timing, damage-once rules, obstacle interaction, pause/resume and frame-rate independence. Then expand moves and species based on playtesting.

This is the recorded design direction and proposed next scope, not a claim that combos, counters, destructible terrain or a replacement battle engine have been implemented. Pokémon POV is a spectator camera; direct creature control has not been requested or added. Arcade integration and save interfaces remain unchanged.

## Pokédex scale and size-driven combat

All 50 roster entries include `heightM` and full `types` from the Arcade's canonical catalog. One metre is 40 world units, with no per-species size cap or fit-to-cube reduction. Models are uniformly scaled by their idle-pose vertical bounds, preserving proportions. Pikachu's listed 0.4 m maps to 16 units; Gyarados's 6.5 m maps to 260. Animated poses can change their visible bounds. Health bars, weak-point markers, POV height, and drone framing follow species scale.

The physical field is independent of the browser viewport. Before combat, deployment automatically packs species-sized footprints with gaps and a 160-unit (4 m) edge margin, expanding the field when needed. Its minimum is 40 × 25 m. The layout locks when combat starts. Resizing a window or changing cameras does not resize models, move fighters, or alter projectile positions. The overview may pull back optically to show the larger field; model world scale stays fixed.

Larger Pokémon have wider cylindrical hurt volumes and greater reach. Smaller species move and dodge more quickly. Their attacks aim at a giant's elevated spherical head region, marked in gold. A small-to-large body hit is reduced by up to 6×; an actual head-region hit deals a 2.5× critical instead. Projectile tests sweep through world space and height rather than awarding criticals randomly. These are simplified game hurt volumes, not exact per-bone anatomy. Combo/counter systems and destructible terrain remain future work.

### Gyarados showcase

Click **Gyarados vs Pikachu** to deploy the pair, switch to the drone camera and start immediately.

- **Waterfall:** 0.55 s telegraph, 0.85 s physical charge, 0.8 s recovery. The swept charge damages each contacted enemy once. It deposits up to 96 water patches that last five simulated seconds. Standing in a patch reduces movement speed to 45% only for a net Water-weak typing, including dual-type resistance cancellation. Pikachu's Electric typing is not slowed. Small Pokémon can dodge the telegraphed charge.
- **Hyper Beam:** 1.2 s windup, a fast, wide projectile with a visible beam, then a recovery period. Damage uses the real swept projectile; the beam graphic alone does not award a hit. Gyarados alternates these signature moves.

Base stats and the existing simplified primary-type damage table remain game interpretations. This size/critical system and the two Gyarados actions are an initial combat-engine extension, not the full proposed duel engine.

## Five distinct battle modes

Choose a mode before deployment. All combat is autonomous. Strategy, roles, moves, formation and terrain settings lock when combat begins; camera controls and pause remain available. **Play mode demo** deploys a suitable match and starts it.

| Mode | Purpose | Win condition |
| --- | --- | --- |
| Freeform War | Preserves the unrestricted army sandbox and nearest-enemy combat, with up to 160 total Pokémon. | Eliminate the other army. |
| Skirmish | Small individual engagements: opponents remain committed for roughly three seconds; target-pressure penalties distribute attackers, skirmishers flank, and ranged/support units preserve distance and look for clear shots. | Eliminate the other team. |
| Theatre of War | Role-based formations, physical cover, routes around walls, firing lanes and three control zones. | Reach 100 control points or eliminate the other team. |
| Trainer Battles | Species-specific kits, up to three player-enabled moves, game adaptations of abilities, and autonomous strategy/role execution. | Eliminate the other team. |
| Boss Battle | A Blue raid team versus one Gyarados, Mewtwo or Onix, with 15× base HP and an enraged second phase at half health. Boss size remains its Pokédex size. | Defeat the boss, or lose the raid team. |

### Deployment and tactics

Assigned roles change tactical behavior, not a species' base stats or natural abilities. Roles include Vanguard, Defender, Skirmisher, Ranger, Artillery and Support. Strategies include Balanced, Aggressive, Hold position, Protect allies and Finish wounded targets. Set these before deploying, or Ctrl-click a deployed Pokémon to apply the current choices. In Trainer/Boss mode this also applies that species' configured enabled moves.

Theatre/Trainer/Boss formations include Battle line, Wedge and Protected backline. Theatre terrain includes Open field, Staggered cover, Central choke and Split lanes. Cover blocks bodies and low projectiles; lobbed/high attacks may pass overhead. Routing uses a visibility graph around expanded cover corners. The objectives capture over time, are contested by opposing presence, and score only while held uncontested. Terrain is currently solid and **not destructible**.

Freeform intentionally keeps its original army behavior. The other modes use persistent target assignments, limited target pressure, flanking offsets, ally spacing, role-based distance, protection of wounded allies, and ranged firing-lane checks. A giant may draw more attackers than a small opponent. Tactical target limits are preferences, not invulnerability rules or forced one-on-one arenas.

### Trainer kits and abilities

`trainer-data.json` contains four curated selectable moves and an ability reference for every one of the 50 roster species, plus 88 game move definitions. Move membership was checked against [PokéAPI species learnsets](https://pokeapi.co/) retrieved on 2026-10-26. These are the union of available version learnsets, not a single generation or a level-restricted ruleset. Runtime and builds use the local snapshot and require no PokéAPI connection.

Move effects include projectiles, swept contact dashes, area attacks, draining hits, healing, guards, speed boosts, slowing and poisoning. Cooldowns and situation determine which enabled move is used. Players select one to three moves before combat; they do not issue attacks during the fight. The roster panel shows the selected species' ability and move choices. Pikachu offers Thunderbolt, Quick Attack, Agility and Iron Tail; Gyarados offers Waterfall, Hyper Beam, Protect and Dragon Tail. Gyarados's signature state machine respects its enabled signature moves in Trainer/Boss mode.

Ability behavior is adapted for this simulator rather than a complete main-series implementation. Examples: Intimidate reduces nearby enemies' attack output on opening; elemental absorption/immunities prevent relevant damage; Static and Poison Point react to close hits; Shell Armor mitigates criticals; Pressure increases attack cooldown; Natural Cure shortens statuses. Some effects are situational to the chosen moves. Species moves and traits are distinct, but this is not a claim of fifty individually authored skeletal animation sets or full competitive Pokémon parity.

### Boss phases and demonstrations

Bosses use their species kits. Gyarados retains Waterfall/Hyper Beam telegraphs, contact/trail effects and recovery. At half HP a boss enrages: damage increases, and Gyarados's charge becomes faster. Boss endurance does not rescale the model. The standalone size showcase gives Gyarados extra endurance so viewers can see both signature moves; ordinary Freeform deployments keep base HP.

Demo links support `?showcase=skirmish`, `?showcase=theatre`, `?showcase=trainer` and `?showcase=boss`, alongside `?showcase=size`. They use the same hub-served game and camera controls. Existing save interfaces and Arcade launch paths are unchanged.

Game-local tests cover target distribution, opponent commitment, flanks, firing lanes, cover routing/collision, control capture, formations, all species kits, enabled moves and abilities, autonomous mode completion, boss phases, setup locking, Freeform capacity and return-to-Freeform cleanup. Run them with `npx vitest run --config games/pokemon-war/vitest.config.ts` from the Arcade root.

Unofficial fan project, not affiliated with Nintendo, Game Freak, or The Pokémon Company. Model availability is not a grant of commercial rights.
