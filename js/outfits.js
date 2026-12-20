// Outfits tab: your closet, an outfit maker, and saved outfits.
import { state, save, uid, dateKey, addDays } from './store.js';
import { putPhoto, deletePhoto, resizeImage } from './photos.js';
import { app, h, icon, pageHead, chips, segmented, sheet, toast, field, photo, empty, prettyDate } from './ui.js';
import { scanClothing, loadModel, photoButtons, scanPreview } from './scanner.js';
import { KINDS, kindOf, clothingSVG } from './clothes-art.js';

export const CATEGORIES = [
  ['top', 'Tops', '👕'],
  ['bottom', 'Bottoms', '👖'],
  ['shoes', 'Shoes', '👟'],
  ['outer', 'Jackets', '🧥'],
  ['accessory', 'Extras', '🧢'],
];
const CAT = Object.fromEntries(CATEGORIES.map(([k, label, emoji]) => [k, { label, emoji }]));

export const COLORS = [
  ['black', '#1c1c1e', true], ['white', '#f4f4f4', true], ['gray', '#8e8e93', true], ['navy', '#1f2a52', true],
  ['beige', '#d8c3a5', true], ['brown', '#7a5230', true], ['denim', '#4a6fa5', true], ['olive', '#6b7a3a', true],
  ['red', '#d63031'], ['orange', '#e67e22'], ['yellow', '#f1c40f'], ['green', '#27ae60'],
  ['blue', '#2e86de'], ['purple', '#8e44ad'], ['pink', '#f78fb3'], ['pattern', 'conic-gradient(#d63031, #f1c40f, #27ae60, #2e86de, #8e44ad, #d63031)'],
];
const COLOR = Object.fromEntries(COLORS.map(([k, hex, neutral]) => [k, { hex, neutral: !!neutral }]));
const STYLES = [['casual', 'Casual'], ['sporty', 'Sporty'], ['dressy', 'Dressy'], ['street', 'Streetwear'], ['cozy', 'Cozy']];
const WARMTH = [['light', 'Light'], ['medium', 'Medium'], ['warm', 'Warm']];
const CLASHES = [['red', 'green'], ['red', 'pink'], ['orange', 'pink'], ['orange', 'purple'], ['red', 'orange'], ['purple', 'yellow']];

const WD = () => state.wardrobe;
const itemById = (id) => WD().items.find((i) => i.id === id);

let tab = 'make';
let closetFilter = 'all';
const maker = { weather: 'mild', style: 'any', picks: {}, locks: {} };

// ---------- Item pictures ----------
// A detailed drawing of the piece in its color (used when there's no photo).
const art = (item) => h('div', { class: 'cloth-art', html: clothingSVG(kindOf(item), item.color, COLOR[item.color]?.hex) });

function thumb(item, cls = 'thumb') {
  if (!item) return h('div', { class: cls }, '＋');
  if (item.hasPhoto) return h('div', { class: cls }, photo(item.id));
  return h('div', { class: cls + ' art' }, art(item));
}

function tile(item, onclick, selected) {
  return h('button', { class: 'item-tile' + (selected ? ' selected' : ''), type: 'button', onclick },
    item.hasPhoto ? photo(item.id) : h('div', { class: 'swatch art' }, art(item)),
    h('div', { class: 'name' }, item.name));
}

// The whole outfit laid out together, flat-lay style.
// [left %, top, size] in units of the board's width (the board is 100 wide, 122 tall).
function fitBoard(items) {
  const by = Object.fromEntries(items.map((i) => [i.category, i]));
  const spots = {
    outer: [2, 2, 52],
    top: by.outer ? [46, 5, 50] : [24, 1, 52],
    bottom: [27, 41, 46],
    shoes: [27, 77, 46],
    accessory: [73, 46, 26],
  };
  return h('div', { class: 'fit-board' },
    SLOT_ORDER.filter((s) => by[s]).map((s) => {
      const [x, y, size] = spots[s];
      const it = by[s];
      return h('button', {
        class: 'fit-piece ' + s + (it.hasPhoto ? ' photo' : ''), type: 'button', 'aria-label': it.name,
        style: { left: `${x}%`, top: `${(y / 122) * 100}%`, width: `${size}%` },
        onclick: () => chooseForSlot(s),
      }, it.hasPhoto ? photo(it.id) : art(it));
    }));
}

