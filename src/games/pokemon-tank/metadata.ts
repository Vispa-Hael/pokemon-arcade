import type {GameDetails} from '../../shared/game';
export default {
 "id": "pokemon-tank",
 "name": "Pokémon Tank",
 "version": "0.1.0",
 "route": "/games/pokemon-tank",
 "platformVersion": 1,
 "capabilities": {
  "launch": "iframe",
  "pokemonData": "independent",
  "saves": "game"
 },
 "requirements": {
  "inputs": [
   "keyboard"
  ],
  "graphics": "none"
 },
 "description": "Three Pokémon. One tank. Build your crew and survive five waves in the proving grounds.",
 "instructions": "Choose a commander, gunner and engineer, then deploy. WASD or arrow keys move; mouse aims and left click fires. Space uses your commander ability. Escape pauses. Survive five waves and collect repair crates. Desktop keyboard and mouse are required. Your best score is saved by this game.",
 "status": "Prototype",
 "category": "Action",
 "controls": [
  "Keyboard",
  "Mouse"
 ],
 "icon": "◈",
 "scoreKeys": [],
 "thumbnail": "/previews/pokemon-tank.jpg"
} satisfies GameDetails;

