# Day One

**[Play the current version](https://ml-chen.github.io/day-one-game/)** in a browser on a computer, tablet, or phone. You don't need to install anything or make an account.

Day One is a free 3D life game for kids. The full story will start in a high school in Lower Manhattan in 2032 and go on to college, real jobs, a trip to Shanghai, and raising a family.

The game is still being built. In the current version, you can:

- Explore the streets of Lower Manhattan, based on real city maps, and ride a carousel by the river.
- Work a shift at Sal's bagel shop, or try being a cook, consultant, hairstylist, or swim coach.
- Build your own small games on a laptop.
- Swim, jump off the board, and go down the slide at the pool.
- Buy clothes at a thrift store. Adopt a pet, play fetch with it, and give it a bath.
- Photograph ten kinds of pigeons, find 18 surprises, and unlock a rooftop, a kitchen, and a pier shed.
- Play with up to three friends, each on their own device. You can share a shift at Sal's or race to the bridge.

## What's here

| Folder | Contents |
|---|---|
| `play/` | The game you can play now. It runs in the browser without a build step. |
| `storyboard/` | The concept note, a web page with pictures, voice lines, and small demos. Open it through a local web server. |
| `homework/` | Three working games about animal size, orbits, and natural selection. Open any `.html` file in a browser. |
| `game/` | The 3D scenes, written with [three.js](https://threejs.org). `lib/` has the city, people, sky, plants, and props. `scenes/` has one file per picture. |
| `tools/` | Scripts that download materials, build the city, and paint the skies. |
| `docs/` | Research notes with sources, and a comparison of voice services. |

## Render a scene

You need Node.js 22 or later, Python 3.11 or later, and about 2 GB of free disk space.

```bash
pip install numpy numba pillow
```

```bash
python3 tools/setup.py
```

```bash
cd game && npm install && npm install playwright && npx playwright install chromium
```

```bash
node shot.mjs ny_open ../opening.png 1280 720
```

The last command draws the opening scene and saves it as `opening.png`. It takes about 30 seconds on a computer without a graphics card.

## Credits

- **Shanghai street and building outlines:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License. See `game/models/CREDITS-shanghai.md`.
- **Manhattan buildings, streets, and trees:** NYC Open Data, and map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License.
- **Textures, photo skies, and furniture:** [Poly Haven](https://polyhaven.com), public domain (CC0).
- **People:** built from parts of seven sample avatars by pixiv for VRoid, public domain (CC0). See `game/models/CREDITS-people.md`.
- **3D engine:** three.js, MIT License.
- **Music, sound effects, and city sounds:** see `play/CREDITS.md`.
- **Voices:** made with the open VoxCPM2 model. They are computer-made, and a Mandarin speaker has not checked them yet.

## Website

GitHub Actions puts the game on GitHub Pages after every push to `main` that changes it. Before pushing, run `tools/release.sh "Describe the change"`. The script starts the game in a hidden browser, and it only pushes if the game works.

## License

The code and original art are available under the [MIT License](LICENSE). The city data in `game/data/` and `game/lib/sh_city.json` is based on OpenStreetMap and stays under the Open Database License. Models and textures from other people keep their own licenses.
