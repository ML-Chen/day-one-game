# Credits: anime people (`lib/anime.js`)

Everything `lib/anime.js` loads is in `models/vrm/kit/`: one geometry file (`kit.bin`, indexed by `kit.json`) and PNG textures.
We made those files by cutting up, resizing and recoloring the seven VRoid sample avatars below.

**Result: all seven are CC0 1.0. Modifying, redistributing and commercial use are allowed, and no credit is required. Nothing here is marked for replacement.**

All seven were made by pixiv Inc. (VRoid Project). We downloaded them from https://github.com/madjin/vrm-samples, commit `e16eb187100149a315ad92c3c9968f1d5baa6c7d`.
That repository has no license file. Its README repeats pixiv's terms.

| Source file | Used for | License in the file's own metadata | pixiv's own license page |
|---|---|---|---|
| `vroid/beta/HairSample_Male.vrm` | masculine face and body, hoodie, trousers, shoes, tousled hair | `CC0`, commercial use `Allow`, allowed user `Everyone` | [CC0, listed by name](https://vroid.pixiv.help/hc/en-us/articles/4402614652569) |
| `vroid/beta/HairSample_Female.vrm` | dress | same | [CC0, listed by name](https://vroid.pixiv.help/hc/en-us/articles/4402614652569) |
| `vroid/beta/Sendagaya_Shino.vrm` | feminine face and body, skirt, long hair, scalp hair | same | [CC0, "Sendagaya Shino"](https://vroid.pixiv.help/hc/en-us/articles/360013482714) |
| `vroid/beta/Sakurada_Fumiriya.vrm` | shirt and collar, short hair | same | [CC0, "Sakurada Fumiriya"](https://vroid.pixiv.help/hc/en-us/articles/360014788554) |
| `vroid/beta/Sendagaya_Shibu.vrm` | bob hair | same | [CC0, "β Ver AvatarSample_1"](https://vroid.pixiv.help/hc/en-us/articles/360012381793) (*) |
| `vroid/beta/Vivi.vrm` | child's bob hair | same | [CC0, "β Ver AvatarSample_2"](https://vroid.pixiv.help/hc/en-us/articles/360014900273) (*) |
| `vroid/beta/Vita.vrm` | fluffy hair and its texture | same | [CC0, "β Ver AvatarSample_3"](https://vroid.pixiv.help/hc/en-us/articles/360014900113) (*) |

(*) pixiv's page now uses a generic name. We matched it to the file by the character description on the page (hair, eyes, hairpin, relatives), so the match is our reading. The CC0 statement inside the file itself does not depend on it.

Notes
- The author, contact and reference fields inside all seven files are empty. The author comes from pixiv's pages, which say: "To the extent possible under law, pixiv Inc. has waived all copyright and related or neighboring rights to this model."
- The metadata format in these files (VRM 0.x) has no separate modification or redistribution fields. Both permissions come from CC0 (https://creativecommons.org/publicdomain/zero/1.0/).
- pixiv also asks people to use the models appropriately and not to harm or disturb others. That is a request, not a license condition.
- CC0 covers copyright only. Avoid using the character names or the "VRoid" name as if pixiv endorsed the game.

## Made for this project, not taken from anywhere
Drawn or modeled in code: irises and eye highlights, curls, bun, ponytail, swept-back hair, hijab, hats, glasses, mustache, beard mask, apron, backpack, headphones, stethoscope, lanyards, bags, wheelchair, and the clip-on biscuit gadget (from `lib/cast.js`).

## Code
- `three` (MIT, https://github.com/mrdoob/three.js) is the only library `lib/anime.js` uses.
- `@pixiv/three-vrm` (MIT) is listed in `package.json` and the import map, but nothing loads it at runtime.
