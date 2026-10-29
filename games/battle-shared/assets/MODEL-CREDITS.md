# Shared Pokémon battle model credits

52 models retain textured rigs and authored clips from [06wj/pokemon](https://github.com/06wj/pokemon), revision `00d96f7f18894055e7f1db44fa0df6462e5e4c8a`. The original War/Arena model files are retained. These are Pokémon fan assets; the repository code license does not grant ownership of Pokémon characters or art.

## Seviper

[Seviper by nguyenlouis32](https://sketchfab.com/3d-models/seviper-802b0d18ce4247ab92ae8254cb2d0539), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), obtained from [Pokemon-3D-api/assets](https://github.com/Pokemon-3D-api/assets) revision `429de1288cea0d43f5b4f56305d2276e94239d65`. Attribution and original author/source/license also appear in the downloaded GLB asset metadata.

Changes: Draco compression decoded at import; original textured mesh and skeleton retained; locally authored idle, slither/walk, run, attack, happy and sleep skeletal clips added because the source had no animation clips. These clips are game adaptations, not original game animations. Import script: `scripts/import-battle-assets.mjs`.

`model-manifest.json` records original/adapted SHA-256 hashes, source URLs, animation provenance and files. Runtime loads generated local JavaScript payloads individually to support offline HTTP, Electron and direct-file operation. Ordinary builds make no network asset requests.

Three.js, GLTFLoader and glTF Transform tooling retain their respective MIT licenses. Pokémon character rights remain with their owners.
