# Credits: Shanghai scenes (`scenes/sh_bund.js`, `scenes/sh_lane.js`, `lib/shanghai.js`)

## Must be credited: map data
Building outlines, many building heights and the Huangpu river shape in `lib/sh_city.json` come from OpenStreetMap.
- Credit line to show in the game: **© OpenStreetMap contributors**, linked to https://www.openstreetmap.org/copyright
- License: Open Database License (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/
- `lib/sh_city.json` is a processed extract of that database, so the file itself stays under ODbL. The repository's MIT license does not cover it.
- `sh_prep.py` makes the file. Heights that OpenStreetMap lacks were filled in by hand or estimated in that script.

## Poly Haven: CC0 1.0, no credit required
License page: https://polyhaven.com/license

Models (1k glTF, in `models/sh/`), used in the lane:

| Asset | Author | Folder |
|---|---|---|
| [Chinese Stool](https://polyhaven.com/a/chinese_stool) | Kirill Sannikov | `models/sh/chinese_stool/` |
| [Chinese Tea Table](https://polyhaven.com/a/chinese_tea_table) | Kirill Sannikov | `models/sh/chinese_tea_table/` |
| [Exterior Aircon Unit](https://polyhaven.com/a/exterior_aircon_unit) | Monsta3D | `models/sh/exterior_aircon_unit/` |
| [Folding Wooden Stool](https://polyhaven.com/a/folding_wooden_stool) | Ulan Cabanilla | `models/sh/folding_wooden_stool/` |
| [Painted Wooden Stool](https://polyhaven.com/a/painted_wooden_stool) | Kirill Sannikov | `models/sh/painted_wooden_stool/` |
| [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) | Amal Kumar | `models/sh/periwinkle_plant/` |
| [Planter Box 01](https://polyhaven.com/a/planter_box_01) | James Ray Cock | `models/sh/planter_box_01/` |
| [Planter Pot Clay](https://polyhaven.com/a/planter_pot_clay) | Amal Kumar | `models/sh/planter_pot_clay/` |
| [Plastic Broom](https://polyhaven.com/a/plastic_broom) | L | `models/sh/plastic_broom/` |
| [Plastic Crate 01](https://polyhaven.com/a/plastic_crate_01) | PierreB3D | `models/sh/plastic_crate_01/` |
| [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) | Rico Cilliers | `models/sh/potted_plant_01/` |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | `models/sh/potted_plant_02/` |
| [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | `models/sh/potted_plant_04/` |
| [Power Box 01](https://polyhaven.com/a/power_box_01) | Rico Cilliers, Yann Kervran | `models/sh/power_box_01/` |
| [Propane Tank](https://polyhaven.com/a/propane_tank) | Slinc | `models/sh/propane_tank/` |
| [Wicker Basket 01](https://polyhaven.com/a/wicker_basket_01) | Kuutti Siitonen | `models/sh/wicker_basket_01/` |
| [Wooden Bucket 01](https://polyhaven.com/a/wooden_bucket_01) | James Ray Cock | `models/sh/wooden_bucket_01/` |

Downloaded but not used by either scene, also CC0: `models/sh/plastic_monobloc_chair_01/`, `models/sh/weed_plant_02/`.

Textures (in `tex/`):

| Asset | Author | Files |
|---|---|---|
| [Brick Wall 006](https://polyhaven.com/a/brick_wall_006) | Jan Burghardt | `tex/brick_wall_006_*.jpg` |
| [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni | `tex/granite_tile_*.jpg` |
| [Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles) | Rob Tuytel | `tex/grey_roof_tiles_*.jpg` |
| [Large Grey Tiles](https://polyhaven.com/a/large_grey_tiles) | Rob Tuytel | `tex/large_grey_tiles_*.jpg` |
| [Plastered Wall](https://polyhaven.com/a/plastered_wall) | Amal Kumar | `tex/plastered_wall_*.jpg` |
| [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey) | Rob Tuytel | `tex/wood_planks_grey_*.jpg` |
| [Worn Plaster Wall](https://polyhaven.com/a/worn_plaster_wall) | Dimitrios Savva | `tex/worn_plaster_wall_*.jpg` |

Backup skies, loaded only if the painted ones are missing (in `hdr/`):

| Asset | Author | File |
|---|---|---|
| [Qwantani Dusk 2 (Pure Sky)](https://polyhaven.com/a/qwantani_dusk_2_puresky) | Greg Zaal, Jarod Guest | `hdr/qwantani_dusk_2_puresky.hdr` |
| [Qwantani Sunrise (Pure Sky)](https://polyhaven.com/a/qwantani_sunrise_puresky) | Greg Zaal, Jarod Guest | `hdr/qwantani_sunrise_puresky.hdr` |

## Font: needs a decision before release
Chinese signs are drawn at runtime with WenQuanYi Zen Hei, falling back to Noto Sans CJK SC, then to any sans-serif font.
No font file is in the project. The pictures use the copy installed on the render machine.
- WenQuanYi Zen Hei: GPL-2 with a font embedding exception (from the Debian package's copyright file).
- On a player's device, signs will use whatever Chinese font is there, so they may look different.
- Suggestion: ship Noto Sans SC (SIL Open Font License 1.1) and change `CN` in `lib/shanghai.js` to it.

## Made for this project
- Modeled in code: Shanghai Tower, Shanghai World Financial Center, Jin Mao Tower, Oriental Pearl Tower, the convention center globes, the promenade, railing and lamps, boats, dragon kite, lotus lanterns, the lane houses, gates and balconies, laundry, wires, street signs, xiangqi table top, jianbing cart, bao steamers and food, bicycles, lanterns, trees, vines and blossom.
- Drawn in code: all signs, the menu, fabrics, the koi screen, leaves and petals. The payment code on the cart is a random pattern, not a real QR code.
- Painted skies (`hdr/rom_*.hdr`, `hdr/w_shbund.hdr`, `hdr/w_shlane.hdr`): made by the project's own `skybake.py`.
- Delivery robot and cats: `lib/props.js`.
- People: see [CREDITS-people.md](CREDITS-people.md).

The landmark towers are real buildings, modeled from general knowledge without copying anyone's 3D files. Nobody has checked whether their owners restrict commercial use of their names or appearance.

## Code
- three.js, MIT, https://github.com/mrdoob/three.js
