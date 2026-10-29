# Pokémon Tank — playable prototype

Double-click `../Play Pokemon Tank.cmd`, or run `node serve.cjs` here and open http://127.0.0.1:4178. Desktop keyboard and mouse required. The game also works by opening `dist/index.html` directly. No installation or runtime network requests.

Choose three unique Pokémon. Select a role then a portrait; selecting an existing crew member swaps roles. Commander speed controls movement and its first type determines the special. Gunner Attack/Special Attack determines shell damage; Speed controls firing rate. Engineer HP/Defense determines hull and resistance. All tuning is game-owned; source base stats are unchanged.

WASD/arrows move, mouse aims, hold left click to fire, Space activates a ten-second-cooldown special, Escape pauses. Destroy all rivals in five waves. Repair crates heal 45 hull; each new wave restores 12%. Grass/Normal abilities repair; Rock grants five seconds of immunity; other commanders fire a radial barrage with nearby damage. Return to crew abandons the current run. Best score is saved locally as `pokemon-tank.best.v1`; storage failure does not block play.

Source is standalone; `dist` is the browser output and can be served at a subpath by Pokémon Arcade's iframe adapter. No Arcade gameplay imports. Arcade registration is not yet installed. Canvas 2D, no WebGL requirement. Mobile combat and gamepad controls are not implemented.

Data and PNGs are copied from Pokémon Arcade's offline PokéAPI-derived catalog and portraits. Pokémon/artwork belong to their respective owners. Unofficial fan prototype. See `dist/art/ASSET-SOURCES.md` and license.
