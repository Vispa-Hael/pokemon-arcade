import type {GameDetails} from '../../shared/game';
export default {
 "id": "pokemon-war",
 "aliasOf": "arena",
 "name": "Pokémon War",
 "version": "0.12.0",
 "route": "/games/pokemon-war",
 "platformVersion": 1,
 "capabilities": {
  "launch": "iframe",
  "pokemonData": "independent",
  "saves": "none"
 },
 "requirements": {
  "inputs": [
   "pointer",
   "touch"
  ],
  "graphics": "webgl2"
 },
 "description": "War armies now use Pokemon Arena's shared battle engine, 53-species roster and cinematic cameras.",
 "instructions": "Opens the War simulator in Pokemon Arena. Add groups, choose roles and strategies, then drag Pokemon on their own half to position them. Shift-click places five; right-click removes a unit. Choose Freeform, Skirmish or Theatre of War, formations, cover and control zones before starting. Battles are automatic. The 100 Psyduck versus 10 Seviper preset is included. Pause and spectator cameras remain available during battle. Scenarios last for this session.",
 "status": "Prototype",
 "category": "Strategy",
 "controls": [
  "Mouse",
  "Touch"
 ],
 "icon": "⚑",
 "scoreKeys": [],
 "thumbnail": "/previews/pokemon-war.jpg"
} satisfies GameDetails;

