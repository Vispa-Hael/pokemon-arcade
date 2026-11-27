# Mewtwo versus Charizard — coded volcanic showcase

Created 2026-11-14 after the user clarified that the attached reference should inspire a scene made with the existing coded Pokémon battle mechanics. The final deliverable is live simulation footage, not an image-to-video generation.

- Video: `battle-merge-assets/mewtwo-vs-charizard-volcanic.mp4` — 32 seconds, 1920×1080, 24 fps, H.264 video with stereo AAC sound.
- Actual one-on-one Auto combat: Mewtwo versus Charizard, existing models, moves, cooldowns, stamina, hit handling and dodges. HP is multiplied by six for a longer exhibition. The scene does not establish normal-health balance.
- Mewtwo used Psybeam, Confusion, Shadow Ball and Psychic; five positive contacts and seven paid dodges. Charizard used Ember, Flamethrower and Fire Blast; five positive contacts and fourteen paid dodges. Health and stamina stayed finite. The clip ends with the battle ongoing.
- The reference informs the volcanic canyon, irregular basalt spires, lava, cracked ground, orange dusk sky, purple/orange attack lighting, haze and embers. These use procedural Three.js geometry/textures and the game's current model style. Decorative terrain grants no collision, damage or gameplay advantage.
- Alternate drone and duel cameras, lowered for the film; gameplay markers are hidden in the final render. Additional lights/trails follow actual active Fire/Psychic/Ghost shots. Synthesized audio uses actual move, dodge and positive-hit events, with a low ambient rumble. No scripted combat outcomes or fabricated collision/clash event.
- Stage source: `../games/battle-shared/cinematic-volcano.ts`; recorder: `../games/arena/desktop/volcanic-duel.cjs`. The stage is a capture-only module and is not added to the ordinary arena selector or packaged desktop build.

Rebuild the capture module from the repository root:

```powershell
npx esbuild games/battle-shared/cinematic-volcano.ts --bundle --format=iife --global-name=VolcanicFilm --minify --outfile=games/arena/assets/cinematic-volcano.bundle.js
node games/arena/desktop/volcanic-duel.cjs --preview
node games/arena/desktop/volcanic-duel.cjs
```

The recorder uses the existing Electron dependency and the locally installed `imageio-ffmpeg` Python package. It writes sampled PNGs, a silent intermediate, event-synthesized WAV, final MP4 and `battle-merge-assets/volcanic-duel-report.json`. It opens only a hidden sandboxed window.

Verification: root typecheck and a separate explicit typecheck of the stage source passed. Esbuild completed. Native preview and final recording exited zero. Early dark/occluded preview was revised before the final recording; final sampled drone and duel images were inspected. Full final MP4 decoding exited zero with all 768 frames, 32.00-second duration, 1920×1080 video and 48-kHz stereo audio. Targeted ESLint reported the existing games-directory ignore rule, so it supplies no lint coverage for this file. Core combat was not edited, and the full gameplay regression suite was not repeated for this capture-only addition. Overall merge remains unfinished; Gastly and Haunter remain in the refinement queue.
