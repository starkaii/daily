// Photo scanner. Recognizes gym equipment and clothing right on the phone.
// Uses a small image-recognition model (MobileNet). It downloads once
// (about 15 MB, Wi-Fi is best) and then is saved for offline use.
import { h, icon } from './ui.js';

const TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
const MN = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js';

let modelPromise = null;

function loadScript(src) {
  return new Promise((ok, fail) => {
    if (document.querySelector(`script[src="${src}"]`)) { ok(); return; }
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = ok;
    s.onerror = () => { s.remove(); fail(new Error('Could not download the scanner')); };
    document.head.append(s);
  });
}

export function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      await loadScript(TF);
      await loadScript(MN);
      const m = await window.mobilenet.load({ version: 2, alpha: 1.0 });
      loaded = true;
      return m;
    })().catch((e) => { modelPromise = null; throw e; });
  }
  return modelPromise;
}
let loaded = false;
export const modelReady = () => loaded;

// ---------- Images ----------
export function blobToImage(blob) {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('Bad image')); };
    img.src = url;
  });
}

// Square crop of an image as a 224px canvas (what the model wants).
function crop(img, x, y, size) {
  const c = document.createElement('canvas');
  c.width = c.height = 224;
  c.getContext('2d').drawImage(img, x, y, size, size, 0, 0, 224, 224);
  return c;
}

// The whole photo plus a few zoomed-in parts, so it can spot more than one thing.
function crops(img, many) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const s = Math.min(W, H);
  const out = [crop(img, (W - s) / 2, (H - s) / 2, s)];
  const s2 = Math.round(s * 0.62);
  out.push(crop(img, (W - s2) / 2, (H - s2) / 2, s2));
  if (many) {
    const q = Math.round(Math.min(W, H) * 0.6);
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push(crop(img, fx * (W - q), fy * (H - q), q));
  }
  return out;
}

async function classifyAll(img, many) {
  const model = await loadModel();
  const results = [];
  for (const c of crops(img, many)) results.push(await model.classify(c, 5));
  return results; // [[{className, probability}]]
}

// ---------- Equipment ----------
const GEAR_WORDS = [
  ['dumbbell', 'dumbbells'],
  ['barbell', 'barbell'],
  ['horizontal bar', 'pullupbar'],
  ['parallel bars', 'pullupbar'],
  ['park bench', 'bench'],
  ['bicycle', 'bike'], ['mountain bike', 'bike'], ['tricycle', 'bike'], ['unicycle', 'bike'],
];

export async function scanEquipment(blob) {
  const img = await blobToImage(blob);
  const all = await classifyAll(img, true);
  const found = {};
  for (const preds of all) {
    for (const p of preds) {
      const name = p.className.toLowerCase();
      const hit = GEAR_WORDS.find(([w]) => name.includes(w));
      if (hit && p.probability >= 0.1) found[hit[1]] = Math.max(found[hit[1]] || 0, p.probability);
    }
  }
  const top = all[0][0];
  return { found, guess: top ? `${top.className.split(',')[0]} (${Math.round(top.probability * 100)}%)` : '', image: img.src };
}

