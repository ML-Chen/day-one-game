# Day One

**[Play the current version](https://ml-chen.github.io/day-one-game/)**

Day One is a free 3D life game for kids. You start high school in Lower Manhattan in 2032, and from there you can go to college, work at real jobs, visit Shanghai, and raise a family.

This repository holds the concept: a storyboard page, the 3D scenes behind its pictures, and three small homework games you can play. There is no full game yet.

## What's here

| Folder | Contents |
|---|---|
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
- **Voices:** made with the open VoxCPM2 model. They are computer-made, and a Mandarin speaker has not checked them yet.

## Website

GitHub Actions is set up to put the game on GitHub Pages. It is skipped while this repository is private. After the repository is public, choose **Settings > Pages > Source: GitHub Actions**, then run the **Website** workflow once.

## License

The code and original art are available under the [MIT License](LICENSE). The city data in `game/data/` and `game/lib/sh_city.json` is based on OpenStreetMap and stays under the Open Database License. Models and textures from other people keep their own licenses.
