// Reads a sentence like "2 scrambled eggs, toast with butter and a glass of OJ"
// and turns it into foods with amounts and calories. No internet needed.
import { FOOD_ROWS } from './foods-db.js';

// ---------- Words ----------
const NUMBER_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, half: 0.5, quarter: 0.25, couple: 2, few: 3, several: 3, dozen: 12,
  '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3,
};
const UNIT_WORDS = {
  cup: 'cup', cups: 'cup', c: 'cup',
  tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', spoon: 'tbsp', spoons: 'tbsp', spoonful: 'tbsp', spoonfuls: 'tbsp',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  oz: 'oz', ounce: 'oz', ounces: 'oz', g: 'g', gram: 'g', grams: 'g', gm: 'g', ml: 'g', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  slice: 'slice', slices: 'slice', piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece',
  strip: 'strip', strips: 'strip', bowl: 'bowl', bowls: 'bowl', plate: 'plate', plates: 'plate', plateful: 'plate',
  handful: 'handful', handfuls: 'handful', glass: 'glass', glasses: 'glass', can: 'can', cans: 'can',
  bottle: 'bottle', bottles: 'bottle', scoop: 'scoop', scoops: 'scoop', bar: 'bar', bars: 'bar',
  pack: 'pack', packs: 'pack', packet: 'packet', packets: 'packet', bag: 'bag', bags: 'bag', serving: 'serving', servings: 'serving',
  stick: 'stick', sticks: 'stick', fillet: 'fillet', fillets: 'fillet', container: 'container', containers: 'container',
  box: 'box', boxes: 'box', link: 'link', links: 'link', patty: 'patty', patties: 'patty', pat: 'pat', pats: 'pat',
  mug: 'mug', mugs: 'mug', splash: 'splash', wedge: 'wedge', wedges: 'wedge', ear: 'ear', ears: 'ear', stack: 'stack',
  pint: 'pint', whole: 'whole', carton: 'carton', pouch: 'pouch', stalk: 'stalk', block: 'block', bunch: 'bunch', roll: 'roll', rolls: 'roll',
};
const UNIT_LABEL = {
  cup: ['cup', 'cups'], tbsp: ['tbsp', 'tbsp'], tsp: ['tsp', 'tsp'], oz: ['oz', 'oz'], g: ['g', 'g'], lb: ['lb', 'lb'],
  slice: ['slice', 'slices'], piece: ['piece', 'pieces'], strip: ['strip', 'strips'], bowl: ['bowl', 'bowls'], plate: ['plate', 'plates'],
  handful: ['handful', 'handfuls'], glass: ['glass', 'glasses'], can: ['can', 'cans'], bottle: ['bottle', 'bottles'], scoop: ['scoop', 'scoops'],
  bar: ['bar', 'bars'], pack: ['pack', 'packs'], packet: ['packet', 'packets'], bag: ['bag', 'bags'], serving: ['serving', 'servings'],
  stick: ['stick', 'sticks'], fillet: ['fillet', 'fillets'], container: ['container', 'containers'], box: ['box', 'boxes'], link: ['link', 'links'],
  patty: ['patty', 'patties'], pat: ['pat', 'pats'], mug: ['mug', 'mugs'], splash: ['splash', 'splashes'], wedge: ['wedge', 'wedges'], ear: ['ear', 'ears'],
  stack: ['stack', 'stacks'], pint: ['pint', 'pints'], whole: ['whole', 'whole'], carton: ['carton', 'cartons'], pouch: ['pouch', 'pouches'],
  stalk: ['stalk', 'stalks'], block: ['block', 'blocks'], bunch: ['bunch', 'bunches'], roll: ['roll', 'rolls'], each: ['', ''], half: ['half', 'halves'],
  shake: ['shake', 'shakes'], sandwich: ['sandwich', 'sandwiches'], cob: ['cob', 'cobs'], liter: ['liter', 'liters'],
};
const SIZE_WORDS = { small: 'small', little: 'small', tiny: 'small', mini: 'small', kids: 'small', medium: 'medium', regular: 'medium', normal: 'medium', large: 'large', big: 'large', huge: 'large', giant: 'large', jumbo: 'large', xl: 'large' };
const SIZE_MULT = { small: 0.7, medium: 1, large: 1.4 };
const MEAL_WORDS = { breakfast: 'breakfast', brunch: 'breakfast', lunch: 'lunch', dinner: 'dinner', supper: 'dinner', snack: 'snack', snacks: 'snack', dessert: 'snack' };
const FILLER = new Set(('and with a an of some the on in plus had ate eat eating i my me for also then side extra bit little lot lots ' +
  'cooked grilled baked boiled steamed roasted fresh homemade plain toasted hot cold warm sliced chopped diced raw just today ' +
  'like about around approximately maybe or to it its was were is this that from at as by got drank drink drinking having have ' +
  'x times serving piece pieces topped covered side dish meal glass cup bowl mom moms mum mums dad dads grandma grandmas ' +
  'leftover leftovers order some kind sort sauce extra chipotle mcdonalds wendys subway starbucks chickfila restaurant').split(' '));

