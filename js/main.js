// Starts the app and runs the tab bar.
// To add a new section later: make a file like workouts.js and add it to TABS.
import { app, h, icon } from './ui.js';
import home from './home.js';
import todo from './todo.js';
import workouts from './workouts.js';
import food from './food.js';
import outfits from './outfits.js';
import more from './more.js';

const TABS = [home, todo, workouts, food, outfits, more];

let current = 'home';
try { current = localStorage.getItem('daily.tab') || 'home'; } catch (e) { /* ignore */ }
if (!TABS.some((t) => t.id === current)) current = 'home';

const view = document.getElementById('view');
// Let screens pass "nothing" (null/false) or lists without it showing up as text.
const nativeAppend = Element.prototype.append;
view.append = (...nodes) => nativeAppend.apply(view, nodes.flat(Infinity).filter((n) => n != null && n !== false));
const tabbar = document.getElementById('tabbar');

function drawTabbar() {
  tabbar.replaceChildren(...TABS.map((t) => h('button', {
    class: 'tab' + (t.id === current ? ' on' : ''),
    type: 'button',
    'aria-current': t.id === current ? 'page' : null,
    onclick: () => go(t.id),
  }, icon(t.icon, 24), h('span', {}, t.label))));
}

function render() {
  const y = window.scrollY;
  const tab = TABS.find((t) => t.id === current);
  view.replaceChildren();
  view.dataset.tab = current;
  tab.render(view);
  drawTabbar();
  window.scrollTo(0, y);
}

function go(id) {
  if (id === current) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  current = id;
  try { localStorage.setItem('daily.tab', id); } catch (e) { /* ignore */ }
  render();
  window.scrollTo(0, 0);
}

app.render = render;
app.go = go;
render();

// Redraw when the app comes back after midnight so "today" stays correct.
let lastDay = new Date().toDateString();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && new Date().toDateString() !== lastDay) {
    lastDay = new Date().toDateString();
    render();
  }
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline mode unavailable', e));
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
