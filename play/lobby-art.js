// Pictures for the lobby, drawn for this game (MIT, like the rest). No emoji, no fonts.
import { COLORS, HATS, HAIRS, SKINS, HAIR_COLORS } from './net-wire.js';

const svg = (box, inner, extra = '') => `<svg viewBox="0 0 ${box}" aria-hidden="true" focusable="false" ${extra}>${inner}</svg>`;
const eye = (x, y, r = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a1d4a"/>`;

// The 16 pictures of the picture code. The order is part of the code: never change it.
export const PICTURES = [
  ['bagel', '<circle cx="32" cy="33" r="25" fill="#a9622a"/><circle cx="32" cy="31" r="24" fill="#d99045"/><circle cx="32" cy="32" r="9" fill="#a9622a"/><circle cx="32" cy="33" r="7.5" fill="#fff8ec"/><g stroke="#fff3d6" stroke-width="3" stroke-linecap="round"><path d="M17 20l3 2M31 11l1 3M46 18l-2 3M50 33l-4 0M43 46l-2-3M28 51l1-4M14 36l4 0"/></g>'],
  ['pigeon', '<path d="M8 44c4-2 7-6 9-11 3-9 9-14 17-14 1-6 5-10 11-10 7 0 11 5 11 11l5 4-6 2c-1 14-10 24-24 24-9 0-16-3-23-6z" fill="#8b93a7"/><path d="M34 20c0 7 4 11 11 12 5 0 9-2 11-6 0 3 0 6-1 9-7 5-20 4-23-4z" fill="#3f9b84"/><path d="M15 42c8 1 16-2 21-10 5 9-1 17-11 18z" fill="#667089"/><path d="M56 19l6 4-7 2z" fill="#f2a33c"/>' + eye(48, 17, 2.6) + '<path d="M32 50v8M40 49v9" stroke="#e0655a" stroke-width="3" stroke-linecap="round"/>'],
  ['ferry', '<path d="M4 40h56l-6 13H11z" fill="#f2843a"/><path d="M11 28h42v12H11z" fill="#ffb26b"/><path d="M20 17h22v11H20z" fill="#f2843a"/><path d="M44 10h6v18h-6z" fill="#3b2a6b"/><g fill="#3b2a6b"><path d="M16 31h6v5h-6zM26 31h6v5h-6zM36 31h6v5h-6zM24 20h5v4h-5zM33 20h5v4h-5z"/></g><path d="M2 56q5-5 10 0t10 0 10 0 10 0 10 0 10 0" stroke="#2f8fd0" stroke-width="4" fill="none" stroke-linecap="round"/>'],
  ['key', '<circle cx="20" cy="20" r="14" fill="#f3c23c"/><circle cx="17" cy="17" r="5" fill="#fff8ec"/><path d="M28 31l5-5 25 25v7h-9v-6h-6v-6z" fill="#d99b1e"/>'],
  ['coffee', '<path d="M14 18h36l-5 40H19z" fill="#fff"/><path d="M16.5 32h31l-2 15h-27z" fill="#a9622a"/><path d="M11 12h42v8H11z" fill="#5b3a22"/><path d="M15 6h34l2 6H13z" fill="#7a4f2e"/><path d="M14 18h36l-5 40H19z" fill="none" stroke="#d8cbb8" stroke-width="2"/>'],
  ['taxi', '<path d="M16 30l6-14h20l7 14z" fill="#f3c23c"/><path d="M5 30h54v17H5z" fill="#f3c23c"/><path d="M22 28l4-9h5v9zM34 28v-9h6l5 9z" fill="#bfe3f2"/><path d="M26 9h12v6H26z" fill="#fff" stroke="#2a1d4a" stroke-width="2"/><path d="M5 37h54v4H5z" fill="#2a1d4a"/><path d="M10 37h4v4h-4zM18 37h4v4h-4zM26 37h4v4h-4zM34 37h4v4h-4zM42 37h4v4h-4zM50 37h4v4h-4z" fill="#fff"/><circle cx="17" cy="48" r="7" fill="#2a1d4a"/><circle cx="47" cy="48" r="7" fill="#2a1d4a"/><circle cx="17" cy="48" r="3" fill="#c9c9d6"/><circle cx="47" cy="48" r="3" fill="#c9c9d6"/>'],
  ['pizza', '<path d="M7 17Q32 3 57 17L32 60z" fill="#f7cf5e"/><path d="M4 18Q32 0 60 18l-4 6Q32 9 8 24z" fill="#c8793a"/><circle cx="26" cy="26" r="5" fill="#d1453b"/><circle cx="40" cy="28" r="5" fill="#d1453b"/><circle cx="32" cy="42" r="5" fill="#d1453b"/>'],
  ['umbrella', '<path d="M4 33C5 17 17 8 32 8s27 9 28 25q-7-6-14 0-7-6-14 0-7-6-14 0-7-6-14 0z" fill="#e0483e"/><path d="M18 33C19 20 25 11 32 8c7 3 13 12 14 25q-7-6-14 0-7-6-14 0z" fill="#ff8a7d"/><path d="M32 6v44a6 6 0 0 0 12 0" stroke="#5b3a22" stroke-width="4" fill="none" stroke-linecap="round"/>'],
  ['tree', '<path d="M28 38h8v21h-8z" fill="#8a5a34"/><circle cx="32" cy="20" r="15" fill="#4fa36b"/><circle cx="19" cy="31" r="12" fill="#3f8c59"/><circle cx="45" cy="31" r="12" fill="#3f8c59"/><circle cx="32" cy="32" r="12" fill="#4fa36b"/><circle cx="26" cy="17" r="3" fill="#7cc795"/><circle cx="40" cy="25" r="3" fill="#7cc795"/>'],
  ['train', '<rect x="12" y="6" width="40" height="46" rx="9" fill="#c4cbd9"/><path d="M12 32h40v8H12z" fill="#3f6fd1"/><rect x="17" y="17" width="13" height="13" rx="2" fill="#2a1d4a"/><rect x="34" y="17" width="13" height="13" rx="2" fill="#2a1d4a"/><circle cx="32" cy="11.5" r="4" fill="#e0483e"/><circle cx="20" cy="46" r="3" fill="#fff3a8"/><circle cx="44" cy="46" r="3" fill="#fff3a8"/><path d="M19 52l-7 8M45 52l7 8M15 57h34" stroke="#6b7285" stroke-width="3" stroke-linecap="round"/>'],
  ['ball', '<circle cx="32" cy="32" r="26" fill="#ee7f2d"/><path d="M6 32h52M32 6v52M14 13q13 19 0 38M50 13q-13 19 0 38" stroke="#5b2a10" stroke-width="3" fill="none"/>'],
  ['book', '<path d="M32 16Q20 8 5 12v38q15-4 27 4 12-8 27-4V12Q44 8 32 16z" fill="#2f8f9d"/><path d="M32 18Q21 11 9 14v32q13-2 23 5 10-7 23-5V14Q43 11 32 18z" fill="#fffdf6"/><path d="M32 18v33" stroke="#2f8f9d" stroke-width="2.5"/><path d="M14 22q7-1 13 2M14 30q7-1 13 2M14 38q7-1 13 2M50 22q-7-1-13 2M50 30q-7-1-13 2M50 38q-7-1-13 2" stroke="#b9c4cf" stroke-width="2.5" fill="none" stroke-linecap="round"/>'],
  ['moon', '<rect x="3" y="3" width="58" height="58" rx="15" fill="#3b2a6b"/><path d="M40 11a22 22 0 1 0 12 32A19 19 0 0 1 40 11z" fill="#ffe08a"/><path d="M48 15l1.8 4.2L54 21l-4.2 1.8L48 27l-1.8-4.2L42 21l4.2-1.8z" fill="#fff"/>'],
  ['fish', '<path d="M44 32L60 18v28z" fill="#2f6fc4"/><path d="M4 33C10 20 20 15 31 15c10 0 17 9 20 17-4 9-11 17-21 17C19 49 10 44 4 33z" fill="#4c9be8"/><path d="M27 15q9 17 0 34" stroke="#2f6fc4" stroke-width="3" fill="none"/><circle cx="16" cy="28" r="4.5" fill="#fff"/>' + eye(15.5, 28, 2.4) + '<path d="M9 38q4 2 8 0" stroke="#2a1d4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>'],
  ['watertower', '<path d="M10 22L32 5l22 17z" fill="#6b4a33"/><path d="M13 22h38v21H13z" fill="#b57b4a"/><path d="M13 28h38M13 37h38" stroke="#6b4a33" stroke-width="3"/><path d="M22 22v21M32 22v21M42 22v21" stroke="#96623a" stroke-width="2"/><path d="M17 43l-5 17M47 43l5 17M32 43v17M15 52h34" stroke="#5a6072" stroke-width="3.5" stroke-linecap="round"/>'],
  ['icecream', '<path d="M17 31h30L32 61z" fill="#d99045"/><path d="M22 41l14-10M26 50l16-17M42 41L28 31" stroke="#a9622a" stroke-width="2"/><circle cx="32" cy="19" r="15" fill="#f59ac0"/><path d="M16 27q5 8 10 2 6 8 12 0 5 6 10-2z" fill="#f59ac0"/><circle cx="27" cy="13" r="3" fill="#ffd2e3"/><path d="M36 10l3 2M41 18l-3 2M28 21l3 1" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'],
].map(([name, art]) => ({ name, art: svg('64 64', art) }));

// Hats match the 3D ones in js/hats.js.
const HAT_ART = {
  none: '',
  beanie: '<path d="M23 35c-1-18 9-28 27-28s28 10 27 28z" fill="#d8483e"/><rect x="20" y="28" width="60" height="11" rx="5.5" fill="#f4efe4"/><circle cx="50" cy="7" r="6.5" fill="#f4efe4"/>',
  cap: '<path d="M23 33c0-16 10-25 27-25s27 9 27 25z" fill="#2f6fb0"/><path d="M27 31q23-7 46 0l5 8q-28-9-56 0z" fill="#25588c"/><circle cx="50" cy="8" r="3" fill="#f4efe4"/>',
  bucket: '<path d="M30 9h40l5 21H25z" fill="#f0c050"/><path d="M24 28h52l11 13q-37-10-74 0z" fill="#c99a34"/>',
  headphones: '<path d="M21 44C17 18 30 5 50 5s33 13 29 39" fill="none" stroke="#2b2f3a" stroke-width="6"/><rect x="14" y="37" width="13" height="21" rx="6" fill="#e8543e"/><rect x="73" y="37" width="13" height="21" rx="6" fill="#e8543e"/>',
  beret: '<path d="M15 28C13 12 33 5 52 7s35 8 33 19c-1 6-14 5-34 5s-34 3-36-3z" fill="#8f2f45"/><path d="M24 29q26-5 52 0v5q-26-5-52 0z" fill="#6d2234"/><path d="M52 8l3-6" stroke="#6d2234" stroke-width="4" stroke-linecap="round"/>',
  helmet: '<path d="M20 36C18 14 31 5 50 5s32 9 30 31z" fill="#3fa58f"/><path d="M50 6v26M37 9l3 24M63 9l-3 24" stroke="#f4efe4" stroke-width="4.5" stroke-linecap="round"/><path d="M20 36h60" stroke="#2b2f3a" stroke-width="4"/><path d="M25 37l5 27M75 37l-5 27" stroke="#2b2f3a" stroke-width="2.5"/>',
  crown: '<path d="M24 28L21 5l15 11L50 1l14 15L79 5l-3 23z" fill="#f2bf3a"/><path d="M24 23h52v7H24z" fill="#d99b1e"/><circle cx="36" cy="26.5" r="2.6" fill="#3f8fd1"/><circle cx="50" cy="26.5" r="2.6" fill="#e0483e"/><circle cx="64" cy="26.5" r="2.6" fill="#3f8fd1"/>',
};
const dots = (list, c) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const smooth = c => `<path d="M24 39c-3-20 8-30 26-30s29 10 26 30c-5-11-14-15-26-15s-21 4-26 15z" fill="${c}"/>`;
const plait = (x, c, d) => [0, 1, 2, 3, 4].map(i => `<ellipse cx="${x}" cy="${46 + i * 8}" rx="5.5" ry="5" fill="${i % 2 ? d : c}"/>`).join('') + `<circle cx="${x}" cy="85" r="3.2" fill="#f2bf3a"/>`;
// Each hair: [behind the head, in front of it]. c is the hair (or cloth) color, d a darker one.
const HAIR_ART = [
  (c, d) => ['', `<path d="M23 41c-4-20 5-29 13-31l-3-6 10 4 6-6 5 6 8-3-1 7c10 4 19 12 16 29-3-6-6-9-9-11-4 3-8 4-13 3l3-4c-8 6-17 7-25 5-5 1-8 3-10 7z" fill="${c}"/><path d="M37 12q8 2 9 9M58 11q-1 6-7 9" stroke="${d}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`],
  (c, d) => ['', dots([[24, 41, 6], [25, 31, 7.5], [30, 21, 8.5], [39, 14, 8.5], [50, 11, 9], [61, 14, 8.5], [70, 21, 8.5], [75, 31, 7.5], [76, 41, 6]], c) + dots([[36, 24, 6], [46, 21, 6], [56, 22, 6], [65, 25, 5.5]], c) + `<g stroke="${d}" stroke-width="2" fill="none" stroke-linecap="round"><path d="M27 30q3-4 6 0M40 15q4-4 7 1M56 15q4-4 7 1M68 28q3-4 6 1M44 23q3-3 6 1"/></g>`],
  (c, d) => [`<path d="M19 62V36C19 17 32 7 50 7s31 10 31 29v26q-8 4-14 0H33q-6 4-14 0z" fill="${d}"/>`, `<path d="M19 62V36C19 17 32 7 50 7s31 10 31 29v26q-5 3-10 1V33q-21-7-42 0v30q-5 2-10-1z" fill="${c}"/>`],
  (c, d) => ['', `<path d="M25 44V32c0-15 10-21 25-21s25 6 25 21v12l-4-13q-21-5-42 0z" fill="${c}" opacity=".5"/><path d="M29 28c-1-14 8-20 21-20s22 6 21 20q-21-6-42 0z" fill="${c}"/>`],
  (c, d) => ['', `<path d="M24 62c-3 9-8 14-12 18 22 14 54 14 76 0-4-4-9-9-12-18z" fill="${d}"/><path fill-rule="evenodd" d="M50 6C29 6 18 20 18 41c0 17 5 28 10 33 9 8 35 8 44 0 5-5 10-16 10-33C82 20 71 6 50 6zm0 17c12 0 19 9 19 21S61 66 50 66 31 56 31 44s7-21 19-21z" fill="${c}"/><path d="M26 66q12 14 38 12M22 52q3 14 14 21" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`],
  (c, d) => [`<path d="M66 14c18-9 32 5 27 26-2 11-9 19-17 23 5-13 4-27-10-37z" fill="${c}"/><path d="M78 20q9 14 3 32" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, smooth(c) + `<path d="M34 16q8-4 17-3" stroke="${d}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="73" cy="19" r="4.5" fill="#f2bf3a"/>`],
  (c, d) => ['', `<path d="M25 36c-1-17 8-26 25-26s26 9 25 26c-4-8-10-11-25-11s-21 3-25 11z" fill="${c}"/><path d="M36 17l2 6M45 14l1 7M55 14l-1 7M64 17l-2 6" stroke="${d}" stroke-width="2" stroke-linecap="round"/>`],
  (c, d) => [dots([[20, 44, 10], [22, 31, 12], [31, 18, 13], [44, 11, 13], [58, 11, 13], [70, 18, 13], [78, 31, 12], [80, 44, 10]], c), `<path d="M25 38c1-13 10-20 25-20s24 7 25 20c-4-4-7-5-10-5-2-2-3-4-3-6-3 6-7 8-12 8s-9-2-12-8c0 2-1 4-3 6-3 0-6 1-10 5z" fill="${c}"/><path d="M34 14q5-5 11-3M56 9q8 0 11 6" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`],
  (c, d) => [`<path d="M17 86V36C17 16 31 6 50 6s33 10 33 30v50q-10 5-19 0H36q-9 5-19 0z" fill="${d}"/>`, `<path d="M50 9C31 9 19 18 19 38v44q6 3 11 1V46c8-3 17-11 21-21 4 10 12 18 19 21v37q5 2 11-1V38C81 18 69 9 50 9z" fill="${c}"/>`],
  (c, d) => [`<circle cx="50" cy="31" r="30" fill="${c}"/>` + dots([[22, 40, 9], [21, 27, 9], [29, 14, 9], [42, 6, 8], [58, 6, 8], [71, 14, 9], [79, 27, 9], [78, 40, 9]], c), `<path d="M26 40c-1-14 8-22 24-22s25 8 24 22c-6-8-13-10-24-10s-18 2-24 10z" fill="${c}"/><g fill="${d}"><circle cx="34" cy="14" r="1.8"/><circle cx="46" cy="9" r="1.8"/><circle cx="58" cy="13" r="1.8"/><circle cx="68" cy="20" r="1.8"/><circle cx="28" cy="25" r="1.8"/><circle cx="42" cy="20" r="1.8"/><circle cx="55" cy="21" r="1.8"/></g>`],
  (c, d) => ['', smooth(c) + `<path d="M50 9v15M38 12q-4 7-5 15M62 12q4 7 5 15" stroke="${d}" stroke-width="2.2" fill="none"/>` + plait(22, c, d) + plait(78, c, d)],
  (c, d) => [`<circle cx="50" cy="5" r="11" fill="${c}"/><path d="M43 4q7-6 14 0" stroke="${d}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`, smooth(c) + `<path d="M36 15q14-7 28 0" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`],
  (c, d) => [`<g stroke="${d}" stroke-width="7" stroke-linecap="round"><path d="M21 34v34M79 34v34M28 30v42M72 30v42"/></g>`, `<path d="M24 36c-3-18 8-28 26-28s29 10 26 28c-5-9-14-12-26-12s-21 3-26 12z" fill="${c}"/><g stroke="${c}" stroke-width="6.5" stroke-linecap="round" fill="none"><path d="M23 32q-5 12-4 30M29 27q-5 12-3 30M77 32q5 12 4 30M71 27q5 12 3 30M40 13q-6 6-7 16M60 13q6 6 7 16"/></g><g stroke="${d}" stroke-width="1.8" stroke-linecap="round"><path d="M17 46l5 1M24 46l5 1M78 46l5-1M71 46l5-1M35 21l5 2M60 23l5-2"/></g>`],
  (c, d) => ['', `<path d="M26 34c0-15 9-22 24-22s24 7 24 22c-5-6-12-8-24-8s-19 2-24 8z" fill="${c}" opacity=".72"/>`],
  (c, d) => ['', `<path d="M21 36C17 16 30 3 50 3s33 13 29 33c-8-8-18-10-29-10s-21 2-29 10z" fill="${c}"/><path d="M23 28C32 14 46 9 62 6M31 28C40 17 53 13 70 12M77 28C68 14 54 9 38 6M69 28C62 19 56 16 50 15" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`],
  (c, d) => [`<circle cx="50" cy="8" r="8" fill="${d}"/>`, `<path d="M24 37c-3-18 8-26 26-26s29 8 26 26c-6-8-14-10-26-10s-20 2-26 10z" fill="${c}"/><circle cx="50" cy="8" r="6" fill="${c}"/><path d="M43 12q7 4 14 0M27 30q23-9 46 0" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`],
];
const mix = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const pick = (list, i) => list[i] ?? list[0];
const COVERS = new Set(['beanie', 'cap', 'bucket', 'beret', 'helmet']);
/** Nothing goes on top of a turban or a patka. */
export const NO_HAT = new Set([14, 15]);

/** Head and shoulders of a player. mood: 'happy', 'sleep' or 'cheer'. */
export function person(look = {}, mood = 'happy') {
  const c = pick(COLORS, look.color), d = mix(c, 0.74), skin = pick(SKINS, look.skin), skin2 = mix(skin, 0.82), hc = pick(HAIR_COLORS, look.hairColor);
  const hat = NO_HAT.has(look.hair) ? 'none' : pick(HATS, look.hat), hairNo = HAIR_ART[look.hair] ? look.hair : 0, dark = parseInt(hc.slice(1, 3), 16) < 0x50;
  let [back, front] = HAIR_ART[hairNo](hc, mix(hc, dark ? 1.22 : 0.78));
  if (COVERS.has(hat)) {              // a hat hides the hair above its brim
    // An inner <svg> cuts off what is outside it. (clip-path="url(#id)" can fail on pages with a <base> tag.)
    const clip = s => s && `<svg x="0" y="27" width="100" height="73" viewBox="0 27 100 73">${s}</svg>`;
    back = clip(back); front = clip(front);
  }
  const face = mood === 'sleep'
    ? '<path d="M37 45q4 3 8 0M55 45q4 3 8 0" stroke="#1d1428" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M46 56h8" stroke="#1d1428" stroke-width="2.6" stroke-linecap="round"/>'
    : mood === 'cheer'
    ? '<path d="M37 47q4-7 8 0M55 47q4-7 8 0" stroke="#1d1428" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M39 52q11 16 22 0z" fill="#8a2f3a" stroke="#5b2028" stroke-width="1.6" stroke-linejoin="round"/><path d="M41 53h18l-2 3H43z" fill="#fff"/><circle cx="34" cy="53" r="4" fill="#e0655a" opacity=".45"/><circle cx="66" cy="53" r="4" fill="#e0655a" opacity=".45"/>'
    : '<ellipse cx="41" cy="45" rx="4.6" ry="5" fill="#fff"/><ellipse cx="59" cy="45" rx="4.6" ry="5" fill="#fff"/>' + eye(41.6, 45.4, 3.1) + eye(58.4, 45.4, 3.1) + '<path d="M41 53.5q9 9 18 0z" fill="#fff" stroke="#5b2028" stroke-width="1.6" stroke-linejoin="round"/><circle cx="34.5" cy="53" r="3.6" fill="#e0655a" opacity=".38"/><circle cx="65.5" cy="53" r="3.6" fill="#e0655a" opacity=".38"/>';
  const zz = mood === 'sleep' ? '<path d="M82 20h9l-9 9h9M91 6h7l-7 7h7" stroke="#8a5cc2" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' : '';
  return svg('100 100', `${back}<path d="M10 100c0-20 12-29 30-31h20c18 2 30 11 30 31z" fill="${c}"/><path d="M50 74v26" stroke="${d}" stroke-width="3"/><path d="M36 68l14 12 14-12-5-4H41z" fill="${d}"/><path d="M42 58h16v11q-8 7-16 0z" fill="${skin2}"/><circle cx="26" cy="46" r="5" fill="${skin2}"/><circle cx="74" cy="46" r="5" fill="${skin2}"/><rect x="26" y="20" width="48" height="45" rx="22" fill="${skin}"/>${face}${front}${HAT_ART[hat] ?? ''}${zz}`, 'class="lo-person"');
}
/** A small picture for each tab of the character maker. */
export const PARTS = {
  skin: l => svg('100 100', `<rect x="20" y="12" width="60" height="62" rx="29" fill="${pick(SKINS, l.skin)}"/><path d="M40 66h20v18q-10 9-20 0z" fill="${mix(pick(SKINS, l.skin), 0.82)}"/><circle cx="40" cy="43" r="4" fill="#2a1d4a"/><circle cx="60" cy="43" r="4" fill="#2a1d4a"/><path d="M39 55q11 10 22 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  hair: l => person({ ...l, hat: 0 }),
  hairColor: l => svg('100 100', `<path d="M50 8c17 24 28 38 28 54a28 28 0 0 1-56 0C22 46 33 32 50 8z" fill="${pick(HAIR_COLORS, l.hairColor)}" stroke="#fff" stroke-width="5"/><path d="M36 62q1 12 13 15" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`),
  color: l => svg('100 100', `<path d="M30 14l20 8 20-8 24 16-9 22-13-5v42H28V47l-13 5L6 30z" fill="${pick(COLORS, l.color)}"/><path d="M50 22v67" stroke="${mix(pick(COLORS, l.color), 0.74)}" stroke-width="4"/><path d="M36 11l14 13 14-13" stroke="${mix(pick(COLORS, l.color), 0.74)}" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`),
  hat: l => svg('100 60', `<g transform="translate(0 ${HATS[l.hat] === 'headphones' ? 0 : 9})">${HAT_ART[HATS[l.hat]] || '<path d="M23 40c0-18 10-27 27-27s27 9 27 27z" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="7 7" opacity=".6"/>'}</g>`),
};
export const DICE = svg('100 100', '<rect x="14" y="14" width="72" height="72" rx="17" fill="#fff" stroke="#8a5cc2" stroke-width="7"/><g fill="#8a5cc2"><circle cx="34" cy="34" r="7"/><circle cx="66" cy="34" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="34" cy="66" r="7"/><circle cx="66" cy="66" r="7"/></g>');

const inScene = (look, x, y, size) => person(look).replace('<svg', `<svg x="${x}" y="${y}" width="${size}" height="${size}"`).replace('class="lo-person"', '');
const house = (x, wall, roof, lit = true) => `<g transform="translate(${x} 0)"><path d="M4 40h44v38H4z" fill="${wall}"/><path d="M-2 43L26 18l28 25z" fill="${roof}"/><path d="M19 56h14v22H19z" fill="#5b3a22"/><path d="M9 47h9v9H9zM34 47h9v9h-9z" fill="${lit ? '#ffe3a8' : '#4a4466'}"/></g>`;
const flyer = '<g class="lo-flyer"><path d="M-13 3c6 1 9-2 12-6 3-5 9-6 13-3 3 2 3 5 2 7l4 1-5 2c-3 5-9 7-15 6-5-1-9-4-11-7z" fill="#8b93a7"/><path d="M-4 0c-3-8-9-12-15-12 2 8 6 14 14 16z" fill="#667089"/><circle cx="9" cy="-3" r="1.5" fill="#2a1d4a"/><path d="M12 5h9v7h-9z" fill="#fff" stroke="#c9c2d6"/></g>';
const line = 'stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" fill="none" opacity=".55"';
export const SCENES = {
  alone: svg('160 90', '<circle cx="126" cy="24" r="13" fill="#ffd166"/><path d="M0 78h160v12H0z" fill="#4fa36b"/><path d="M96 34h26v44H96zM126 50h22v28h-22z" fill="#8a7bc4"/><path d="M102 42h5v6h-5zM111 42h5v6h-5zM102 54h5v6h-5zM111 54h5v6h-5zM132 57h4v5h-4zM140 57h4v5h-4z" fill="#ffe3a8"/>' + inScene({ skin: 5, hair: 1, hairColor: 0, color: 0, hat: 0 }, 14, 12, 72)),
  together: svg('160 90', '<path d="M0 78h160v12H0z" fill="#4fa36b"/>' + inScene({ skin: 0, hair: 5, hairColor: 3, color: 5, hat: 0 }, 1, 26, 58) + inScene({ skin: 3, hair: 4, hairColor: 8, color: 2, hat: 0 }, 101, 26, 58) + inScene({ skin: 7, hair: 3, hairColor: 0, color: 1, hat: 0 }, 70, 14, 72) + inScene({ skin: 1, hair: 2, hairColor: 0, color: 6, hat: 0 }, 26, 14, 72)),
  make: svg('160 90', '<path d="M0 78h160v12H0z" fill="#4fa36b"/>' + house(54, '#ffb26b', '#e0483e') + '<circle cx="126" cy="34" r="17" fill="#4fa36b" stroke="#fff" stroke-width="4"/><path d="M126 25v18M117 34h18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
  join: svg('160 90', '<path d="M0 78h160v12H0z" fill="#4fa36b"/>' + house(98, '#8fb8f0', '#3f6fd1') + '<g transform="translate(6 8) scale(.8)"><rect x="6" y="6" width="80" height="80" rx="12" fill="#fff"/>' + [[bagelDot(26, 26)], [starDot(64, 26)], [starDot(26, 64)], [bagelDot(64, 64)]].join('') + '</g>'),
  calling: svg('240 90', '<path d="M0 78h240v12H0z" fill="#4fa36b"/>' + house(6, '#ffb26b', '#e0483e') + house(182, '#8fb8f0', '#3f6fd1') + `<path d="M62 48q58-46 116 0" ${line}/>` + flyer, 'class="lo-calling"'),
  slow: svg('240 90', '<path d="M0 78h240v12H0z" fill="#4fa36b"/>' + house(6, '#ffb26b', '#e0483e') + house(182, '#8fb8f0', '#3f6fd1') + `<path d="M62 68h116" ${line}/>` + '<g transform="translate(120 66) scale(1.5)">' + flyer.replace('lo-flyer', '') + '</g><path d="M142 34h10l-10 10h10M156 18h8l-8 8h8" stroke="#8a5cc2" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'),
  blocked: svg('240 90', '<path d="M0 78h84v12H0zM156 78h84v12h-84z" fill="#4fa36b"/><path d="M84 82h72v8H84z" fill="#4c9be8"/>' + house(6, '#ffb26b', '#e0483e') + house(182, '#8fb8f0', '#3f6fd1') + '<path d="M62 72h36l-5 6 7 5H62zM178 72h-36l5 6-7 5h38z" fill="#a9622a"/><path d="M70 72V60h20M170 72V60h-20" stroke="#a9622a" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  nobody: svg('240 90', '<rect width="240" height="90" rx="12" fill="#3b2a6b"/><path d="M0 78h240v12H0z" fill="#2f5a45"/>' + house(94, '#7a6fae', '#574b8f', false) + '<path d="M200 14a13 13 0 1 0 8 20 11 11 0 0 1-8-20z" fill="#ffe08a"/><circle cx="40" cy="22" r="2" fill="#fff"/><circle cx="70" cy="40" r="1.5" fill="#fff"/><circle cx="176" cy="48" r="1.5" fill="#fff"/>'),
  door: svg('240 90', '<path d="M0 78h240v12H0z" fill="#4fa36b"/><path d="M92 8h56v70H92z" fill="#e0483e"/><path d="M98 14h44v64H98z" fill="#8a5a34"/><path d="M104 20h32v22h-32zM104 48h32v22h-32z" fill="#a9703f"/><circle cx="135" cy="46" r="3" fill="#f3c23c"/><path d="M100 78h40v5h-40z" fill="#c9b8a0"/>'),
};
function bagelDot(x, y) { return `<circle cx="${x}" cy="${y}" r="14" fill="#d99045"/><circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`; }
function starDot(x, y) { return `<path d="M${x} ${y - 14}l4 9 10 1-7.5 6.5 2 10-8.5-5.5-8.5 5.5 2-10L${x - 14} ${y - 4}l10-1z" fill="#3f6fd1"/>`; }

const mark = (d, w = 7) => svg('48 48', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, 'class="lo-mark"');
export const MARKS = {
  yes: mark('M10 26l10 10 19-23'), no: mark('M13 13l22 22M35 13L13 35'), back: mark('M29 10L15 24l14 14'), again: mark('M38 24a14 14 0 1 1-4-10M35 5v10H25', 5),
  play: svg('48 48', '<path d="M15 9l25 15-25 15z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>', 'class="lo-mark"'),
  send: svg('48 48', '<path d="M24 30V7M15 15l9-9 9 9M10 24v15h28V24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>', 'class="lo-mark"'),
  erase: mark('M17 10h23v28H17L6 24zM22 19l10 10M32 19L22 29', 4), plus: mark('M24 10v28M10 24h28'), leave: mark('M26 10H10v28h16M20 24h20M32 15l9 9-9 9', 5),
  shield: svg('48 48', '<path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>', 'class="lo-mark"'),
};