// Simple plural -> singular, so "eggs" finds "egg" and "fries" finds "fry".
function stem(w) {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(ches|shes|xes|oes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}
const clean = (text) => text.toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/\b\d+(\.\d+)?\s*%/g, ' ') // "2% milk" is a kind of milk, not 2 of something
  .replace(/(\d)\s*\/\s*(\d)/g, '$1/$2')
  .replace(/(\d)(oz|g|lb|lbs|ml|x)\b/g, '$1 $2')
  .replace(/\bx(\d)/g, '$1')
  .replace(/[^a-z0-9.\/½¼¾⅓⅔'\s,]/g, ' ')
  .replace(/'/g, '')
  .replace(/,/g, ' , ');

// ---------- Food index ----------
function buildFoods(saved = []) {
  const foods = FOOD_ROWS.map(([names, cal, protein, p, def, extra]) => {
    const list = names.split('|');
    return {
      name: list[0][0].toUpperCase() + list[0].slice(1), names: list, cal, protein,
      p: { ...p, ...(extra || {}) }, def,
    };
  });
  // Your own saved foods (calories are per serving)
  for (const s of saved) {
    foods.push({ name: s.name, names: [s.name.toLowerCase()], cal: s.cal, protein: s.protein || 0, p: { serving: 100, each: 100 }, def: 'serving', mine: true });
  }
  const index = [];
  for (const f of foods) for (const n of f.names) {
    const toks = clean(n).split(/\s+/).filter(Boolean).map(stem);
    if (toks.length) index.push({ toks, food: f });
  }
  index.sort((a, b) => b.toks.length - a.toks.length); // longest names first
  return index;
}

// ---------- Amounts ----------
function readNumber(t) {
  if (t in NUMBER_WORDS) return NUMBER_WORDS[t];
  if (/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
  const m = t.match(/^(\d+)\/(\d+)$/);
  if (m && Number(m[2])) return Number(m[1]) / Number(m[2]);
  return null;
}

// Reads amount words (numbers, units, sizes) from a list of words.
function readAmount(words) {
  let qty = null, unit = null, size = null, double = false, fried = false;
  const rest = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const n = readNumber(w);
    if (n != null) {
      // "1 1/2" or "2 and a half"
      if (qty != null && n < 1 && w !== 'a' && w !== 'an') qty += n;
      else if (w === 'half' && qty != null) qty += 0.5;
      else if ((w === 'a' || w === 'an') && qty != null) { /* "a half" etc */ }
      else qty = n;
      continue;
    }
    if (UNIT_WORDS[w]) { unit = UNIT_WORDS[w]; continue; }
    if (SIZE_WORDS[w]) { size = SIZE_WORDS[w]; continue; }
    if (w === 'double') { double = true; continue; }
    if (w === 'fried' || w === 'deep') { fried = true; continue; }
    rest.push(w);
  }
  if (double) qty = (qty || 1) * 2;
  return { qty, unit, size, fried, rest };
}

const WEIGHT = { g: 1, oz: 28.35, lb: 453.6 };

// How many grams one of `unit` is, for this food.
function gramsPer(food, unit) {
  const p = food.p;
  if (WEIGHT[unit] && !food.mine) return WEIGHT[unit];
  if (p[unit]) return p[unit];
  const base = p[food.def] || p.each || p.serving || p.cup || 100;
  switch (unit) {
    case 'piece': case 'each': case 'link': case 'patty': case 'fillet': case 'stick': return p.each || p.slice || base;
    case 'tsp': return p.tbsp ? p.tbsp / 3 : 5;
    case 'tbsp': return p.tsp ? p.tsp * 3 : 15;
    case 'cup': case 'mug': return p.tbsp ? p.tbsp * 16 : 240;
    case 'glass': return p.cup || 240;
    case 'bowl': return p.cup ? p.cup * 1.5 : base * 1.5;
    case 'plate': return p.bowl || (p.cup ? p.cup * 2 : base * 2);
    case 'handful': return 30;
    case 'can': return 355;
    case 'bottle': return 500;
    case 'whole': return p.whole || base;
    default: return base; // slice, bar, pack, serving...
  }
}

function amountText(qty, unit, size, food) {
  const q = Math.round(qty * 100) / 100;
  const qs = q === 0.5 ? '½' : q === 0.25 ? '¼' : q === 1.5 ? '1½' : String(q);
  const u = unit === 'each' || !unit ? '' : (UNIT_LABEL[unit] || [unit, unit + 's'])[q > 1 ? 1 : 0];
  if (unit === 'small' || unit === 'medium' || unit === 'large') return `${q !== 1 ? qs + ' × ' : ''}${unit}`;
  const sz = size && size !== 'medium' ? size + ' ' : '';
  return `${qs} ${sz}${u}`.replace(/\s+/g, ' ').trim();
}

// Works out one food's amount, grams and calories.
export function sizeItem(item) {
  const { food } = item;
  let unit = item.unit, grams;
  // "large fries" / "small bag of chips" use the food's real sizes
  if (item.size && food.p[item.size] && !WEIGHT[unit]) unit = item.size;
  // "half a pizza" means half of the whole pizza
  if (!unit && item.qty < 1 && food.p.whole) unit = 'whole';
  if (!unit) unit = food.def;
  grams = gramsPer(food, unit) * item.qty;
  if (item.size && unit !== item.size) grams *= SIZE_MULT[item.size];
  let cal = (food.cal * grams) / 100;
  if (food.mine) cal = food.cal * (grams / 100);
  if (item.fried && !/fried|fries|fry|nugget|tender|chips/i.test(food.name)) cal *= 1.25;
  return {
    ...item, unit, grams: Math.round(grams),
    cal: Math.round(cal), protein: Math.round((food.protein * grams) / 100),
    amount: amountText(item.qty, unit, item.size, food),
  };
}

// Show the food the way you typed it ("Coke", "Orange juice"), with a few fixes.
const SPECIAL = { 'pb and j': 'PB&J', pbj: 'PB&J', 'pb and jelly': 'PB&J', bbq: 'BBQ', blt: 'BLT', oj: 'Orange juice', 'mac n cheese': 'Mac & cheese', 'mac and cheese': 'Mac & cheese', 'm and ms': 'M&Ms' };
function niceName(words, food) {
  if (food.mine) return food.name;
  let s = words.join(' ');
  for (const [k, v] of Object.entries(SPECIAL)) s = s.replace(new RegExp(`\\b${k}\\b`), v);
  return s[0].toUpperCase() + s.slice(1);
}

// ---------- The reader ----------
export function parseMeal(text, saved = []) {
  const index = buildFoods(saved);
  const raw = clean(text).split(/\s+/).filter(Boolean);
  const toks = raw.map(stem);
  const matches = [];
  let meal = null;
  for (let i = 0; i < toks.length;) {
    let hit = null;
    for (const entry of index) {
      const n = entry.toks.length;
      if (i + n > toks.length) continue;
      let ok = true;
      for (let k = 0; k < n; k++) if (toks[i + k] !== entry.toks[k]) { ok = false; break; }
      if (ok) { hit = entry; break; }
    }
    if (hit) { matches.push({ start: i, end: i + hit.toks.length, food: hit.food }); i += hit.toks.length; }
    else { if (MEAL_WORDS[raw[i]]) meal ||= MEAL_WORDS[raw[i]]; i++; }
  }

  // Words before each food are its amount ("2 slices of" toast).
  // Amount words right after a food with no amount belong to it ("eggs x2", "chicken 6 oz").
  const items = [];
  const unknown = [];
  const noteUnknown = (words) => {
    let run = [];
    const flush = () => { if (run.length) unknown.push(run.join(' ')); run = []; };
    for (const w of words) {
      if (w === ',' || FILLER.has(w) || MEAL_WORDS[w] || readNumber(w) != null || UNIT_WORDS[w] || SIZE_WORDS[w] || w === 'double' || w === 'fried' || /^\d/.test(w)) flush();
      else run.push(w);
    }
    flush();
  };
  let prevEnd = 0;
  matches.forEach((m, mi) => {
    let words = raw.slice(prevEnd, m.start);
    const prev = items[items.length - 1];
    if (prev && !prev.explicit && words.length) {
      // take leading amount words for the previous food
      let k = 0;
      while (k < words.length && (readNumber(words[k]) != null && !['a', 'an'].includes(words[k]) || UNIT_WORDS[words[k]])) k++;
      if (k > 0 && readNumber(words[0]) != null) {
        const a = readAmount(words.slice(0, k));
        Object.assign(prev, { qty: a.qty ?? prev.qty, unit: a.unit ?? prev.unit, explicit: true });
        words = words.slice(k);
      }
    }
    // only the words since the last comma/"and"/"with" describe this food
    let cut = 0;
    words.forEach((w, j) => { if (w === ',' || w === 'and' || w === 'with' || w === 'plus') cut = j + 1; });
    noteUnknown(words.slice(0, cut));
    const a = readAmount(words.slice(cut));
    noteUnknown(a.rest);
    const typed = raw.slice(m.start, m.end);
    const item = { food: m.food, label: niceName(typed, m.food), qty: a.qty ?? 1, unit: a.unit, size: a.size, fried: a.fried, explicit: a.qty != null || a.unit != null };
    // "chicken tenders" with no number = a normal serving (about 3), counted in pieces
    const plural = typed[typed.length - 1] !== stem(typed[typed.length - 1]);
    const piece = m.food.def === 'each' || m.food.def === 'strip';
    if (!item.explicit && (plural || m.food.def === 'strip') && m.food.p.serving && piece) {
      item.qty = Math.round((m.food.p.serving / m.food.p[m.food.def]) * 2) / 2;
    }
    items.push(item);
    prevEnd = m.end;
  });
  // words after the last food
  let tail = raw.slice(prevEnd);
  const last = items[items.length - 1];
  if (last && !last.explicit) {
    const a = readAmount(tail);
    if (a.qty != null || a.unit != null) { Object.assign(last, { qty: a.qty ?? last.qty, unit: a.unit ?? last.unit }); tail = a.rest; }
  }
  noteUnknown(tail);
  if (!matches.length) noteUnknown([]);

  return { items: items.map(sizeItem), unknown: [...new Set(unknown)], meal };
}

// Step size for the − / + buttons.
export const stepFor = (qty) => (qty < 1 ? 0.25 : qty < 3 ? 0.5 : 1);
