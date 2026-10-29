// Optional browser snapshot only. Editable source is canonical in games/arena.
import {fileURLToPath} from 'node:url';
import {packageArena} from './legacy-packaging.mjs';
await packageArena(fileURLToPath(new URL('../games/arena/',import.meta.url)),fileURLToPath(new URL('../vendor/legacy/arena/',import.meta.url)));
