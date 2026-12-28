const svg=(b,vb='0 0 64 64')=>`<svg viewBox="${vb}" fill="none" stroke="#33214f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const cone=(x=0,y=0,a='#ff9bb0')=>`<g transform="translate(${x} ${y})"><path d="M20 32 32 58 44 32Z" fill="#eab066"/><path d="M25 42 38 33M30 52 42 37M22 36l14 12" stroke-width="2"/><path d="M17 31c-3-14 6-23 15-23s18 9 15 23c-2 5-7 5-9 1-2 5-9 6-11 0-3 4-8 4-10-1Z" fill="${a}"/></g>`;
const I={
 cone:svg(cone()),coneChoc:svg(cone(0,0,'#8a5638')),coneVan:svg(cone(0,0,'#fff3cf')),
 spoon:svg('<path d="M39 27 14 52" stroke-width="9"/><path d="M39 27 14 52" stroke="#4fc3b4" stroke-width="3.4"/><ellipse cx="45" cy="19" rx="10" ry="13" transform="rotate(42 45 19)" fill="#4fc3b4"/><path d="M36 17c0-9 8-12 13-10 6 3 7 9 5 14-6 6-18 4-18-4Z" fill="#ff9bb0"/>'),
 freezer:svg('<rect x="13" y="5" width="38" height="54" rx="5" fill="#cfe9f5"/><path d="M13 25h38M44 12v7M44 31v12"/><path d="M27 34v14M21 37.500l12 7M33 37.500l-12 7" stroke="#3b9fd0" stroke-width="3"/>'),
 till:svg('<path d="M12 34h40l5 22H7Z" fill="#ffc94d"/><rect x="18" y="8" width="28" height="15" rx="3" fill="#bfe6d3"/><path d="M32 23v11M20 42h4M30 42h4M40 42h4M18 49h28"/>'),
 coin:svg('<circle cx="32" cy="32" r="24" fill="#ffc62e"/><path d="M39 24c-3-4-14-4-14 2 0 7 15 4 15 11 0 6-12 7-16 2M32 17v30"/>'),
 play:svg('<path d="M20 12 52 32 20 52Z" fill="#fff"/>'),stop:svg('<rect x="15" y="15" width="34" height="34" rx="5" fill="#fff"/>'),
 dice:svg('<rect x="9" y="20" width="32" height="32" rx="7" fill="#fff" transform="rotate(-10 25 36)"/><circle cx="17" cy="31" r="1.800"/><circle cx="25" cy="36" r="1.800"/><circle cx="33" cy="41" r="1.800"/><rect x="32" y="7" width="24" height="24" rx="6" fill="#ff9bb0" transform="rotate(14 44 19)"/><circle cx="40" cy="16" r="1.300"/><circle cx="48" cy="22" r="1.300"/>'),
 check:svg('<path d="M12 34 26 48 53 17" stroke-width="13"/><path d="M12 34 26 48 53 17" stroke="#fff" stroke-width="6"/>'),
 grid:svg('<rect x="8" y="10" width="21" height="18" rx="4" fill="#fff"/><rect x="35" y="10" width="21" height="18" rx="4" fill="#fff"/><rect x="8" y="36" width="21" height="18" rx="4" fill="#fff"/><rect x="35" y="36" width="21" height="18" rx="4" fill="#fff"/>'),
 pen:svg('<path d="M10 54l4-15L42 11c4-4 14 6 10 10L24 49Z" fill="#ffc62e"/><path d="M14 39l10 10M37 16l11 11"/>'),
 eye:svg('<path d="M5 32c9-15 19-19 27-19s18 4 27 19c-9 15-19 19-27 19S14 47 5 32Z" fill="#fff"/><circle cx="32" cy="32" r="10" fill="#4fc3b4"/><circle cx="32" cy="32" r="3.500" fill="#33214f"/>'),
 ask:svg('<path d="M9 12h46v30H33L21 54V42H9Z" fill="#fff"/><path d="M26 23c0-7 12-7 12 0 0 5-6 4-6 9M32 37v.100" stroke-width="4.400"/>'),
 watch:svg('<circle cx="32" cy="36" r="22" fill="#fff"/><path d="M27 6h10M32 6v8M50 17l4-4M32 36V23"/><path d="M32 36h9" stroke="#ff6b57"/>'),
 slides:svg('<rect x="7" y="9" width="50" height="34" rx="5" fill="#fff"/><path d="M32 43v8M20 57l12-6 12 6M18 35V25M28 35V17M38 35v-6"/><path d="M28 34V18" stroke="#ff6b57" stroke-width="7"/>'),
 hands:svg('<path d="M4 22l12-6 14 5 15-5 15 8-6 22-9 1-12 9c-7 1-20-9-23-14l-6-2Z" fill="#f0c39a"/><path d="M30 21l-9 9c4 5 9 3 12-1l14 16M35 53l-6-6M41 50l-7-7"/>'),
 thumb:svg('<path d="M8 30h11v25H8Z" fill="#4fa8e0"/><path d="M19 31 30 9c6-2 9 3 7 9l-2 8h15c5 0 7 5 5 9l-6 17c-1 3-4 4-6 4H19Z" fill="#f6c69a"/>'),
 mic:svg('<rect x="24" y="6" width="16" height="30" rx="8" fill="#fff"/><path d="M15 28c0 24 34 24 34 0M32 46v11M22 57h20"/><path d="M10 8 54 56" stroke="#ff4d4d" stroke-width="7"/>'),
 cam:svg('<rect x="6" y="17" width="36" height="30" rx="7" fill="#fff"/><path d="M42 28l16-9v26l-16-9Z" fill="#fff"/>'),
 again:svg('<path d="M50 20A22 22 0 1 0 54 36" stroke-width="7"/><path d="M53 8v14H39" stroke-width="7"/>'),
 // the three fixes
 tray:svg(`<path d="M22 52v18c0 8 14 8 14 0V52" fill="#f0c39a"/><ellipse cx="60" cy="52" rx="48" ry="13" fill="#cfd8e6"/><ellipse cx="60" cy="48" rx="48" ry="13" fill="#eef3fa"/>${[[24,'#ff9bb0'],[43,'#8a5638'],[62,'#b7e08a'],[81,'#fff3cf'],[97,'#7cc7e8']].map(([x,c])=>`<path d="M${x} 48V28" stroke-width="7"/><path d="M${x} 48V28" stroke="#4fc3b4" stroke-width="2.600"/><path d="M${x-9} 24c-1-15 19-15 18 0-1 8-17 8-18 0Z" fill="${c}"/>`).join('')}`,'6 4 108 76'),
 giant:svg('<rect x="24" y="4" width="72" height="72" rx="7" fill="#bfe3f3"/><path d="M24 30h72M84 13v9M84 39v20"/><path d="M52 36v30M39 43.500l26 15M65 43.500l-26 15" stroke="#3b9fd0" stroke-width="5"/><path d="M30 76v5M90 76v5"/><path d="M24 30c0 8 5 12 5 5 2 9 6 5 6-5" fill="#fff"/>','6 0 108 84'),
 nospoon:svg('<path d="M70 32 38 64" stroke-width="11"/><path d="M70 32 38 64" stroke="#4fc3b4" stroke-width="4.500"/><ellipse cx="76" cy="24" rx="12" ry="16" transform="rotate(42 76 24)" fill="#4fc3b4"/><circle cx="60" cy="42" r="35" stroke="#33214f" stroke-width="13"/><path d="M36 18l48 48" stroke-width="13"/><circle cx="60" cy="42" r="35" stroke="#ff4d4d" stroke-width="7"/><path d="M36 18l48 48" stroke="#ff4d4d" stroke-width="7"/>','6 0 108 84'),
 sadfreezer:svg('<path d="M38 22c-8-10 2-14 0-20M60 20c-8-8 4-12 0-18M82 22c-8-10 4-12 2-20" stroke="#ff8a3c" stroke-width="6"/><rect x="34" y="22" width="52" height="58" rx="6" fill="#cfe9f5"/><path d="M34 42h52M77 28v8M77 48v13"/><path d="M46 53c1 4 6 4 7 0M61 53c1 4 6 4 7 0M50 70c4-5 10-5 14 0" stroke-width="3"/>','6 0 108 84'),
 kitty:''
};
const FLAV=['#ff9bb0','#b7e08a','#7cc7e8','#ffd34d','#8a5638','#fff3cf'];
