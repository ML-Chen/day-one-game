const svg=(b,vb='0 0 64 64')=>`<svg viewBox="${vb}" fill="none" stroke="#33214f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const W2='<path d="M6 54c5-5 9-5 13 0 4 5 9 5 13 0 4-5 9-5 13 0 4 5 8 5 13 0" stroke="#2f9fd0" stroke-width="5"/>';
const I={
 play:svg('<path d="M20 12 52 32 20 52Z" fill="#fff"/>'),
 check:svg('<path d="M12 34 26 48 53 17" stroke-width="13"/><path d="M12 34 26 48 53 17" stroke="#fff" stroke-width="6"/>'),
 again:svg('<path d="M50 20A22 22 0 1 0 54 36" stroke-width="7"/><path d="M53 8v14H39" stroke-width="7"/>'),
 watch:svg('<circle cx="32" cy="36" r="22" fill="#fff"/><path d="M27 6h10M32 6v8M50 17l4-4M32 36V23"/><path d="M32 36h9" stroke="#ff6b57"/>'),
 coin:svg('<circle cx="32" cy="32" r="24" fill="#ffc62e"/><path d="M39 24c-3-4-14-4-14 2 0 7 15 4 15 11 0 6-12 7-16 2M32 17v30"/>'),
 // wishes
 cup:svg('<path d="M18 9h28v14c0 20-28 20-28 0Z" fill="#ffc62e"/><path d="M18 13H7c0 13 5 17 13 17M46 13h11c0 13-5 17-13 17M32 38v9M21 56c0-12 22-12 22 0Z"/>'),
 best:svg('<circle cx="29" cy="37" r="20" fill="#fff"/><path d="M29 37V24M24 9h10M29 9v8"/><path d="M29 37h8" stroke="#ff6b57"/><path d="M51 10v26M43 28l8 9 8-9" stroke="#1fa79a" stroke-width="6"/>'),
 pals:svg('<circle cx="21" cy="24" r="12" fill="#5cc54a"/><circle cx="45" cy="28" r="10" fill="#ff8a3c"/><path d="M17 25h.1M25 25h.1M42 28h.1M49 28h.1" stroke-width="4.400"/><path d="M17 30c2 3 6 3 8 0M42 32c2 2 5 2 7 0" stroke-width="2.600"/><path d="M4 57c1-22 27-22 30-6 4-12 25-12 26 6Z" fill="#ffd34d"/>'),
 horn:svg('<path d="M8 27h11l25-15v40L19 37H8Z" fill="#ff6b57"/><path d="M14 37l4 17h8l-4-16" fill="#fff"/><path d="M51 22c4 6 4 14 0 20M57 15c7 10 7 24 0 34"/>'),
 block:svg('<path d="M14 44h36l5 14H9Z" fill="#fff"/><path d="M9 44 46 33l9 3-3 8Z" fill="#4fa8e0"/><circle cx="34" cy="9" r="6" fill="#ff8a3c"/><path d="M33 17 23 27l12 10M24 26l19 1" stroke-width="5"/>'),
 // practices
 bubbles:svg('<circle cx="21" cy="26" r="15" fill="#f0c39a"/><path d="M6 24c0-22 30-22 30 0-10-5-20-5-30 0Z" fill="#ff8a3c"/><path d="M26 28h.1" stroke-width="5"/><path d="M29 35l5 1"/><circle cx="43" cy="37" r="5" fill="#dff5fb"/><circle cx="54" cy="27" r="4" fill="#dff5fb"/><circle cx="50" cy="13" r="6" fill="#dff5fb"/>'+W2),
 kick:svg('<rect x="33" y="17" width="26" height="15" rx="7" fill="#ffd34d" transform="rotate(8 46 24)"/><path d="M36 27C24 22 16 28 5 24M34 34c-10 4-18-1-28 4" stroke="#f0c39a" stroke-width="7"/><path d="M13 15 8 7M21 13V4M5 18 1 13" stroke="#2f9fd0" stroke-width="4"/>'+W2),
 pace:svg('<circle cx="32" cy="32" r="26" fill="#fff"/><path d="M32 12v5M32 47v5M12 32h5M47 32h5"/><path d="M18 36c0-15 24-15 24 0Z" fill="#5cc54a"/><path d="M42 34c2-8 9-5 7 1-1 2-4 2-7 1M22 37v5M37 37v5M27 28l4 4 4-4"/>'),
 tag:svg('<circle cx="32" cy="27" r="19" fill="#fff"/><path d="M32 8c-8 8-8 30 0 38M32 8c8 8 8 30 0 38M14 21c10 6 26 6 36 0" /><path d="M32 8c-8 8-8 30 0 38C8 45 8 9 32 8Z" fill="#ff6b57"/><path d="M32 8c8 8 8 30 0 38 24-1 24-37 0-38Z" fill="#ffd34d"/>'+W2),
 laps:svg('<path d="M12 18h34c14 0 14 16 0 16H18c-14 0-14 16 0 16h34" stroke="#2f9fd0" stroke-width="6"/><path d="M44 41l10 9-10 9" stroke="#2f9fd0" stroke-width="6"/><path d="M12 18h.1M24 18h.1M36 18h.1M42 34h.1M30 34h.1M18 34h.1M22 50h.1M34 50h.1" stroke="#33214f" stroke-width="5"/>'),
 // jobs for the fifth swimmer
 drum:svg('<path d="M9 26v20c0 13 46 13 46 0V26Z" fill="#ff6b57"/><ellipse cx="32" cy="26" rx="23" ry="9" fill="#fff6e4"/><path d="M10 34l12 20M22 35l11 21M33 35l11 19M55 34 44 54" stroke="#fff6e4" stroke-width="2.600"/><path d="M27 24 8 8M37 24 56 8" stroke-width="5"/>'),
 towel:svg('<path d="M12 10h30c8 0 8 12 0 12v34H12Z" fill="#7cc7e8"/><path d="M42 10c-7 0-7 12 0 12M12 46h30M12 40h30" /><path d="M18 56v4M27 56v4M36 56v4"/>'),
 mega:svg('<path d="M8 25h12l28-15v44L20 39H8Z" fill="#fff"/><path d="M14 39l5 18h9l-5-17" fill="#ff6b57"/><path d="M55 24c4 5 4 11 0 16"/>'),
 bolt:svg('<path d="M37 4 13 36h16l-5 24 27-35H35Z" fill="#fff"/>'),
 heart:svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#ff5f7a"/>'),
 grey:svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#e3dcec"/>'),
 eye:svg('<path d="M5 32c9-15 19-19 27-19s18 4 27 19c-9 15-19 19-27 19S14 47 5 32Z" fill="#fff"/><circle cx="32" cy="32" r="10" fill="#4fc3b4"/><circle cx="32" cy="32" r="3.500" fill="#33214f"/>'),
 ask:svg('<path d="M9 12h46v30H33L21 54V42H9Z" fill="#fff"/><path d="M26 23c0-7 12-7 12 0 0 5-6 4-6 9M32 37v.100" stroke-width="4.400"/>'),
 four:svg('<circle cx="17" cy="18" r="8" fill="#ff6b57"/><circle cx="47" cy="18" r="8" fill="#4fa8e0"/><circle cx="17" cy="44" r="8" fill="#ffd34d"/><circle cx="47" cy="44" r="8" fill="#5cc54a"/>'),
 whistle:svg('<path d="M6 20h30l22 0v10H43c6 22-28 30-33 8-2-7-1-12-4-18Z" fill="#ffc62e"/><circle cx="26" cy="38" r="7" fill="#fff"/><path d="M34 8v5M44 6l-3 8M24 6l3 8"/>')};
