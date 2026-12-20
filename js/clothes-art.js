// Detailed flat-lay drawings of clothes, in the item's own color.
// Used when a piece has no photo (and for the outfit board).

// What kind of piece it is, per category. [id, label]
export const KINDS = {
  top: [['tee', 'T-shirt'], ['longsleeve', 'Long sleeve'], ['hoodie', 'Hoodie'], ['sweater', 'Sweater'], ['buttonup', 'Button-up'], ['polo', 'Polo'], ['tank', 'Tank top'], ['jersey', 'Jersey']],
  bottom: [['jeans', 'Jeans'], ['joggers', 'Joggers'], ['sweats', 'Sweatpants'], ['chinos', 'Chinos'], ['cargo', 'Cargo pants'], ['shorts', 'Shorts']],
  shoes: [['sneakers', 'Sneakers'], ['hightops', 'High-tops'], ['boots', 'Boots'], ['slides', 'Slides'], ['dress', 'Dress shoes']],
  outer: [['jacket', 'Jacket'], ['zip', 'Zip hoodie'], ['puffer', 'Puffer'], ['denimjacket', 'Denim jacket'], ['coat', 'Coat'], ['vest', 'Vest']],
  accessory: [['cap', 'Cap'], ['beanie', 'Beanie'], ['watch', 'Watch'], ['chain', 'Chain'], ['bag', 'Backpack'], ['glasses', 'Sunglasses']],
};

// Guess the kind from the item's name when it wasn't picked.
const GUESS = {
  top: [[/hood/, 'hoodie'], [/sweater|sweatshirt|crew ?neck|jumper|cardigan|knit/, 'sweater'], [/flannel|button|dress shirt|oxford|shirt jacket/, 'buttonup'],
    [/polo/, 'polo'], [/tank|sleeveless|singlet/, 'tank'], [/jersey/, 'jersey'], [/long ?sleeve|thermal/, 'longsleeve']],
  bottom: [[/jean|denim/, 'jeans'], [/jogger/, 'joggers'], [/sweat|track/, 'sweats'], [/chino|khaki|slack|trouser|dress pant/, 'chinos'], [/cargo/, 'cargo'], [/short/, 'shorts']],
  shoes: [[/boot/, 'boots'], [/slide|sandal|flip/, 'slides'], [/high|hi-?top/, 'hightops'], [/dress|loafer|oxford/, 'dress']],
  outer: [[/puffer|down|parka/, 'puffer'], [/denim|jean/, 'denimjacket'], [/coat|trench/, 'coat'], [/vest|gilet/, 'vest'], [/hood|zip/, 'zip']],
  accessory: [[/beanie|toque/, 'beanie'], [/cap|hat/, 'cap'], [/watch/, 'watch'], [/chain|necklace/, 'chain'], [/bag|backpack/, 'bag'], [/glasses|shades/, 'glasses']],
};
export function kindOf(item) {
  const list = KINDS[item.category] || KINDS.top;
  if (item.kind && list.some(([k]) => k === item.kind)) return item.kind;
  const name = (item.name || '').toLowerCase();
  for (const [re, k] of GUESS[item.category] || []) if (re.test(name)) return k;
  if (item.category === 'bottom') return item.color === 'denim' ? 'jeans' : 'joggers';
  return list[0][0];
}

// ---------- Colors ----------
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(hex, amt) {
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${rgb(hex).map(f).join(',')})`;
}
function palette(colorKey, hex, id) {
  const pattern = colorKey === 'pattern';
  const c = pattern ? '#b8322c' : /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#8e8e93';
  const [r, g, b] = rgb(c);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const dark = lum < 0.22, light = lum > 0.85;
  return {
    id, c, lum, dark,
    f: pattern ? `url(#${id}p)` : c, // main fill
    d: dark ? shade(c, 0.13) : shade(c, light ? -0.1 : -0.2), // ribbing, panels
    dd: shade(c, dark ? -0.5 : light ? -0.3 : -0.42), // openings, deep shadow
    l: shade(c, dark ? 0.28 : 0.3), // highlights
    o: dark ? shade(c, 0.34) : shade(c, light ? -0.32 : -0.48), // outline
    st: dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.28)', // stitching
    denim: colorKey === 'denim',
  };
}

