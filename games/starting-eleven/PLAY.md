# Starting XI

Double-click **Play Starting XI.cmd** to open the game in Pokémon Arcade. The launcher starts or reuses the Arcade server and waits until it is ready. Node.js and Arcade dependencies must be available (they are installed on this computer). Use **Stop Pokemon Arcade.cmd** in the Arcade root to stop a launcher-owned server.

1. Choose a formation before your first pick.
2. Click an empty pitch position to scout five tailored Pokémon. Select a card to preview its fit and passing, then click an empty spot to keep it. Offers remain fixed when changing position or refreshing.
3. Keep one card per offer. Draft eleven starters, with no duplicates and up to three legendary/mythical Pokémon. There is no bench in the current version.
4. Click two occupied positions to swap players before the season.
5. Select **Play the season** for your scores, 38-match record, league table, and match results.

Chemistry with neighboring players improves passing, supporting chance creation and ball retention. Pitch lines show shared type, region, animal family and body traits. The Scouting Lab explains each position and allows three-star priorities to be changed before the first scouting offer. Progress and personal bests save automatically in this browser. Open http://127.0.0.1:4173/#/games/starting-eleven each time.

The old standalone address on port 8765 is no longer used: that port belongs to another local service. Browser saves at that old address are left untouched; Arcade uses its own browser origin. Invalid draft records are backed up under the corresponding `-recovery` storage key before a fresh draft is created. The local Arcade launcher needs no sign-in. The previous hosted site is a historical version and is not updated by local Arcade fixes.


