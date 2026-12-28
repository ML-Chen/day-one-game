const seed=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const svg=(b,vb='0 0 64 64')=>`<svg viewBox="${vb}" fill="none" stroke="#33214f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const I={
 play:svg('<path d="M20 12 52 32 20 52Z" fill="#fff"/>'),
 check:svg('<path d="M12 34 26 48 53 17" stroke-width="13"/><path d="M12 34 26 48 53 17" stroke="#fff" stroke-width="6"/>'),
 again:svg('<path d="M50 20A22 22 0 1 0 54 36" stroke-width="7"/><path d="M53 8v14H39" stroke-width="7"/>'),
 watch:svg('<circle cx="32" cy="36" r="22" fill="#fff"/><path d="M27 6h10M32 6v8M50 17l4-4M32 36V23"/><path d="M32 36h9" stroke="#ff6b57"/>'),
 coin:svg('<circle cx="32" cy="32" r="24" fill="#ffc62e"/><path d="M39 24c-3-4-14-4-14 2 0 7 15 4 15 11 0 6-12 7-16 2M32 17v30"/>'),
 heart:svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#ff5f7a"/>'),
 grey:svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#e3dcec"/>'),
 wood:svg('<path d="M5 45 48 12l11 8-43 34Z" fill="#c98a4b"/><path d="M5 45l11 9v-7L5 38ZM17 41l14-10M31 39l15-12" /><path d="M5 38 48 6l11 8v6"/>'),
 steel:svg('<path d="M6 40 46 10l12 6-40 31Z" fill="#8fa3bd"/><path d="M6 40v6l12 8v-7M18 54l40-31v-7M12 43v7" /><path d="M25 34h.1M34 27h.1M43 20h.1" stroke-width="5"/>'),
 saw:svg('<path d="M6 45 44 14l12 14-35 22Z" fill="#dfe6ee"/><path d="M6 45l4 6 4-4 3 6 5-5 4 4 4-7 5 3 3-7 5 2 3-6 5 1 5-10"/><path d="M42 12c6-9 20 3 15 15L46 30 38 19Z" fill="#ff6b57"/>'),
 // wishes
 boat:svg('<path d="M8 42h48c-3 12-10 14-24 14S11 54 8 42Z" fill="#e4473a"/><path d="M32 42V6"/><path d="M36 10v26h17Z" fill="#fff"/><path d="M28 14v22H14Z" fill="#ffe9b0"/>'),
 lady:svg('<rect x="6" y="5" width="52" height="54" rx="4" fill="#ffc62e"/><rect x="13" y="12" width="38" height="40" fill="#c9ecf0"/><path d="M24 52l2-20c0-6 11-6 12 0l2 20Z" fill="#7fc4ab"/><circle cx="32" cy="24" r="5" fill="#7fc4ab"/><path d="M27 19l-2-4M32 18v-4M37 32l7-11"/><path d="M44 21v-3" stroke="#ff8a3c" stroke-width="5"/>'),
 // loads
 pigeon:svg('<path d="M4 40 22 30c10-13 26-10 26 2 0 14-22 18-44 8Z" fill="#a9b2c6"/><path d="M38 24l3-11 9 3-2 16" fill="#4fae8f"/><circle cx="46" cy="14" r="8" fill="#a9b2c6"/><path d="M53 12l7 3-7 3" fill="#ffd34d"/><path d="M47 13h.1" stroke-width="5"/><path d="M26 44v11h5M35 43v12h5" stroke="#e4573f"/>'),
 scooter:svg('<circle cx="13" cy="51" r="7" fill="#fff"/><circle cx="49" cy="51" r="7" fill="#fff"/><path d="M13 45h28l6-30M40 15h13" stroke-width="5"/><path d="M13 45h28l6-30" stroke="#ff6b57" stroke-width="1.800"/><circle cx="24" cy="12" r="8" fill="#ffb52e"/><path d="M24 21v13l-4 10M24 25l14-3" stroke-width="6"/>'),
 van:svg('<rect x="4" y="15" width="56" height="32" rx="7" fill="#1fa79a"/><rect x="10" y="21" width="26" height="15" rx="3" fill="#fff6e4"/><path d="M23 21v15"/><rect x="42" y="21" width="13" height="11" rx="3" fill="#bfe9f0"/><circle cx="17" cy="49" r="7" fill="#fff"/><circle cx="47" cy="49" r="7" fill="#fff"/><path d="M50 15V7"/>'),
 truck:svg('<rect x="3" y="11" width="38" height="36" rx="4" fill="#46a36b"/><path d="M41 47V20h11l8 13v14Z" fill="#ffb52e"/><path d="M46 32v-7h4l5 7Z" fill="#cfeef4"/><circle cx="15" cy="50" r="7" fill="#fff"/><circle cx="48" cy="50" r="7" fill="#fff"/><path d="M12 18v20M22 18v20M32 18v20"/>'),
 icecream:svg('<rect x="4" y="32" width="46" height="20" rx="4" fill="#ff9bb0"/><path d="M50 36h7l4 8v8H50Z" fill="#bfe9f0"/><circle cx="16" cy="54" r="6" fill="#fff"/><circle cx="48" cy="54" r="6" fill="#fff"/><path d="M17 17h20L27 34Z" fill="#eab066"/><circle cx="20" cy="12" r="8" fill="#fff3cf"/><circle cx="33" cy="12" r="8" fill="#8a5638"/>'),
 pool:svg('<path d="M5 26h54l-3 20H8Z" fill="#4fa8e0"/><path d="M5 27c7-6 12 5 18 0s12 5 18 0 12 4 18 0" fill="#7fd4ea"/><path d="M22 20c0-4 6-4 9-1 2-9 13-9 12 0 0 7-5 10-11 10s-10-4-10-9Z" fill="#ffd34d"/><path d="M43 17l7 2-6 3" fill="#ff8a3c"/><circle cx="17" cy="53" r="6" fill="#fff"/><circle cx="47" cy="53" r="6" fill="#fff"/>'),
 subway:svg('<rect x="4" y="13" width="56" height="36" rx="8" fill="#cdd6e2"/><path d="M4 38h56" stroke="#2f7fd1" stroke-width="5"/><rect x="10" y="20" width="12" height="11" rx="2" fill="#9ddcec"/><rect x="42" y="20" width="12" height="11" rx="2" fill="#9ddcec"/><path d="M27 49V20h10v29"/><circle cx="16" cy="53" r="5" fill="#fff"/><circle cx="48" cy="53" r="5" fill="#fff"/>'),
 elephant:svg('<path d="M6 50V30c0-18 28-20 34-8 12-6 20 4 18 16l3 12-7 1-3-10c-4 3-9 3-12 0v9H30V40H18v10Z" fill="#aeb4c0"/><path d="M40 21c-9 0-9 18 2 17" fill="#949bab"/><path d="M51 27h.1" stroke-width="5"/>'),
 whale:svg('<path d="M4 20c5 0 9 3 10 9 8-14 46-16 46 8 0 13-14 18-26 18C16 55 8 42 9 31c-4-2-5-6-5-11Z" fill="#4f86c6"/><path d="M59 40c-14 8-28 6-38 6 6 8 18 9 24 8 9-2 13-7 14-14Z" fill="#dbe9f5"/><path d="M50 32h.1" stroke-width="5"/><path d="M36 14V5M36 9c-5-7-10 0-8 3M36 9c5-7 10 0 8 3" stroke="#2f9fd0"/>'),
 // the last touches
 lamp:svg('<path d="M32 58V20M22 58h20"/><path d="M22 20h20l-3-11H25Z" fill="#ffe08a"/><path d="M12 12l5 3M52 12l-5 3M32 1v3" stroke="#ffb52e"/>'),
 flower:svg('<path d="M10 40h44l-5 18H15Z" fill="#c98a4b"/><path d="M20 40V26M32 40V20M44 40V26"/><circle cx="20" cy="22" r="7" fill="#ff6b57"/><circle cx="32" cy="14" r="8" fill="#ffd34d"/><circle cx="44" cy="22" r="7" fill="#ff9bb0"/>'),
 flag:svg('<path d="M3 12c18 14 40 14 58 0"/><path d="M10 17l3 16 8-11ZM26 22l5 17 6-17ZM43 22l8 11 3-17Z" fill="#ffd34d"/><path d="M26 22l5 17 6-17Z" fill="#ff6b57"/>'),
 bench:svg('<path d="M8 22h48v9H8ZM6 38h52v8H6Z" fill="#c98a4b"/><path d="M14 46v12M50 46v12M14 31v7M50 31v7"/>'),
 scope:svg('<path d="M10 26 44 8l8 14-36 16Z" fill="#ffc62e"/><path d="M30 32v8M30 40 16 59M30 40l14 19M30 40v18"/><path d="M44 8l8 14" stroke-width="7"/>'),
 slide:svg('<path d="M10 8v50M22 8v14M10 20h12M10 32h9M10 44h9"/><path d="M10 10h12c10 0 9 34 34 38v8C24 56 26 20 18 20" fill="#ff6b57"/>'),
 brush:svg('<path d="M36 34 56 8" stroke-width="7"/><path d="M10 56c2-14 8-22 18-24l10 9c-3 11-14 16-28 15Z" fill="#ff9bb0"/>'),
 bridge:svg('<path d="M4 40h56M8 40 20 22h24l12 18M20 22v18M32 22v18M44 22v18M20 22l12 18 12-18" stroke-width="4.600"/><path d="M4 48v10M60 48v10" stroke-width="5"/><path d="M52 6v12M46 12h12" stroke="#fff" stroke-width="8"/><path d="M52 6v12M46 12h12" stroke="#1fa79a" stroke-width="4.600"/>'),
 scissors:svg('<circle cx="16" cy="48" r="9" fill="#ff6b57"/><circle cx="48" cy="48" r="9" fill="#ff6b57"/><path d="M21 40 46 6M43 40 18 6" stroke-width="5"/>'),
 crash:svg('<path d="M32 4l6 15 16-7-7 16 15 6-15 7 6 16-16-8-6 14-6-14-16 8 7-16L2 34l15-6-8-16 17 7Z" fill="#ffb52e"/>')};