// ---------- Clothing ----------
// label word -> what it is
const CLOTHES = [
  ['sweatshirt', { category: 'top', word: 'hoodie', warmth: 'warm', styles: ['casual', 'cozy', 'street'] }],
  ['jersey', { category: 'top', word: 'T-shirt', warmth: 'light', styles: ['casual', 'sporty'] }],
  ['t-shirt', { category: 'top', word: 'T-shirt', warmth: 'light', styles: ['casual', 'sporty'] }],
  ['polo', { category: 'top', word: 'polo', warmth: 'light', styles: ['casual'] }],
  ['bonnet', { category: 'top', word: 'hoodie', warmth: 'warm', styles: ['casual', 'cozy', 'street'] }], // hoods look like bonnets to it
  ['kimono', { category: 'top', word: 'shirt', warmth: 'medium', styles: ['casual'] }],
  ['gown', { category: 'top', word: 'dress', warmth: 'light', styles: ['dressy'] }],
  ['abaya', { category: 'outer', word: 'jacket', warmth: 'medium', styles: ['casual', 'street'] }], // dark long jackets
  ['cardigan', { category: 'outer', word: 'cardigan', warmth: 'medium', styles: ['casual', 'cozy'] }],
  ['suit', { category: 'outer', word: 'blazer', warmth: 'medium', styles: ['dressy'] }],
  ['trench coat', { category: 'outer', word: 'coat', warmth: 'warm', styles: ['dressy', 'casual'] }],
  ['fur coat', { category: 'outer', word: 'coat', warmth: 'warm', styles: ['cozy'] }],
  ['lab coat', { category: 'outer', word: 'jacket', warmth: 'medium', styles: ['casual'] }],
  ['bulletproof vest', { category: 'outer', word: 'puffer vest', warmth: 'warm', styles: ['street', 'casual'] }],
  ['military uniform', { category: 'outer', word: 'jacket', warmth: 'medium', styles: ['street', 'casual'] }],
  ['poncho', { category: 'outer', word: 'jacket', warmth: 'warm', styles: ['casual'] }],
  ['cloak', { category: 'outer', word: 'coat', warmth: 'warm', styles: ['casual'] }],
  ['jean', { category: 'bottom', word: 'jeans', warmth: 'medium', styles: ['casual', 'street'], color: 'denim' }],
  ['denim', { category: 'bottom', word: 'jeans', warmth: 'medium', styles: ['casual', 'street'], color: 'denim' }],
  ['miniskirt', { category: 'bottom', word: 'skirt', warmth: 'light', styles: ['casual', 'dressy'] }],
  ['overskirt', { category: 'bottom', word: 'skirt', warmth: 'light', styles: ['dressy'] }],
  ['hoopskirt', { category: 'bottom', word: 'skirt', warmth: 'light', styles: ['dressy'] }],
  ['swimming trunks', { category: 'bottom', word: 'shorts', warmth: 'light', styles: ['casual', 'sporty'] }],
  ['pajama', { category: 'bottom', word: 'sweatpants', warmth: 'medium', styles: ['cozy', 'casual'] }],
  ['running shoe', { category: 'shoes', word: 'sneakers', warmth: 'medium', styles: ['casual', 'sporty', 'street'] }],
  ['sandal', { category: 'shoes', word: 'sandals', warmth: 'light', styles: ['casual'] }],
  ['cowboy boot', { category: 'shoes', word: 'boots', warmth: 'warm', styles: ['casual', 'street'] }],
  ['loafer', { category: 'shoes', word: 'shoes', warmth: 'medium', styles: ['dressy'] }],
  ['clog', { category: 'shoes', word: 'clogs', warmth: 'medium', styles: ['casual', 'cozy'] }],
  ['sock', { category: 'accessory', word: 'socks', warmth: 'medium', styles: ['casual'] }],
  ['cowboy hat', { category: 'accessory', word: 'hat', warmth: 'medium', styles: ['casual'] }],
  ['sombrero', { category: 'accessory', word: 'hat', warmth: 'light', styles: ['casual'] }],
  ['ski mask', { category: 'accessory', word: 'beanie', warmth: 'warm', styles: ['cozy', 'street'] }],
  ['sunglass', { category: 'accessory', word: 'sunglasses', warmth: 'light', styles: ['casual', 'street'] }],
  ['backpack', { category: 'accessory', word: 'backpack', warmth: 'medium', styles: ['casual', 'sporty'] }],
  ['purse', { category: 'accessory', word: 'bag', warmth: 'medium', styles: ['casual', 'dressy'] }],
  ['wallet', { category: 'accessory', word: 'wallet', warmth: 'medium', styles: ['casual'] }],
  ['watch', { category: 'accessory', word: 'watch', warmth: 'medium', styles: ['casual', 'dressy'] }],
  ['bow tie', { category: 'accessory', word: 'bow tie', warmth: 'medium', styles: ['dressy'] }],
  ['windsor tie', { category: 'accessory', word: 'tie', warmth: 'medium', styles: ['dressy'] }],
  ['mitten', { category: 'accessory', word: 'gloves', warmth: 'warm', styles: ['cozy'] }],
  ['stole', { category: 'accessory', word: 'scarf', warmth: 'warm', styles: ['cozy'] }],
  ['feather boa', { category: 'accessory', word: 'scarf', warmth: 'warm', styles: ['cozy'] }],
];

