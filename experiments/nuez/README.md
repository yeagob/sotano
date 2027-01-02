# Nuez (Hazel)

A breath-guided prototype built on The Roots' blocks, beings and atlas. It is not part of the game: nothing in `src/` imports it, and it must not be merged into `develop` or `main`.

- Play: `npx vite --config experiments/nuez/vite.config.ts` (`?lang=es` or `?lang=en`)
- Modes: `?story` (phase 1), `?planet` (incremental), `?zen` (endless glide). Without one, the story opens, or the planet once the story is finished. `?new` ignores the saved game
- Build: `npx vite build --config experiments/nuez/vite.config.ts`
- Types: `npx tsc -p experiments/nuez/tsconfig.json`
- Voices: edit `src/lines.json`, delete the clip in `public/voice/`, then run `python3 experiments/nuez/tools/voices.py` with `GEMINI_API_KEY` set
- `?capture` exposes `window.N`, a fixed-step driver for recordings
