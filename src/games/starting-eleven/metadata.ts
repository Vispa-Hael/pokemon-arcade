import type {GameDetails} from '../../shared/game';
export default {
 "id": "starting-eleven",
 "name": "Starting XI",
 "version": "0.2.0",
 "route": "/games/starting-eleven",
 "platformVersion": 1,
 "capabilities": {
  "launch": "iframe",
  "pokemonData": "independent",
  "saves": "game"
 },
 "requirements": {
  "inputs": [
   "pointer",
   "touch"
  ],
  "graphics": "none"
 },
 "description": "Draft eleven Pokémon, build your football squad, and take your team through a full season.",
 "instructions": "Choose your formation before scouting. Select an empty position to receive five tailored options, then keep one player. Offers stay fixed until you pick. Draft eleven starters, with no duplicates and up to three legendary or mythical players. Click two occupied positions to swap them before the season. Shared types, regions, animal families and body shapes improve chemistry. The Scouting Lab explains role weights; Play the season shows the league table and results. Progress saves automatically in this browser.",
 "status": "Prototype",
 "category": "Strategy",
 "controls": [
  "Mouse",
  "Touch"
 ],
 "icon": "⚽",
 "scoreKeys": [],
 "thumbnail": "/previews/starting-eleven.jpg"
} satisfies GameDetails;