export async function scanClothing(blob) {
  const img = await blobToImage(blob);
  const all = await classifyAll(img, false);
  // Add up how sure it is about each kind of clothing across the crops.
  // Small extras (hats, bags) get less say: the model sees "hat" in hoods and
  // "backpack" in puffy jackets a lot.
  const score = new Map();
  const catScore = {};
  for (const preds of all) {
    for (const p of preds) {
      const name = p.className.toLowerCase();
      const hit = CLOTHES.find(([w]) => name.includes(w));
      if (!hit) continue;
      const k = hit[1];
      const pts = p.probability * (k.category === 'accessory' ? 0.35 : 1);
      score.set(k, (score.get(k) || 0) + pts);
      catScore[k.category] = (catScore[k.category] || 0) + pts;
    }
  }
  // Best type of clothing first, then the best match inside it.
  const cats = Object.entries(catScore).sort((a, b) => b[1] - a[1]);
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]);
  let kind = null;
  if (cats.length && cats[0][1] >= 0.05) kind = ranked.find(([k]) => k.category === cats[0][0])[0];
  // Other good guesses, to offer as quick buttons.
  const options = [];
  for (const [k] of ranked) if (k !== kind && !options.some((o) => o.word === k.word) && k.word !== kind?.word && options.length < 3) options.push(k);
  const total = cats.reduce((a, [, v]) => a + v, 0);
  const sure = kind ? cats[0][1] / total : 0;

  let color = detectColor(img);
  const colors = detectColor.lastTop || [];
  if (kind?.color === 'denim' && ['blue', 'navy', 'gray'].includes(color)) color = 'denim';
  return { kind, options, sure, color, colors, image: img.src };
}