// ---------- Drawing helpers ----------
const piece = (d, P, fill = P.f) => `<path d="${d}" fill="${fill}" stroke="${P.o}" stroke-width="1.3" stroke-linejoin="round"/><path d="${d}" fill="url(#${P.id}s)"/>${P.denim ? `<path d="${d}" fill="url(#${P.id}t)"/>` : ''}`;
const flat = (d, fill, P, sw = 1.1) => `<path d="${d}" fill="${fill}" stroke="${P.o}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const line = (d, col, w = 1.2, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const stitch = (d, P, col = P.st) => line(d, col, 0.8, 'stroke-dasharray="1.8 1.5"');
const dot = (x, y, r, fill, stroke = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="0.6"/>`;
const ribs = (x1, x2, y1, y2, gap, col) => { let s = ''; for (let x = x1; x <= x2; x += gap) s += `M${x} ${y1}L${x} ${y2}`; return line(s, col, 0.6, 'opacity="0.55"'); };
const GOLD = '#d4a94e', METAL = '#c9ccd3', DENIM_STITCH = '#e0a650';

// ---------- Tops ----------
const TEE = 'M31 17 L41 12 Q50 19 59 12 L69 17 L89 31 L80 45 L70 39 L70 88 Q50 91 30 88 L30 39 L20 45 L11 31 Z';
const LONG = 'M31 17 L41 12 Q50 19 59 12 L69 17 Q80 22 84 34 L93 78 L83 81 L72 44 L71 88 Q50 91 29 88 L28 44 L17 81 L7 78 L16 34 Q20 22 31 17 Z';
const cuffs = (P) => flat('M91.6 71.5 L93 78 L83 81 L81.4 75 Z', P.d, P) + flat('M8.4 71.5 L7 78 L17 81 L18.6 75 Z', P.d, P);
const hemBand = (P) => flat('M29.2 82 Q50 85 70.8 82 L71 88 Q50 91 29 88 Z', P.d, P) + ribs(32, 68, 83.5, 88.5, 2.5, P.dd);
const folds = (P) => line('M38 48 Q41 64 37 80 M63 52 Q60 66 64 79', P.dd, 1, 'opacity="0.35"');

