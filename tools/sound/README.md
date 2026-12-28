# Sound tools

These scripts built the instrument samples, sound effects, and city sounds in `play/audio/fx/`. They are kept for reference: the paths inside them point to the machine they were written on, so change those paths before you run anything.

- `fetch.py` downloads the two public-domain (CC0) sample libraries listed in `play/CREDITS.md`.
- `build_inst.py`, `build_drums.py`, `build_fx.py`, and `build_amb.py` make the instruments, drums, effects, and city sounds.
- `js/part1.js` to `js/part4.js`, followed by `js/debug.js`, are the five parts of `play/js/sound.js`. Join them in that order to get the file the game uses.
- `render.mjs` records tunes from the game's sound engine, and `check.py`, `lufs.py`, and `peaks.py` measure how loud the recordings are.
