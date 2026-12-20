// Small helpers for building the screens.
import { photoURL } from './photos.js';

// The main file fills these in so every tab can re-draw or switch tabs.
export const app = { render: () => {}, go: () => {} };

// h('div', { class: 'card', onclick: fn }, 'text', otherNode)
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  let value;
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
    }
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') value = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (typeof v === 'boolean') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  if (value !== undefined) el.value = value;
  return el;
}

const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.2 0-3.5 2.5-3.5 6s1.3 4 3.5 4"/>',
  shirt: '<path d="M8.5 3.5 4 6l-1.5 4.5 3 1.2V20.5h13v-8.8l3-1.2L20 6l-4.5-2.5c-.5 1.6-1.9 2.6-3.5 2.6s-3-1-3.5-2.6Z"/>',
  more: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m14.5 5-7 7 7 7"/>',
  right: '<path d="m9.5 5 7 7-7 7"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5"/>',
  shuffle: '<path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.8 0 3-1.6 4.1-3.6M21 7h-3.5c-1.8 0-3 1.6-4.1 3.6M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  play: '<path d="M7 4.5v15l12-7.5-12-7.5Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  list: '<rect x="3.5" y="4.5" width="5" height="5" rx="1.2"/><path d="m4.8 7 1.2 1.2 1.8-2.2M11.5 7H20.5M11.5 16.5H20.5"/><rect x="3.5" y="14" width="5" height="5" rx="1.2"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.4 3.6-8.3.6 1.7 1.6 2.8 2.7 3.3.2-2.7 1.6-5.3 3.7-6.8-.3 3.3 3 5.9 3 10.4 0 4.6-2.6 7.6-6.5 7.6Z"/>',
};

export function icon(name, size = 22) {
  return h('span', {
    class: 'ic',
    'aria-hidden': 'true',
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`,
  });
}

export function pageHead(title, ...actions) {
  return h('header', { class: 'page-head' }, h('h1', {}, title), h('div', { class: 'head-actions' }, actions));
}

// Pill-shaped choice buttons. options: [[value, label], ...]
export function chips(options, current, onPick, opts = {}) {
  return h('div', { class: 'chips' + (opts.wrap ? ' wrap' : '') },
    options.map(([v, label]) => h('button', {
      class: 'chip' + (v === current ? ' on' : ''),
      type: 'button',
      onclick: () => onPick(v),
    }, label)));
}

export function segmented(options, current, onPick) {
  return h('div', { class: 'segmented' },
    options.map(([v, label]) => h('button', {
      class: v === current ? 'on' : '',
      type: 'button',
      onclick: () => onPick(v),
    }, label)));
}

// Slide-up panel. build(close) returns the content.
export function sheet(title, build) {
  const backdrop = h('div', { class: 'sheet-backdrop' });
  const body = h('div', { class: 'sheet-body' });
  const close = () => {
    backdrop.classList.remove('open');
    setTimeout(() => backdrop.remove(), 260);
  };
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-label': title },
    h('div', { class: 'sheet-grip' }),
    h('div', { class: 'sheet-head' },
      h('h2', {}, title),
      h('button', { class: 'icon-btn', type: 'button', onclick: close, 'aria-label': 'Close' }, icon('close'))),
    body);
  const fill = () => body.replaceChildren(...[build(close, fill)].flat().filter(Boolean));
  fill();
  backdrop.append(panel);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.body.append(backdrop);
  requestAnimationFrame(() => requestAnimationFrame(() => backdrop.classList.add('open')));
  return close;
}

let toastTimer;
export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = h('div', { class: 'toast' }); document.body.append(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input, hint && h('span', { class: 'hint' }, hint));
}

// <img> that loads a stored photo.
export function photo(id, cls = '') {
  const img = h('img', { class: cls, alt: '' });
  photoURL(id).then((u) => { if (u) img.src = u; });
  return img;
}

export function empty(emoji, title, text, action) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty-emoji' }, emoji),
    h('h3', {}, title),
    h('p', {}, text),
    action);
}

export function ring(value, max, size = 140, stroke = 12, cls = '') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, max ? value / max : 0);
  return h('div', {
    class: 'ring ' + cls,
    html: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"
        transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>`,
  });
}

export function prettyDate(key, today) {
  if (key === today) return 'Today';
  const d = new Date(key + 'T12:00:00');
  const t = new Date(today + 'T12:00:00');
  const diff = Math.round((t - d) / 86400000);
  if (diff === 1) return 'Yesterday';
  if (diff === -1) return 'Tomorrow';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