function teeArt(P) {
  return piece(TEE, P) + line('M41 12 Q50 22 59 12', P.d, 3.4) + line('M41 12 Q50 22 59 12', P.o, 0.8)
    + stitch('M86.4 29.4 L77.4 43.2 M13.6 29.4 L22.6 43.2 M31 84.6 Q50 87.6 69 84.6', P) + folds(P);
}
function longArt(P) {
  return piece(LONG, P) + cuffs(P) + line('M41 12 Q50 22 59 12', P.d, 3.4) + line('M41 12 Q50 22 59 12', P.o, 0.8)
    + stitch('M30 84.6 Q50 87.6 70 84.6', P) + folds(P);
}
function hoodieArt(P, zip) {
  let s = flat('M35 17 Q33 1 50 1 Q67 1 65 17 Q50 27 35 17 Z', P.d, P) + flat('M40 15 Q40 5.5 50 5.5 Q60 5.5 60 15 Q50 22 40 15 Z', P.dd, P, 0.6);
  s += piece(LONG, P) + cuffs(P) + hemBand(P);
  s += line('M37 15 Q43 29 50 31 Q57 29 63 15', P.d, 3.2) + line('M37 15 Q43 29 50 31 Q57 29 63 15', P.o, 0.7);
  if (zip) {
    s += line('M50 31 L50 88', P.dd, 2.4) + line('M50 31 L50 88', METAL, 1.2, 'stroke-dasharray="0.8 0.8"') + `<rect x="48.6" y="32" width="2.8" height="5" rx="1" fill="${METAL}" stroke="${P.o}" stroke-width="0.4"/>`;
    s += line('M36 62 Q38 72 37 80 M64 62 Q62 72 63 80', P.dd, 1.8);
  } else {
    s += piece('M35 60 L65 60 L69 81 L31 81 Z', P) + line('M35 60 L31 81 M65 60 L69 81', P.dd, 2) + stitch('M36 62.4 L64 62.4', P);
    s += line('M45 25 L43.5 45 M55 25 L56.5 45', '#eceef2', 1.2) + `<rect x="42.4" y="44" width="2.2" height="4" rx="0.8" fill="${METAL}"/><rect x="55.4" y="44" width="2.2" height="4" rx="0.8" fill="${METAL}"/>`;
  }
  return s;
}
function sweaterArt(P) {
  let cable = '';
  for (const x of [40, 50, 60]) { cable += `M${x} 26`; for (let y = 26; y < 80; y += 5) cable += ` l2.2 2.5 l-2.2 2.5`; }
  return piece(LONG, P) + cuffs(P) + hemBand(P) + line(cable, P.dd, 1, 'opacity="0.45"')
    + flat('M41 12 Q50 19 59 12 L60.5 15 Q50 24 39.5 15 Z', P.d, P) + ribs(42, 58, 13.5, 18, 2, P.dd);
}
function buttonupArt(P) {
  let s = piece(LONG, P);
  s += flat('M91.6 71.5 L93 78 L83 81 L81.4 75 Z', P.f, P) + flat('M8.4 71.5 L7 78 L17 81 L18.6 75 Z', P.f, P) + dot(86, 77.4, 0.9, '#eee') + dot(14, 77.4, 0.9, '#eee');
  s += line('M50 20 L50 89', P.o, 0.9) + stitch('M53 22 L53 89', P);
  for (const y of [30, 42, 54, 66, 78]) s += dot(51.5, y, 1.3, '#f2f2f2', P.o);
  s += flat('M33 32 L43 32 L43 43 L38 45 L33 43 Z', P.f, P, 0.9);
  s += flat('M41 12 L50 21 L44.5 27 L37 16 Z', P.f, P) + flat('M59 12 L50 21 L55.5 27 L63 16 Z', P.f, P) + dot(50, 21.5, 1.2, '#f2f2f2', P.o);
  return s + folds(P);
}
function poloArt(P) {
  return piece(TEE, P) + flat('M47.5 18 L52.5 18 L52.5 36 L47.5 36 Z', P.d, P, 0.8) + dot(50, 26, 1.1, '#f2f2f2', P.o) + dot(50, 32, 1.1, '#f2f2f2', P.o)
    + flat('M41 12 L50 19 L45.5 25.5 L37 17 Z', P.d, P) + flat('M59 12 L50 19 L54.5 25.5 L63 17 Z', P.d, P)
    + flat('M86.4 29.4 L89 31 L80 45 L77.4 43.2 Z', P.d, P, 0.8) + flat('M13.6 29.4 L11 31 L20 45 L22.6 43.2 Z', P.d, P, 0.8)
    + stitch('M31 84.6 Q50 87.6 69 84.6', P) + folds(P);
}
function tankArt(P) {
  const d = 'M36 9 L42 9 Q50 27 58 9 L64 9 Q64 28 72 34 L72 88 Q50 91 28 88 L28 34 Q36 28 36 9 Z';
  return piece(d, P) + line('M36 9 Q36 28 28 34 M64 9 Q64 28 72 34 M42 9 Q50 27 58 9', P.d, 2.4) + stitch('M29 84.6 Q50 87.6 71 84.6', P) + folds(P);
}
function jerseyArt(P) {
  const k = P.lum > 0.6 ? '#1c2340' : '#f4f4f4';
  return piece(TEE, P) + `<path d="M30 39 L30 88 L35 88.6 L35 39 Z M70 39 L70 88 L65 88.6 L65 39 Z" fill="${k}" opacity="0.85"/>`
    + line('M41 12 L50 25 L59 12', k, 3) + line('M86.4 29.4 L77.4 43.2 M13.6 29.4 L22.6 43.2', k, 2.4)
    + `<text x="50" y="68" text-anchor="middle" font-size="27" font-weight="900" font-family="system-ui, sans-serif" fill="${k}" stroke="${P.o}" stroke-width="0.8" paint-order="stroke">23</text>`;
}