// ---------- Clothing scanner ----------
const COLOR_WORD = { denim: 'Blue', pattern: 'Patterned' };
const colorWord = (c) => COLOR_WORD[c] || c[0].toUpperCase() + c.slice(1);

function scanClothes() {
  let shot = null;
  loadModel().catch(() => {}); // start downloading right away
  sheet('Scan clothes', (close, refill) => {
    const run = async (file) => {
      if (shot?.src) URL.revokeObjectURL(shot.src);
      shot = { src: URL.createObjectURL(file), busy: true };
      refill();
      let blob;
      try { blob = await resizeImage(file); } catch (e) { shot.busy = false; shot.error = 'Could not use that photo. Try another.'; refill(); return; }
      let result = null;
      try { result = await scanClothing(blob); } catch (e) { result = null; }
      URL.revokeObjectURL(shot.src);
      close();
      editItem(null, null, { blob, result });
    };
    return [
      !shot && h('div', { class: 'scan-intro' },
        h('div', { style: { fontSize: '40px' } }, '📸'),
        h('p', { class: 'small' }, 'Lay one piece of clothing flat or hang it up, on a plain background if you can. Snap a photo and the app fills in what it is and its color.')),
      shot && scanPreview(shot.src, shot.busy, 'outfit'),
      shot?.error && h('div', { class: 'scan-result bad' }, shot.error),
      h('div', { style: { marginTop: '12px' } }, photoButtons(run, 'outfit')),
    ];
  });
}