// ---------- Color ----------
// Finds the main color of the thing in the middle of the photo.
// It skips pixels that look like the background (the color around the edges).
export function detectColor(img) {
  const N = 72;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  const s = Math.min(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, (W - s) / 2, (H - s) / 2, s, s, 0, 0, N, N);
  const d = ctx.getImageData(0, 0, N, N).data;
  const px = (x, y) => { const i = (y * N + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };

  // Background = the main colors around the edge (there can be more than one,
  // like a floor and a wall).
  const edge = [];
  for (let i = 0; i < N; i++) edge.push(px(i, 1), px(i, N - 2), px(1, i), px(N - 2, i));
  const groups = [];
  for (const p of edge) {
    let g = groups.find((k) => dist2(k.c, p) < 45 * 45);
    if (!g) { g = { c: p, n: 0 }; groups.push(g); }
    g.n++;
  }
  // If the "background" color also fills the middle, it's really the clothing
  // touching the edge of the photo, so keep it.
  const mid = [];
  for (let y = N * 0.3; y < N * 0.7; y += 2) for (let x = N * 0.3; x < N * 0.7; x += 2) mid.push(px(Math.round(x), Math.round(y)));
  const bgs = groups.filter((g) => g.n / edge.length > 0.15)
    .filter((g) => mid.filter((p) => dist2(p, g.c) < 40 * 40).length / mid.length < 0.35)
    .map((g) => g.c);
  const plainBg = bgs.length > 0;

  const votes = {};
  let counted = 0;
  for (let y = 4; y < N - 4; y++) {
    for (let x = 4; x < N - 4; x++) {
      const p = px(x, y);
      if (bgs.some((b) => dist2(p, b) < 40 * 40)) continue;
      const dx = (x - N / 2) / (N / 2), dy = (y - N / 2) / (N / 2);
      const w = 1.4 - Math.min(1, Math.sqrt(dx * dx + dy * dy)); // middle counts more
      const name = nameColor(p);
      votes[name] = (votes[name] || 0) + w;
      counted += w;
    }
  }
  // Nothing different from the background? Use the middle of the photo then.
  if (counted < 30) {
    for (let y = N / 4; y < (N * 3) / 4; y++) for (let x = N / 4; x < (N * 3) / 4; x++) {
      const name = nameColor(px(x, y));
      votes[name] = (votes[name] || 0) + 1; counted++;
    }
  }
  const ranked = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const share = (i) => (ranked[i] ? ranked[i][1] / counted : 0);
  // Shades of the same color (light/dark parts, shadows) count as one family.
  const FAMILY = { black: 'k', gray: 'k', white: 'k', navy: 'b', denim: 'b', blue: 'b', brown: 'n', beige: 'n', orange: 'n', red: 'r', pink: 'r', purple: 'p', green: 'g', olive: 'g', yellow: 'y' };
  const fam = {};
  for (const [k, v] of ranked) fam[FAMILY[k]] = (fam[FAMILY[k]] || 0) + v / counted;
  const strongFams = Object.values(fam).filter((v) => v >= 0.12).length;
  detectColor.lastTop = ranked.filter(([, v]) => v / counted >= 0.1).slice(0, 3).map(([k]) => k);
  // Lots of different colors and none of them clearly the main one = a pattern or print
  if (strongFams >= 3 && share(0) < 0.45) return 'pattern';
  return ranked[0] ? ranked[0][0] : 'black';
}

const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export function nameColor([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const v = max, s = max ? (max - min) / max : 0;
  let hue = 0;
  if (max !== min) {
    const dd = max - min;
    hue = max === r ? ((g - b) / dd) % 6 : max === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    hue *= 60; if (hue < 0) hue += 360;
  }
  if (v < 0.17) return 'black';
  if (s < 0.14 || (s < 0.22 && v < 0.35)) return v > 0.78 ? 'white' : v < 0.33 ? 'black' : 'gray';
  if (hue >= 195 && hue < 255) {
    if (v < 0.36) return 'navy';
    if (s < 0.6 && v < 0.8) return 'denim';
    return 'blue';
  }
  if (hue >= 15 && hue < 48) {
    if (s < 0.45 && v > 0.6) return 'beige';
    if (v < 0.6) return 'brown';
    return hue < 38 ? 'orange' : 'yellow';
  }
  if (hue >= 48 && hue < 70) return v < 0.55 ? 'olive' : s < 0.4 ? 'beige' : 'yellow';
  if (hue >= 70 && hue < 165) return (v < 0.5 && s < 0.6 && hue < 110) ? 'olive' : 'green';
  if (hue >= 165 && hue < 195) return v < 0.4 ? 'navy' : 'blue';
  if (hue >= 255 && hue < 290) return 'purple';
  if (hue >= 290 && hue < 340) return (s < 0.5 && v > 0.6) ? 'pink' : v > 0.7 ? 'pink' : 'purple';
  // reds
  if (s < 0.5 && v > 0.65) return 'pink';
  if (v < 0.45 && s < 0.55) return 'brown'; // dark but strong reds stay red (maroon)
  return 'red';
}

// ---------- Shared camera UI ----------
// Two buttons: take a photo, or pick one you already have.
export function photoButtons(onBlob, cls = 'workout') {
  const input = (capture) => h('input', {
    type: 'file', accept: 'image/*', ...(capture ? { capture: 'environment' } : {}), style: { display: 'none' },
    onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onBlob(f); },
  });
  return h('div', { class: 'btn-row' },
    h('label', { class: `btn ${cls}` }, input(true), icon('camera', 18), 'Take a photo'),
    h('label', { class: `btn ${cls} soft` }, input(false), 'Pick a photo'));
}

// Photo with a moving scan line while it thinks.
export function scanPreview(src, busy, cls = 'workout') {
  return h('div', { class: 'scan-view' + (busy ? ' busy' : '') + ' ' + cls },
    h('img', { src, alt: '' }),
    busy && h('div', { class: 'scan-line' }),
    busy && h('div', { class: 'scan-msg' }, modelReady() ? 'Scanning…' : 'Getting the scanner ready…'));
}