// ---------- Bottoms ----------
const PANTS = 'M27 8 L73 8 L75 20 L80 94 L58 94 L51 36 L49 36 L42 94 L20 94 L25 20 Z';
const waistband = (P) => flat('M27 8 L73 8 L73.5 14 L26.5 14 Z', P.d, P);
const loops = (P) => [30, 41, 59, 70].map((x) => `<rect x="${x - 1}" y="7" width="2" height="8" rx="0.6" fill="${P.f}" stroke="${P.o}" stroke-width="0.5"/>`).join('');
function jeansArt(P, kind) {
  const den = kind === 'jeans' || P.denim, sc = den ? DENIM_STITCH : P.st;
  let s = piece(PANTS, P) + waistband(P) + loops(P) + dot(50, 11, 1.6, den ? GOLD : '#d7d9de', P.o);
  s += line('M28 14 Q37 16 39 26', P.o, 1) + line('M72 14 Q63 16 61 26', P.o, 1) + stitch('M28 16.5 Q35.5 18 37 26.5 M72 16.5 Q64.5 18 63 26.5', P, sc);
  s += stitch('M47 14 L47 29 Q47.5 33 51 35', P, sc) + stitch('M21 90.5 L41.6 90.5 M58.4 90.5 L79 90.5', P, sc);
  if (kind === 'chinos') s += line('M33 16 L31 92 M67 16 L69 92', P.dd, 0.9, 'opacity="0.5"');
  if (den) s += `<ellipse cx="32" cy="60" rx="5" ry="10" fill="#fff" opacity="0.13"/><ellipse cx="68" cy="60" rx="5" ry="10" fill="#fff" opacity="0.13"/>` + line('M45 39 l-6 -1.2 M45 42 l-5 0 M55 39 l6 -1.2 M55 42 l5 0', '#fff', 0.9, 'opacity="0.3"');
  if (kind === 'cargo') {
    s += flat('M21 46 L33 45 L33.6 64 L21.6 65 Z', P.f, P) + flat('M20.8 44 L33.2 43 L33.4 49 L21 50 Z', P.d, P, 0.9);
    s += flat('M79 46 L67 45 L66.4 64 L78.4 65 Z', P.f, P) + flat('M79.2 44 L66.8 43 L66.6 49 L79 50 Z', P.d, P, 0.9);
    s += dot(27.2, 47.5, 0.9, P.dd) + dot(72.8, 47.5, 0.9, P.dd);
  }
  return s;
}
function joggersArt(P, kind) {
  const jog = kind === 'joggers';
  const d = jog
    ? 'M27 8 L73 8 L75 20 L77.5 80 L73 86 L73 94 L58 94 L57.5 86 L51 36 L49 36 L42.5 86 L42 94 L27 94 L27 86 L22.5 80 L25 20 Z'
    : 'M27 8 L73 8 L75 20 L79 94 L58 94 L51 36 L49 36 L42 94 L21 94 L25 20 Z';
  let s = piece(d, P) + flat('M27 8 L73 8 L73.8 17 L26.2 17 Z', P.d, P) + line('M28 10.5 Q31 11.5 34 10.5 T40 10.5 T46 10.5 T52 10.5 T58 10.5 T64 10.5 T70 10.5', P.dd, 0.6, 'opacity="0.6"');
  s += line('M47 17 L45 30 M53 17 L55 30', '#eceef2', 1.1) + dot(45, 30.5, 1, METAL) + dot(55, 30.5, 1, METAL);
  s += line('M27.5 19 L31 34 M72.5 19 L69 34', P.dd, 1.5);
  if (jog) s += flat('M27 86 L42.5 86 L42 94 L27 94 Z', P.d, P) + flat('M73 86 L57.5 86 L58 94 L73 94 Z', P.d, P) + ribs(28.5, 41, 86.5, 93.5, 2, P.dd) + ribs(59, 72, 86.5, 93.5, 2, P.dd);
  else s += stitch('M22 90.5 L41.6 90.5 M58.4 90.5 L78 90.5', P);
  s += line('M31 54 q4 2 8 0 M31 64 q4 2 8 0 M61 54 q4 2 8 0 M61 64 q4 2 8 0', P.dd, 0.9, 'opacity="0.4"');
  return s;
}
function shortsArt(P) {
  const sc = P.denim ? DENIM_STITCH : P.st;
  return piece('M27 8 L73 8 L75 20 L79 62 L56 64 L51 36 L49 36 L44 64 L21 62 L25 20 Z', P) + waistband(P) + loops(P) + dot(50, 11, 1.5, P.denim ? GOLD : '#d7d9de', P.o)
    + line('M28 14 Q37 16 39 26 M72 14 Q63 16 61 26', P.o, 1) + stitch('M47 14 L47 29 Q47.5 33 51 35', P, sc)
    + stitch('M21.6 58.5 L44 60.4 M78.4 58.5 L56 60.4', P, sc);
}

