# Pokémon Chess League

A local fan-made 3D chess game with animated Pokémon, themed gym arenas, cinematic captures, computer opponents and puzzle training.

## Play

Double-click Pokemon Chess.lnk or Play Pokemon Chess.vbs. Close an older game window and reopen the launcher after updating.

The launcher opens a private local service at http://127.0.0.1:41782/ and shows the game in its own Edge/Chrome window. The installed Node.js runtime runs the service. Gameplay needs no account or internet connection. The service binds only to this computer and shuts down after 15 minutes without requests. The launcher reports a conflict if another application occupies that port.

The launcher opens the local app directly. To carry over progress from the previous file-based app, double-click Import previous progress.vbs once. Existing progress on the newer local origin is preserved and completed puzzle IDs are merged. Use the launcher for gym assets, authored animation, Stockfish and coaching; opening index.html directly retains basic chess.

## League and arenas

Preview any gym, practise its leader, or challenge for a badge. Challenges are standard chess against the computer, with you playing White. Win by checkmate to earn the badge. Practice games do not award badges. Eight badges unlock the Champion; the first badge also unlocks an optional gilded piece-base finish.

- Rock / Brock: stone squares and rock formations.
- Water / Misty: moving water, translucent blue squares, pool walls, fountains and coral.
- Electric / Lt. Surge: energy pylons and electrical details.
- Grass / Erika: trees, drifting leaves and a green board.
- Psychic / Sabrina: floating orbs and rotating rings.
- Ghost / Agatha: dark surfaces, hovering lights and spectral rings.
- Fire / Blaine: moving lava and warm lighting.
- Dragon / Lance: rocky spires and blue stone.
- Champion: gold details and ceremonial rings.

This is a Kanto-inspired fan league, not an exact official gym order or canonical roster. Opponents use Pokémon of their arena's type. Misty's complete team is Starmie (king), Lapras (queen), Blastoise (rooks), Golduck (bishops), Seadra (knights), and Squirtle (pawns).

Choose a player team or arena freely. In puzzles, Theme both sides applies the arena's team to both colors. Light/dark bases and K/Q/R/B/N/P markers preserve chess readability; hovering shows species, role and side. Pokémon types do not change chess rules.

## Movement, battles and audio

44 Pokémon have matching textured models and authored idle, movement and attack clips, blended as their actions change. Procedural rigs remain as fallback. Sizing is calibrated from an idle pose, with smaller pawns and separate allowances for wings and tails. Bases stay on the board.

Theatrical captures stage a roughly four-second face-off, close approach, planted windup, strike, held impact, defender recoil/fall, stone-like particles and occupation of the square. Species effects include water, fire, electricity, leaves and psychic energy. Ghosts vanish during approach; Snorlax has a heavier lunge. Figures fall and vanish rather than physically fracturing into their original mesh parts. Skip duel and shorter Action packed/Subtle settings remain available. The computer waits for the scene to finish. Reduced-motion preferences bypass cinematic movement and particles.

Battle sound and synthesized quiet ambience are optional, with a volume slider. Audio starts after user interaction. No film soundtrack or commercial Pokémon audio is included.

## Computer, coach, saves and replay

The local app uses Stockfish 19 Lite in a background worker with three relative strengths and either side. The built-in chess computer is the fallback if Stockfish cannot load. Computers choose promotion pieces automatically; human promotion, castling, en passant, checkmate, stalemate, repetition and fifty-move draws are supported.

Coach hint analyses the current position and suggests a move with an arrow and factual observations such as check or capture. Review game examines up to the last 80 individual moves and offers retries at large estimated evaluation drops. These are short-search estimates, not certified accuracy scores or comprehensive natural-language explanations.

Games save locally during play. Use Resume saved after reopening, or Save game for a resumable position. Replay lets you inspect positions without changing the live game; Return to game restores it. PGN export includes starting-position information for puzzles/partial games. An overhead view helps inspect crowded boards.

## Puzzles

There are 6,506 offline puzzles:

- 5,506 composed mate-in-one positions. The generated 5,500 have exactly one mating move; difficulty labels estimate complexity, not Elo.
- 1,000 rated multi-move Lichess puzzles: forks, pins, skewers, sacrifices, defense, endgames, discovered attacks, and mates in two/three.

Rated puzzles follow their recorded continuation, with automatic opponent replies. Another winning move may be rejected if outside that line. Hints identify the motif; promotion selection is supported. Wrong attempts leave the board intact and Undo returns to your previous decision.

Filter by theme, difficulty, completion or side. Sort by number, difficulty or unsolved first, and search by title/number. The picker shows 100 results per page; navigation and shuffle respect filters. Solved history and location are stored locally. Original generated IDs are preserved.

## Development

Run npm start for the local service, npm run build to rebuild the renderer/computer worker, and npm test for checks. Tests cover rules, every puzzle line, mode transitions, sizing, skeletal rigs, authored clips, arena lifecycles, badge progression, replay/save isolation, asset delivery, migration authorization, effect cleanup and real Stockfish UCI startup. They do not constitute a visual GPU/browser acceptance pass.

Assets are already local; import/download scripts are not needed to play. Keep assets, node_modules, bundled renderer and puzzle data with the app. Update the shortcut if relocating the folder.

## Credits

Unofficial fan-made game. Pokémon characters belong to their respective owners.

- Models and authored animation: https://github.com/06wj/pokemon
- Initial supplemental models: https://github.com/pokemon-party/3d-pokemon
- Reference images: https://github.com/PokeAPI/sprites
- Rated puzzles: https://database.lichess.org/#puzzles (CC0; imported entries retain their source-game URLs)
- Three.js: https://github.com/mrdoob/three.js (MIT)
- Stockfish.js / Stockfish: https://github.com/nmrugg/stockfish.js and https://github.com/official-stockfish/Stockfish (GPLv3; license included at node_modules/stockfish/Copying.txt)
- Optional Google Fonts fall back to system fonts offline.
