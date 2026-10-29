# Pokémon Skate integration

The game is an independent project inside Arcade at `games/pokemon-skate`. Its source, tests, character snapshot, model assets, npm dependencies and build are owned there. See [standalone README](../games/pokemon-skate/README.md) and [3D implementation guide](../games/pokemon-skate/docs/POKEMON_SKATE.md).

The hub-facing Skate adapter is `src/games/pokemon-skate/index.ts`, a metadata/iframe launcher using the same adapter as Chess and Arena. It imports no Skate simulation or rendering code. In development/preview, the read-only Vite adapter exposes only `games/pokemon-skate/dist` browser assets at `/legacy/pokemon-skate/`. Preview serves the packaged release; private source is not exposed through the legacy route.

Build the game after editing it:

```powershell
cd 'F:\Pokemon Arcade\games\pokemon-skate'
npm run build
```

Then launch Pokémon Skate from the arcade library. The game also runs independently with `npm run dev` in its own folder at `http://127.0.0.1:4176/`.

`npm run build` in Arcade builds Skate from this source and packages it into `dist/legacy/pokemon-skate`. No snapshot refresh or sibling project is required. Scores/settings remain game-owned; Arcade tracks the launch session. See [folder migration](GAME-FOLDERS.md).