// ---------- Shoes (a pair, side view) ----------
function shoe(kind, P, back) {
  const sole = kind === 'boots' ? '#3a2a20' : kind === 'dress' ? '#2a1d16' : '#f1f1f1';
  const soleLine = kind === 'boots' || kind === 'dress' ? '#1a120d' : '#b9bcc4';
  const up = P.f, panel = back ? P.dd : P.d;
  let s = '';
  if (kind === 'slides') {
    s += flat('M4 40 L94 40 Q97 46 92 49 L8 49 Q2 46 4 40 Z', P.d, P) + line('M6 44 L94 44', P.dd, 0.8);
    s += piece('M26 41 Q30 17 54 17 Q75 17 80 41 Z', P, up) + `<rect x="44" y="25" width="16" height="6" rx="2" fill="${P.l}" opacity="0.6"/>`;
    return s;
  }
  const upper = {
    sneakers: 'M6 40 Q5 26 14 22 L30 20 Q38 8 50 10 L62 12 Q70 22 82 28 Q94 32 94 40 Z',
    hightops: 'M6 40 Q4 20 8 5 L28 3 Q34 10 44 12 L62 14 Q70 22 82 28 Q94 32 94 40 Z',
    boots: 'M6 40 Q4 20 9 2 L32 1 Q34 12 42 16 L62 17 Q74 22 84 28 Q95 33 94 40 Z',
    dress: 'M6 40 Q4 28 14 26 L36 24 Q46 20 56 22 Q72 26 86 32 Q96 36 94 40 Z',
  }[kind];
  s += flat(kind === 'boots' ? 'M3 39 L95 39 Q99 46 94 51 L7 51 Q1 46 3 39 Z' : 'M4 40 L94 40 Q98 45 92 49 L8 49 Q2 45 4 40 Z', sole, P, 0.9);
  s += line(kind === 'boots' ? 'M5 47 L95 47 M10 51 l0 -3 M20 51 l0 -3 M30 51 l0 -3 M40 51 l0 -3 M50 51 l0 -3 M60 51 l0 -3 M70 51 l0 -3 M80 51 l0 -3 M90 51 l0 -3' : 'M6 46 L94 46', soleLine, 0.9);
  s += piece(upper, P, up);
  if (kind === 'sneakers' || kind === 'hightops') {
    s += flat('M72 24 Q86 28 94 37 L94 40 L79 40 Q77 31 72 24 Z', panel, P, 0.8);
    s += flat(kind === 'hightops' ? 'M6 40 Q4 22 8 8 L16 8 Q14 26 22 40 Z' : 'M6 40 Q5 26 14 22 L22 21 Q20 31 25 40 Z', panel, P, 0.8);
    s += flat('M30 37 Q40 27 60 27 Q70 28 76 36 Q60 33 44 38 Z', panel, P, 0.7);
    s += stitch('M8 38 L92 38', P);
    if (kind === 'hightops') s += dot(13, 22, 4, '#f4f4f4', P.o) + dot(13, 22, 1.6, P.d);
  }
  if (kind === 'boots') s += flat('M9 2 L32 1 L32 6 L9 7 Z', P.d, P, 0.8) + stitch('M8 38 L93 38 M62 18 Q72 22 82 29', P) + `<rect x="5" y="2" width="4" height="7" rx="1.5" fill="${P.d}" stroke="${P.o}" stroke-width="0.6"/>`;
  if (kind === 'dress') s += line('M58 23 Q66 26 66 36', P.o, 0.8) + stitch('M8 38 L92 38', P) + flat('M6 40 L6 34 L22 34 L22 40 Z', P.dd, P, 0.6);
  // Laces
  const [x1, y1, x2, y2, n] = { sneakers: [38, 13, 62, 22, 5], hightops: [30, 5, 62, 18, 7], boots: [33, 3, 60, 18, 7], dress: [40, 23, 54, 24, 3] }[kind];
  const lace = kind === 'boots' ? '#d9b37a' : kind === 'dress' ? '#111' : P.lum > 0.75 ? '#8d93a0' : '#f6f6f6';
  if (kind === 'sneakers') s += line('M15 22.5 Q27 17 40 11.5', P.dd, 2.6);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    s += line(`M${x - 2} ${y - 1.6} L${x + 2} ${y + 1.6} M${x - 2} ${y + 1.6} L${x + 2} ${y - 1.6}`, lace, 1.3);
  }
  if (kind === 'sneakers') s += flat('M41 11 Q45 2 54 5 L58 11 Z', P.l, P, 0.8);
  return s;
}
// Slides read best from above: two footbeds with a strap across each.
function slidesArt(P) {
  let s = '';
  for (const [x, flip] of [[16, false], [54, true]]) {
    const g = flip ? `transform="translate(${2 * x + 30} 0) scale(-1 1)"` : '';
    s += `<g ${g}>`;
    s += flat(`M${x + 15} 6 Q${x + 31} 6 ${x + 31} 30 L${x + 28} 80 Q${x + 27} 94 ${x + 14} 94 Q${x + 2} 94 ${x + 2} 80 L${x - 1} 30 Q${x - 1} 6 ${x + 15} 6 Z`, P.d, P);
    s += `<path d="M${x + 15} 11 Q${x + 26} 11 ${x + 26} 30 L${x + 24} 78 Q${x + 23} 88 ${x + 14} 88 Q${x + 6} 88 ${x + 6} 78 L${x + 4} 30 Q${x + 4} 11 ${x + 15} 11 Z" fill="${P.dd}" opacity="0.35"/>`;
    s += piece(`M${x - 3} 26 Q${x + 15} 20 ${x + 33} 26 L${x + 32} 50 Q${x + 15} 45 ${x - 2} 50 Z`, P);
    s += `<rect x="${x + 7}" y="31" width="16" height="7" rx="2" fill="${P.l}" opacity="0.55"/>`;
    s += '</g>';
  }
  return s;
}
function shoesArt(P, kind) {
  if (kind === 'slides') return slidesArt(P);
  // Back shoe sits up and to the right, partly hidden, like a pair set down side by side.
  const tall = kind === 'boots' || kind === 'hightops';
  return `<g transform="translate(17 ${tall ? 16 : 22}) scale(0.82)" style="filter: brightness(0.8)">${shoe(kind, P, true)}</g><g transform="translate(0 ${tall ? 36 : 38})">${shoe(kind, P, false)}</g>`;
}