// ---------- Add / edit clothing ----------
function editItem(existing, presetCategory, scan) {
  const it = existing ? { ...existing, styles: [...(existing.styles || [])] } : {
    id: uid(), name: '', category: presetCategory || 'top', color: 'black', styles: ['casual'], warmth: 'medium', hasPhoto: false, created: Date.now(),
  };
  let newPhoto = null; // Blob waiting to be saved
  let previewURL = null;
  const r = scan?.result;
  let kind = r?.kind || null;
  let autoName = true; // the name follows the guesses until you type your own
  const applyKind = (k) => {
    kind = k;
    Object.assign(it, { category: k.category, warmth: k.warmth, styles: [...k.styles] });
  };
  const rename = () => { if (autoName && kind) it.name = `${colorWord(it.color)} ${kind.word}`; };
  if (scan) {
    newPhoto = scan.blob;
    previewURL = URL.createObjectURL(scan.blob);
    if (r) { it.color = r.color; if (kind) applyKind(kind); rename(); }
  }

  // Scan results, with one-tap fixes for when it guessed wrong.
  const scanBanner = (refill) => {
    if (!scan) return null;
    if (!r) return h('div', { class: 'scan-result bad' }, navigator.onLine ? 'The scanner had a problem, so fill this in yourself.' : 'The scanner needs internet the first time. Fill this in yourself for now.');
    const others = [r.kind, ...r.options].filter((k) => k && k !== kind && k.word !== kind?.word);
    const colorOpts = [...new Set([...r.colors, r.color, 'pattern'])].filter((c) => c !== it.color).slice(0, 4);
    return h('div', { class: 'scan-result ' + (kind ? 'good' : 'bad') },
      kind
        ? [h('b', {}, '✨ Looks like '), `a ${colorWord(it.color).toLowerCase()} ${kind.word}.`]
        : [h('b', {}, 'Not sure what this is. '), 'Pick the type below.'],
      others.length > 0 && h('div', { class: 'fix-row' }, h('span', {}, kind ? 'Or is it:' : 'Maybe:'),
        others.map((k) => h('button', { class: 'fix-chip', type: 'button', onclick: () => { applyKind(k); rename(); refill(); } }, k.word))),
      h('div', { class: 'fix-row' }, h('span', {}, 'Other colors:'),
        colorOpts.map((c) => h('button', { class: 'fix-chip', type: 'button', onclick: () => { it.color = c; rename(); refill(); } },
          h('i', { class: 'fix-dot', style: { background: COLOR[c].hex } }), colorWord(c).toLowerCase()))));
  };

  sheet(existing ? 'Edit item' : 'Add clothing', (close, refill) => {
    const banner = scanBanner(refill);
    const fileInput = h('input', {
      type: 'file', accept: 'image/*',
      onchange: async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          newPhoto = await resizeImage(f);
          if (previewURL) URL.revokeObjectURL(previewURL);
          previewURL = URL.createObjectURL(newPhoto);
          refill();
        } catch (err) { toast('Could not use that photo'); }
      },
    });
    const pic = previewURL ? h('img', { src: previewURL, alt: '' }) : it.hasPhoto ? photo(it.id) : null;
    const name = h('input', { class: 'input', value: it.name, placeholder: 'e.g. Black hoodie', oninput: (e) => { it.name = e.target.value; autoName = false; } });

    const add = async (next) => {
      if (!it.name.trim()) it.name = `${colorWord(it.color)} ${CAT[it.category].label.toLowerCase().replace(/s$/, '')}`;
      it.name = it.name.trim();
      if (newPhoto) {
        try { await putPhoto(it.id, newPhoto); it.hasPhoto = true; } catch (e) { toast('Photo could not be saved'); }
      }
      if (existing) Object.assign(existing, it); else WD().items.push(it);
      if (previewURL) URL.revokeObjectURL(previewURL);
      save(); close(); app.render();
      toast(existing ? 'Saved' : `Added ${it.name}`);
      if (next) setTimeout(scanClothes, 300);
    };
    return [
      banner,
      h('label', { class: 'photo-pick' + (pic ? ' has' : ' drawn') }, fileInput, pic || [h('div', { class: 'pick-art' }, art(it)), h('span', { class: 'pick-hint' }, icon('camera', 18), 'Add a photo (optional)')]),
      field('Name', name),
      field('Type', chips(CATEGORIES.map(([k, label, emoji]) => [k, `${emoji} ${label}`]), it.category, (v) => { if (v !== it.category) it.kind = null; it.category = v; refill(); }, { wrap: true })),
      field('What kind?', chips(KINDS[it.category].map(([k, label]) => [k, label]), kindOf(it), (v) => { it.kind = v; refill(); }, { wrap: true }),
        it.hasPhoto || newPhoto ? null : 'The drawing above shows how it will look in your outfits.'),
      field('Main color', h('div', { class: 'color-dots' }, COLORS.map(([k, hex]) => h('button', {
        class: 'color-dot' + (it.color === k ? ' on' : ''), type: 'button', title: k, 'aria-label': k,
        style: { background: hex }, onclick: () => { it.color = k; rename(); refill(); },
      })))),
      field('Style (pick any)', h('div', { class: 'chips wrap' }, STYLES.map(([k, label]) => h('button', {
        class: 'chip' + (it.styles.includes(k) ? ' on' : ''), type: 'button',
        onclick: () => { it.styles = it.styles.includes(k) ? it.styles.filter((s) => s !== k) : [...it.styles, k]; refill(); },
      }, label)))),
      field('How warm is it?', chips(WARMTH, it.warmth, (v) => { it.warmth = v; refill(); })),
      h('button', { class: 'btn outfit block', type: 'button', style: { marginBottom: '10px' }, onclick: () => add(false) }, existing ? 'Save' : 'Add to closet'),
      scan && h('button', { class: 'btn outfit soft block', type: 'button', style: { marginBottom: '10px' }, onclick: () => add(true) }, icon('camera', 18), 'Add & scan the next one'),
      existing && h('button', {
        class: 'btn danger block', type: 'button',
        onclick: async () => {
          if (!confirm(`Delete ${existing.name}?`)) return;
          WD().items = WD().items.filter((x) => x.id !== existing.id);
          WD().outfits.forEach((o) => { o.itemIds = o.itemIds.filter((id) => id !== existing.id); });
          WD().outfits = WD().outfits.filter((o) => o.itemIds.length);
          if (existing.hasPhoto) await deletePhoto(existing.id).catch(() => {});
          for (const k in maker.picks) if (maker.picks[k] === existing.id) delete maker.picks[k];
          save(); close(); app.render();
        },
      }, 'Delete'),
    ];
  });
}

// ---------- Outfit maker ----------
const SLOT_ORDER = ['outer', 'top', 'bottom', 'shoes', 'accessory'];