// ---------- Jackets ----------
function jacketArt(P) {
  return piece(LONG, P) + cuffs(P) + hemBand(P)
    + flat('M40 12 Q50 21 60 12 L62.5 16 Q50 27 37.5 16 Z', P.d, P) + ribs(41, 59, 15, 21, 2, P.dd)
    + line('M50 22 L50 88', P.dd, 2.4) + line('M50 22 L50 88', METAL, 1.2, 'stroke-dasharray="0.8 0.8"')
    + `<rect x="48.6" y="23" width="2.8" height="5.5" rx="1" fill="${METAL}" stroke="${P.o}" stroke-width="0.4"/>`
    + line('M35 58 L38.5 72 M65 58 L61.5 72', P.dd, 2) + flat('M17 42 L24 40 L25.5 47 L18.5 49 Z', P.d, P, 0.7) + folds(P);
}
function pufferArt(P, vest) {
  const body = vest ? 'M35 8 L65 8 L66.5 14 Q66 27 74 32 L74 88 Q50 91 26 88 L26 32 Q34 27 33.5 14 Z' : LONG;
  let s = piece(body, P);
  let q = '';
  for (let y = 30; y < 88; y += 10) q += `M${vest ? 26.5 : 29} ${y} Q50 ${y + 3.5} ${vest ? 73.5 : 71} ${y}`;
  if (!vest) for (let y = 40; y < 78; y += 10) q += `M${22 - (y - 40) * 0.13} ${y + 2} l-${8 - (y - 40) * 0.04} 3 M${78 + (y - 40) * 0.13} ${y + 2} l${8 - (y - 40) * 0.04} 3`;
  s += line(q, P.dd, 1.4, 'opacity="0.75"');
  let shine = '';
  for (let y = 25; y < 85; y += 10) shine += `M36 ${y} Q46 ${y + 2} 44 ${y}`;
  s += line(shine, '#fff', 1.6, 'opacity="0.16"');
  s += flat('M38 3 L62 3 L62.5 15 Q50 21 37.5 15 Z', P.f, P) + line('M38 9 Q50 12 62 9', P.dd, 1, 'opacity="0.6"');
  s += line('M50 3 L50 88', P.dd, 2.2) + line('M50 3 L50 88', METAL, 1.1, 'stroke-dasharray="0.8 0.8"');
  if (!vest) s += cuffs(P);
  return s;
}
function denimJacketArt(P) {
  const sc = DENIM_STITCH;
  let s = piece(LONG, P);
  s += flat('M91.6 71.5 L93 78 L83 81 L81.4 75 Z', P.f, P) + flat('M8.4 71.5 L7 78 L17 81 L18.6 75 Z', P.f, P);
  s += flat('M29.2 80 Q50 83 70.8 80 L71 88 Q50 91 29 88 Z', P.f, P) + stitch('M30 82.4 Q50 85.4 70 82.4', P, sc);
  s += stitch('M29 30 Q40 34 49 33 M71 30 Q60 34 51 33', P, sc);
  s += flat('M33 36 L45 36 L45 41 L39 43 L33 41 Z', P.f, P, 0.9) + flat('M55 36 L67 36 L67 41 L61 43 L55 41 Z', P.f, P, 0.9);
  s += dot(39, 39.5, 1, GOLD) + dot(61, 39.5, 1, GOLD) + stitch('M36 44 L36 80 M64 44 L64 80', P, sc);
  s += line('M50 20 L50 89', P.o, 0.9);
  for (const y of [28, 40, 52, 64, 76, 85]) s += dot(51.6, y, 1.3, GOLD, P.o);
  s += flat('M40 11 L50 21 L43 29 L34 16 Z', P.f, P) + flat('M60 11 L50 21 L57 29 L66 16 Z', P.f, P);
  return s;
}
function coatArt(P) {
  const d = 'M31 15 L41 10 Q50 16 59 10 L69 15 Q80 20 84 32 L92 80 L82 83 L72 44 L73 97 L27 97 L28 44 L18 83 L8 80 L16 32 Q20 20 31 15 Z';
  let s = piece(d, P);
  s += flat('M41 10 L50 42 L45 44 L35 22 L38 14 Z', P.d, P) + flat('M59 10 L50 42 L55 44 L65 22 L62 14 Z', P.d, P);
  s += line('M50 42 L50 97', P.o, 0.9);
  for (const y of [50, 62, 74]) s += dot(45, y, 1.5, P.dd, P.o) + dot(55, y, 1.5, P.dd, P.o);
  s += flat('M31 70 L43 70 L43 74 L31 74 Z', P.d, P, 0.8) + flat('M57 70 L69 70 L69 74 L57 74 Z', P.d, P, 0.8);
  s += line('M36 82 Q38 90 36 96 M64 82 Q62 90 64 96', P.dd, 0.9, 'opacity="0.35"');
  return s;
}

// ---------- Extras ----------
function capArt(P) {
  return piece('M18 60 Q18 22 50 20 Q80 22 82 57 Z', P) + line('M50 20 Q45 40 43 58 M50 20 Q62 38 65 57', P.o, 0.9)
    + stitch('M24 50 Q25 30 46 25 M76 48 Q74 31 55 25', P) + dot(50, 20, 3, P.d, P.o) + dot(33, 38, 1, P.dd) + dot(68, 37, 1, P.dd)
    + flat('M14 58 Q50 49 85 55 Q94 65 81 71 Q50 77 20 70 Q7 65 14 58 Z', P.d, P) + stitch('M20 62 Q50 56 80 60 M22 66 Q50 61 79 65', P);
}
function beanieArt(P) {
  let s = piece('M20 66 Q18 26 50 24 Q82 26 80 66 Z', P);
  s += line('M30 34 L28 62 M40 28 L39 62 M50 26 L50 62 M60 28 L61 62 M70 34 L72 62', P.dd, 0.8, 'opacity="0.45"');
  s += flat('M16 60 L84 60 L84 82 Q50 86 16 82 Z', P.d, P) + ribs(19, 81, 61.5, 82, 3, P.dd);
  s += dot(50, 19, 9, P.l, P.o) + line('M44 15 l4 3 M50 12 l1 5 M55 15 l-3 4 M45 22 l4 -2 M55 23 l-4 -3', P.d, 0.9);
  return s;
}
function watchArt(P) {
  let s = flat('M41 4 L59 4 L59 36 L41 36 Z', P.f, P) + flat('M41 64 L59 64 L59 96 L41 96 Z', P.f, P);
  for (const y of [72, 78, 84, 90]) s += dot(50, y, 1, P.dd);
  s += dot(50, 50, 19, METAL, '#7d828c') + dot(50, 50, 15, '#13151c', '#7d828c') + `<rect x="68" y="47" width="4" height="6" rx="1" fill="${METAL}"/>`;
  for (let a = 0; a < 12; a++) { const r = (a * Math.PI) / 6; s += line(`M${50 + Math.sin(r) * 12} ${50 - Math.cos(r) * 12} L${50 + Math.sin(r) * 13.6} ${50 - Math.cos(r) * 13.6}`, '#cfd3da', 1); }
  return s + line('M50 50 L50 40 M50 50 L57 53', '#fff', 1.4) + dot(50, 50, 1.3, '#ff4d5e');
}
function chainArt(P, kind, colorKey) {
  const metal = ['yellow', 'orange', 'beige', 'brown'].includes(colorKey) ? GOLD : METAL;
  let s = '';
  for (let a = 0; a < 360; a += 12) {
    const r = (a * Math.PI) / 180, x = 50 + Math.sin(r) * 32, y = 46 - Math.cos(r) * 30 + (Math.cos(r) < 0 ? -Math.cos(r) * 8 : 0);
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.4" ry="2" transform="rotate(${a + 90} ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" stroke="${metal}" stroke-width="1.6"/>`;
  }
  return s + `<path d="M50 82 L56 88 L50 96 L44 88 Z" fill="${metal}" stroke="#6b5a2e" stroke-width="0.7"/>`;
}
function bagArt(P) {
  return line('M38 14 Q38 3 50 3 Q62 3 62 14', P.d, 3.2) + flat('M22 30 L18 80 L24 82 Z', P.dd, P, 0.8)
    + piece('M26 24 Q26 12 38 12 L62 12 Q74 12 74 24 L76 88 Q76 95 69 95 L31 95 Q24 95 24 88 Z', P)
    + line('M30 28 Q50 18 70 28', P.dd, 1.6) + dot(66, 25, 1.4, METAL)
    + piece('M32 56 Q32 50 38 50 L62 50 Q68 50 68 56 L68 84 Q68 89 63 89 L37 89 Q32 89 32 84 Z', P, P.d)
    + line('M34 56 Q50 52 66 56', P.dd, 1.4) + `<rect x="61" y="53" width="3" height="6" rx="1" fill="${METAL}"/>` + stitch('M35 60 L65 60', P);
}
function glassesArt(P) {
  const fc = P.dark ? P.l : P.f; // frame color (lighter when black so it shows)
  const lens = (cx) => `<path d="M${cx - 17} 42 Q${cx - 17} 36 ${cx - 10} 36 L${cx + 10} 36 Q${cx + 17} 36 ${cx + 16} 44 L${cx + 13} 56 Q${cx + 11} 62 ${cx + 4} 62 L${cx - 6} 62 Q${cx - 14} 62 ${cx - 16} 54 Z"`;
  return `${lens(28)} fill="url(#${P.id}g)" stroke="${fc}" stroke-width="3.2"/>${lens(72)} fill="url(#${P.id}g)" stroke="${fc}" stroke-width="3.2"/>`
    + line('M45 41 Q50 37 55 41', fc, 3) + line('M11 40 L3 36 M89 40 L97 36', fc, 3)
    + line('M18 42 L26 52 M62 42 L70 52', '#fff', 1.6, 'opacity="0.35"');
}

const DRAW = {
  tee: teeArt, longsleeve: longArt, hoodie: (P) => hoodieArt(P, false), sweater: sweaterArt, buttonup: buttonupArt, polo: poloArt, tank: tankArt, jersey: jerseyArt,
  jeans: jeansArt, chinos: jeansArt, cargo: jeansArt, joggers: joggersArt, sweats: joggersArt, shorts: shortsArt,
  sneakers: shoesArt, hightops: shoesArt, boots: shoesArt, slides: shoesArt, dress: shoesArt,
  jacket: jacketArt, zip: (P) => hoodieArt(P, true), puffer: (P) => pufferArt(P, false), vest: (P) => pufferArt(P, true), denimjacket: denimJacketArt, coat: coatArt,
  cap: capArt, beanie: beanieArt, watch: watchArt, chain: chainArt, bag: bagArt, glasses: glassesArt,
};

let n = 0;
// SVG markup for a piece of clothing. hex = the item's color.
export function clothingSVG(kind, colorKey, hex) {
  const id = `ca${++n}`;
  const P = palette(colorKey, hex, id);
  const draw = DRAW[kind] || teeArt;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="cloth-svg">
    <defs>
      <linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="0.3"><stop offset="0" stop-color="#fff" stop-opacity="0.13"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/></linearGradient>
      <linearGradient id="${id}g" x1="0" x2="0.6" y1="0" y2="1"><stop offset="0" stop-color="#3b4256"/><stop offset="1" stop-color="#07080c"/></linearGradient>
      <pattern id="${id}t" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="0.8" height="2.4" fill="#fff" opacity="0.13"/></pattern>
      <pattern id="${id}p" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#b8322c"/><rect y="4" width="14" height="5" fill="#1d2440" opacity="0.6"/><rect x="4" width="5" height="14" fill="#1d2440" opacity="0.6"/><rect y="11" width="14" height="0.8" fill="#f1d9a8" opacity="0.7"/><rect x="11" width="0.8" height="14" fill="#f1d9a8" opacity="0.7"/></pattern>
    </defs>
    ${draw(P, kind, colorKey)}
  </svg>`;
}