function slotsFor(weather) {
  const has = (c) => WD().items.some((i) => i.category === c);
  const slots = ['top', 'bottom'];
  if (has('shoes')) slots.push('shoes');
  if (weather !== 'hot' && has('outer')) slots.unshift('outer');
  if (has('accessory')) slots.push('accessory');
  return SLOT_ORDER.filter((s) => slots.includes(s));
}

function recentlyWorn(itemId) {
  const today = dateKey();
  const cutoff = addDays(today, -3);
  return WD().outfits.some((o) => o.itemIds.includes(itemId) && o.worn?.some((d) => d >= cutoff && d < today))
    || (WD().today && WD().today.date >= cutoff && WD().today.date < today && WD().today.itemIds.includes(itemId));
}

export function scoreOutfit(items, weather, style) {
  let score = 0;
  const brights = [...new Set(items.map((i) => i.color).filter((c) => !COLOR[c]?.neutral))];
  if (brights.length === 0) score += 2;
  else if (brights.length === 1) score += 3;
  else if (brights.length === 2) score += CLASHES.some(([a, b]) => brights.includes(a) && brights.includes(b)) ? -3 : 0.5;
  else score -= 4;
  if (brights.includes('pattern') && brights.length > 1) score -= 2;
  const allNeutralSame = items.length > 1 && new Set(items.map((i) => i.color)).size === 1 && items[0].color !== 'black';
  if (allNeutralSame) score -= 1;
  for (const i of items) {
    if (style !== 'any') score += i.styles?.includes(style) ? 1.5 : -1.5;
    if (weather === 'hot') score += i.warmth === 'light' ? 1 : i.warmth === 'warm' ? -2 : 0;
    if (weather === 'cold') score += i.warmth === 'warm' ? 1 : i.warmth === 'light' ? -1 : 0;
    if (recentlyWorn(i.id)) score -= 1.5;
  }
  // Styles that match each other
  if (items.length > 1) {
    const shared = STYLES.filter(([k]) => items.every((i) => i.styles?.includes(k))).length;
    score += shared ? 1 : 0;
  }
  return score;
}

function shuffle() {
  const slots = slotsFor(maker.weather);
  let best = null, bestScore = -Infinity;
  for (let n = 0; n < 80; n++) {
    const combo = {};
    for (const s of slots) {
      if (maker.locks[s] && itemById(maker.picks[s])) { combo[s] = maker.picks[s]; continue; }
      const pool = WD().items.filter((i) => i.category === s);
      if (!pool.length) continue;
      if (s === 'accessory' && Math.random() < 0.4) continue;
      combo[s] = pool[Math.floor(Math.random() * pool.length)].id;
    }
    const items = Object.values(combo).map(itemById).filter(Boolean);
    const sc = scoreOutfit(items, maker.weather, maker.style) + Math.random() * 1.5;
    if (sc > bestScore) { bestScore = sc; best = combo; }
  }
  maker.picks = best || {};
  for (const k in maker.picks) if (!slots.includes(k)) delete maker.picks[k];
}

function currentItems() {
  return SLOT_ORDER.map((s) => itemById(maker.picks[s])).filter(Boolean);
}

function rating(items) {
  if (items.length < 2) return null;
  const s = scoreOutfit(items, maker.weather, maker.style);
  if (s >= 5) return 'Great match';
  if (s >= 2) return 'Looks good';
  if (s >= 0) return 'Okay';
  return 'Bold choice';
}

function chooseForSlot(slot) {
  sheet(`Pick ${CAT[slot].label.toLowerCase()}`, (close) => {
    const pool = WD().items.filter((i) => i.category === slot);
    return [
      h('div', { class: 'closet-grid' },
        pool.map((i) => tile(i, () => { maker.picks[slot] = i.id; maker.locks[slot] = true; close(); app.render(); }, maker.picks[slot] === i.id)),
        h('button', { class: 'item-tile add', type: 'button', onclick: () => { close(); editItem(null, slot); } }, icon('plus', 26), 'Add new')),
      maker.picks[slot] && h('button', {
        class: 'btn ghost block', type: 'button', style: { marginTop: '14px' },
        onclick: () => { delete maker.picks[slot]; delete maker.locks[slot]; close(); app.render(); },
      }, 'Leave this empty'),
    ];
  });
}

function wearToday(itemIds) {
  WD().today = { date: dateKey(), itemIds: [...itemIds] };
  const match = WD().outfits.find((o) => o.itemIds.length === itemIds.length && o.itemIds.every((id) => itemIds.includes(id)));
  if (match) { match.worn ||= []; if (!match.worn.includes(dateKey())) match.worn.push(dateKey()); }
  save();
}

function saveOutfit(itemIds) {
  const exists = WD().outfits.find((o) => o.itemIds.length === itemIds.length && o.itemIds.every((id) => itemIds.includes(id)));
  if (exists) { toast('Already saved'); return; }
  const name = prompt('Name this outfit', `Outfit ${WD().outfits.length + 1}`);
  if (name === null) return;
  WD().outfits.push({ id: uid(), name: name.trim() || `Outfit ${WD().outfits.length + 1}`, itemIds: [...itemIds], created: Date.now(), worn: [] });
  save(); app.render(); toast('Outfit saved');
}

function renderMaker(root) {
  const tops = WD().items.filter((i) => i.category === 'top').length;
  const bottoms = WD().items.filter((i) => i.category === 'bottom').length;
  if (!tops || !bottoms) {
    root.append(h('div', { class: 'card' }, empty('👕', 'Add some clothes first', `The outfit maker needs at least one top and one bottom. You have ${tops} top${tops === 1 ? '' : 's'} and ${bottoms} bottom${bottoms === 1 ? '' : 's'}.`,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn outfit', type: 'button', onclick: scanClothes }, icon('camera', 18), 'Scan'),
        h('button', { class: 'btn outfit soft', type: 'button', onclick: () => editItem(null, !tops ? 'top' : 'bottom') }, 'Add by hand')))));
    return;
  }
  if (!Object.keys(maker.picks).length) shuffle();
  const slots = slotsFor(maker.weather);
  const items = currentItems();
  const rate = rating(items);

  root.append(
    field('Weather', chips([['hot', '☀️ Hot'], ['mild', '⛅ Mild'], ['cold', '❄️ Cold']], maker.weather, (v) => { maker.weather = v; shuffle(); app.render(); })),
    field('Vibe', chips([['any', 'Any'], ...STYLES], maker.style, (v) => { maker.style = v; shuffle(); app.render(); })),
    h('div', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', {}, 'Your outfit'), rate && h('span', { class: 'score-tag' }, rate)),
      fitBoard(items),
      slots.map((s) => {
        const it = itemById(maker.picks[s]);
        return h('div', { class: 'slot-row' },
          h('button', { type: 'button', style: { border: 0, background: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0, textAlign: 'left' }, onclick: () => chooseForSlot(s) },
            thumb(it),
            h('div', { class: 'grow' }, h('div', { class: 'eyebrow' }, CAT[s].label), h('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it ? it.name : 'None, tap to pick'))),
          it && h('button', {
            class: 'icon-btn lock' + (maker.locks[s] ? ' on' : ''), type: 'button', 'aria-label': maker.locks[s] ? 'Unlock' : 'Lock',
            onclick: () => { maker.locks[s] = !maker.locks[s]; app.render(); },
          }, icon(maker.locks[s] ? 'lock' : 'unlock', 18)));
      }),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Lock pieces you want to keep, then shuffle the rest.'),
    ),
    h('button', { class: 'btn outfit block', type: 'button', style: { marginBottom: '10px' }, onclick: () => { shuffle(); app.render(); } }, icon('shuffle', 20), 'Shuffle'),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn outfit soft', type: 'button', onclick: () => saveOutfit(items.map((i) => i.id)) }, 'Save outfit'),
      h('button', { class: 'btn outfit soft', type: 'button', onclick: () => { wearToday(items.map((i) => i.id)); app.render(); toast('Set as today\'s outfit'); } }, 'Wear today')),
  );
}

function renderCloset(root) {
  const filters = [['all', 'All'], ...CATEGORIES.map(([k, label]) => [k, label])];
  root.append(chips(filters, closetFilter, (v) => { closetFilter = v; app.render(); }));
  const list = WD().items.filter((i) => closetFilter === 'all' || i.category === closetFilter);
  root.append(h('div', { class: 'closet-grid', style: { marginTop: '12px' } },
    h('button', { class: 'item-tile add scan', type: 'button', onclick: scanClothes }, icon('camera', 26), 'Scan'),
    h('button', { class: 'item-tile add', type: 'button', onclick: () => editItem(null, closetFilter === 'all' ? 'top' : closetFilter) }, icon('plus', 26), 'Add'),
    list.map((i) => tile(i, () => editItem(i)))));
  if (!WD().items.length) {
    root.append(h('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '18px' } }, 'Tap Scan and take a photo of each piece of clothing. The app figures out what it is and its color, then the outfit maker mixes and matches them.'));
  } else {
    root.append(h('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '14px' } }, `${WD().items.length} item${WD().items.length === 1 ? '' : 's'} in your closet`));
  }
}

function collage(itemIds) {
  return h('div', { class: 'collage' }, itemIds.slice(0, 4).map((id) => thumb(itemById(id))));
}

function renderSaved(root) {
  if (!WD().outfits.length) {
    root.append(h('div', { class: 'card' }, empty('✨', 'No saved outfits yet', 'Make an outfit you like and tap Save outfit to keep it here.',
      h('button', { class: 'btn outfit', type: 'button', onclick: () => { tab = 'make'; app.render(); } }, 'Make an outfit'))));
    return;
  }
  for (const o of [...WD().outfits].reverse()) {
    const lastWorn = o.worn?.length ? o.worn[o.worn.length - 1] : null;
    root.append(h('div', { class: 'card' },
      h('div', { class: 'card-title' },
        h('div', {}, h('h3', {}, o.name), h('div', { class: 'small muted' }, lastWorn ? `Worn ${o.worn.length}× · last ${prettyDate(lastWorn, dateKey()).toLowerCase()}` : 'Not worn yet')),
        h('button', {
          class: 'icon-btn plain', type: 'button', 'aria-label': 'Delete outfit',
          onclick: () => { if (confirm(`Delete "${o.name}"?`)) { WD().outfits = WD().outfits.filter((x) => x.id !== o.id); save(); app.render(); } },
        }, icon('trash', 18))),
      collage(o.itemIds),
      h('div', { class: 'btn-row', style: { marginTop: '12px' } },
        h('button', { class: 'btn outfit soft small', type: 'button', onclick: () => { wearToday(o.itemIds); app.render(); toast('Set as today\'s outfit'); } }, 'Wear today'),
        h('button', {
          class: 'btn ghost small', type: 'button',
          onclick: () => {
            maker.picks = {}; maker.locks = {};
            for (const id of o.itemIds) { const it = itemById(id); if (it) { maker.picks[it.category] = id; maker.locks[it.category] = true; } }
            tab = 'make'; app.render(); window.scrollTo(0, 0);
          },
        }, 'Edit'))));
  }
}

function render(root) {
  root.append(
    pageHead('Outfits',
      h('button', { class: 'icon-btn outfit', type: 'button', 'aria-label': 'Scan clothes', onclick: scanClothes }, icon('camera')),
      h('button', { class: 'icon-btn outfit', type: 'button', 'aria-label': 'Add clothing', onclick: () => editItem(null) }, icon('plus'))),
    segmented([['make', 'Make outfit'], ['closet', 'Closet'], ['saved', 'Saved']], tab, (v) => { tab = v; app.render(); }),
  );
  const t = WD().today;
  if (tab === 'make' && t && t.date === dateKey() && t.itemIds.some(itemById)) {
    root.append(h('div', { class: 'card', style: { background: 'var(--outfit-soft)', boxShadow: 'none' } },
      h('div', { class: 'eyebrow', style: { color: 'var(--outfit)', marginBottom: '8px' } }, 'Wearing today'),
      collage(t.itemIds.filter(itemById))));
  }
  if (tab === 'make') renderMaker(root);
  else if (tab === 'closet') renderCloset(root);
  else renderSaved(root);
}

export function todayOutfit() {
  const t = WD().today;
  if (!t || t.date !== dateKey()) return null;
  return t.itemIds.map(itemById).filter(Boolean);
}
export { collage, thumb };

export default { id: 'outfits', label: 'Outfits', icon: 'shirt', render };
