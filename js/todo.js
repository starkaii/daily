// To-do tab: a plain checklist. Anything you don't check off stays on the list
// the next day. Things you check off show as done for the rest of the day,
// then move to the "Done before" list.
//
// Homework: mark an item as homework and it is due at 11 PM that day.
// You can only check it off by taking a photo that proves you did it.
import { state, save, uid, dateKey, keyToDate, addDays } from './store.js';
import { app, h, icon, pageHead, sheet, toast, field, photo } from './ui.js';
import { putPhoto, deletePhoto, resizeImage } from './photos.js';

const T = () => state.todo;
const DUE_HOUR = 23; // 11 PM

export const openTodos = () => T().items.filter((i) => !i.done);
const doneToday = () => T().items.filter((i) => i.done === dateKey());
const doneBefore = () => T().items.filter((i) => i.done && i.done !== dateKey())
  .sort((a, b) => (a.done < b.done ? 1 : -1));

const KEEP_DONE = 60; // how many old finished items to keep
let homeworkMode = false; // the "Homework" switch on the add box

const proofId = (it) => `proof-${it.id}`;

// Removes items and any proof photos that go with them.
function removeItems(pred) {
  for (const it of T().items) if (pred(it) && it.proof) deletePhoto(it.proof).catch(() => {});
  T().items = T().items.filter((i) => !pred(i));
}

function addTodo(text, hw) {
  text = text.trim();
  if (!text) return false;
  const it = { id: uid(), text, created: dateKey(), done: null };
  if (hw) {
    it.hw = true;
    // Added after 11 PM? Then it's due tomorrow night.
    it.due = new Date().getHours() >= DUE_HOUR ? addDays(dateKey(), 1) : dateKey();
  }
  T().items.push(it);
  save();
  return true;
}

function trimOld() {
  const old = doneBefore();
  if (old.length > KEEP_DONE) {
    const drop = new Set(old.slice(KEEP_DONE).map((i) => i.id));
    removeItems((i) => drop.has(i.id));
  }
}

function markDone(it) {
  it.done = dateKey();
  it.doneAt = Date.now();
  trimOld();
  save();
  app.render();
}

export function toggleTodo(id) {
  const it = T().items.find((i) => i.id === id);
  if (!it) return;
  if (it.done) {
    if (it.hw && it.proof) {
      if (!confirm('Mark this homework as not done? Your proof photo will be deleted.')) return;
      deletePhoto(it.proof).catch(() => {});
      it.proof = null;
    }
    it.done = null; it.doneAt = null; it.late = false;
    save(); app.render();
    return;
  }
  if (it.hw) { proofSheet(it); return; }
  markDone(it);
}

// ---------- Homework deadline ----------
const deadline = (it) => { const d = keyToDate(it.due); d.setHours(DUE_HOUR, 0, 0, 0); return d.getTime(); };

function dueInfo(it) {
  const left = deadline(it) - Date.now();
  const dayWord = it.due === dateKey() ? '' : it.due === addDays(dateKey(), 1) ? ' tomorrow'
    : ` ${keyToDate(it.due).toLocaleDateString(undefined, { weekday: 'short' })}`;
  if (left <= 0) return { cls: 'late', text: `Late · was due 11 PM${dayWord}` };
  const mins = Math.ceil(left / 60000);
  const hrs = Math.floor(mins / 60);
  const txt = hrs ? `${hrs}h ${mins % 60}m left` : `${mins} min left`;
  return { cls: left < 2 * 3600000 ? 'soon' : '', text: `Due 11 PM${dayWord} · ${txt}` };
}

// Keep the countdowns ticking while the app is open.
setInterval(() => {
  document.querySelectorAll('[data-due-id]').forEach((el) => {
    const it = T().items.find((i) => i.id === el.dataset.dueId);
    if (!it || it.done) return;
    const d = dueInfo(it);
    el.textContent = `📚 ${d.text}`;
    el.className = 'hw-tag ' + d.cls;
  });
}, 30000);

// ---------- Proof photo ----------
function proofSheet(it) {
  let blob = null;
  sheet('Show your proof', (close, refill) => {
    const fileIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      try { blob = await resizeImage(f, 1000); } catch (e) { toast('Could not read that photo'); return; }
      refill();
    });
    const late = Date.now() > deadline(it);
    const preview = blob ? h('img', { class: 'proof-preview', alt: 'Your proof photo', src: URL.createObjectURL(blob) }) : null;
    return [
      h('p', { class: 'small muted', style: { marginBottom: '12px' } },
        h('b', { style: { color: 'var(--text)' } }, it.text), h('br'),
        'Take a picture of your finished homework to check it off.'),
      preview
        ? h('button', { class: 'proof-pick has', type: 'button', onclick: () => fileIn.click() }, preview, h('span', {}, 'Tap to retake'))
        : h('button', { class: 'proof-pick', type: 'button', onclick: () => fileIn.click() }, icon('camera', 34), h('b', {}, 'Take a photo'), h('span', {}, 'or pick one from your photos')),
      fileIn,
      late && h('div', { class: 'rank-warn', style: { margin: '12px 0 0' } }, 'This was due at 11 PM. It will be marked late.'),
      h('button', {
        class: 'btn todo block', type: 'button', style: { marginTop: '14px' }, disabled: !blob,
        onclick: async () => {
          const id = proofId(it);
          try { await putPhoto(id, blob); } catch (e) { toast('Could not save the photo'); return; }
          it.proof = id;
          it.late = late;
          close();
          markDone(it);
          toast(late ? 'Done (late)' : 'Homework done ✅');
        },
      }, icon('check', 18), 'Mark homework done'),
    ];
  });
}

function viewProof(it) {
  sheet('Proof', () => [
    h('p', { class: 'small muted', style: { marginBottom: '10px' } }, h('b', { style: { color: 'var(--text)' } }, it.text), h('br'),
      it.doneAt ? `Done ${new Date(it.doneAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}${it.late ? ' · late' : ''}` : ''),
    photo(it.proof, 'proof-full'),
  ]);
}

// ---------- Labels ----------
// "Added 3 days ago" so you can see what has been waiting a while.
function ageLabel(created) {
  const days = Math.round((keyToDate(dateKey()) - keyToDate(created)) / 86400000);
  if (days <= 0) return null;
  if (days === 1) return 'from yesterday';
  return `added ${days} days ago`;
}

function doneLabel(key) {
  const days = Math.round((keyToDate(dateKey()) - keyToDate(key)) / 86400000);
  if (days === 1) return 'Yesterday';
  return keyToDate(key).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function editTodo(it) {
  sheet(it.hw ? 'Edit homework' : 'Edit to-do', (close) => {
    const input = h('input', { class: 'input', type: 'text', value: it.text, maxlength: 200, enterkeyhint: 'done' });
    const saveIt = () => {
      const v = input.value.trim();
      if (!v) return;
      it.text = v; save(); close(); app.render();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveIt(); });
    return [
      field(it.hw ? 'What homework' : 'What to do', input),
      h('button', { class: 'btn todo block', type: 'button', onclick: saveIt }, 'Save'),
      h('button', { class: 'btn danger block', type: 'button', style: { marginTop: '10px' }, onclick: () => {
        removeItems((i) => i.id === it.id);
        save(); close(); app.render(); toast('Deleted');
      } }, icon('trash', 18), 'Delete'),
    ];
  });
}

// One checklist row. Used here and on the Today page.
export function todoRow(it, opts = {}) {
  const age = !it.done && !it.hw && ageLabel(it.created);
  let tag = null;
  if (it.hw && !it.done) {
    const d = dueInfo(it);
    tag = h('span', { class: 'hw-tag ' + d.cls, 'data-due-id': it.id }, `📚 ${d.text}`);
  } else if (it.hw && it.done) {
    tag = h('span', { class: 'hw-tag' + (it.late ? ' late' : ' ok') }, it.late ? '📚 Done late' : '📚 Done on time');
  }
  return h('div', { class: 'todo-row' + (it.done ? ' done' : '') + (it.hw ? ' hw' : '') },
    h('button', {
      class: 'todo-check', type: 'button',
      'aria-label': it.done ? 'Mark not done' : it.hw ? 'Add proof photo' : 'Mark done',
      onclick: (e) => { e.stopPropagation(); toggleTodo(it.id); },
    }, it.hw && !it.done ? icon('camera', 16) : icon('check', 18)),
    h('button', {
      class: 'todo-text', type: 'button',
      onclick: (e) => { e.stopPropagation(); if (opts.compact) app.go('todo'); else editTodo(it); },
    }, h('span', {}, it.text), tag, age && h('span', { class: 'todo-age' }, age)),
    it.proof && h('button', {
      class: 'proof-thumb', type: 'button', 'aria-label': 'See proof photo',
      onclick: (e) => { e.stopPropagation(); viewProof(it); },
    }, photo(it.proof)));
}

function render(root) {
  const open = openTodos();
  // Homework first, soonest deadline first. Everything else stays in the order you added it.
  open.sort((a, b) => (b.hw ? 1 : 0) - (a.hw ? 1 : 0) || (a.hw && b.hw ? deadline(a) - deadline(b) : 0));
  const today = doneToday();
  const before = doneBefore();
  const hwLeft = open.filter((i) => i.hw).length;

  root.append(pageHead('To-do'));
  root.append(h('div', { class: 'sub muted', style: { margin: '-8px 2px 14px' } },
    open.length ? `${open.length} left to do${hwLeft ? ` · ${hwLeft} homework` : ''}${today.length ? ` · ${today.length} done today` : ''}` : today.length ? `All done today 🎉` : 'Add the things you want to get done.'));

  // Add box
  const input = h('input', { class: 'input', type: 'text', placeholder: homeworkMode ? 'What homework?' : 'Add something to do…', maxlength: 200, enterkeyhint: 'done' });
  const add = () => {
    if (addTodo(input.value, homeworkMode)) {
      app.render();
      // Keep the keyboard up so you can add a few in a row.
      const next = document.querySelector('.todo-add input');
      if (next) next.focus();
    }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  root.append(h('div', { class: 'todo-add' }, input,
    h('button', { class: 'icon-btn todo', type: 'button', 'aria-label': 'Add', onclick: add }, icon('plus'))));
  root.append(h('div', { class: 'hw-switch-row' },
    h('button', {
      class: 'chip' + (homeworkMode ? ' on' : ''), type: 'button',
      onclick: () => { homeworkMode = !homeworkMode; app.render(); const i = document.querySelector('.todo-add input'); if (i) i.focus(); },
    }, homeworkMode ? '📚 Homework: on' : '📚 Homework'),
    h('span', { class: 'small muted' }, homeworkMode ? 'Due 11 PM tonight · needs a photo to check off' : 'Turn on for homework')));

  if (open.length) {
    root.append(h('div', { class: 'card todo-list' }, open.map((it) => todoRow(it))));
  } else if (!today.length) {
    root.append(h('div', { class: 'empty' },
      h('div', { class: 'empty-emoji' }, '📝'),
      h('h3', {}, 'Nothing on your list'),
      h('p', {}, 'Type something above and tap +. Whatever you don\'t finish stays here until you check it off.')));
  }

  if (today.length) {
    root.append(h('h3', { class: 'todo-head' }, 'Done today'),
      h('div', { class: 'card todo-list' }, today.map((it) => todoRow(it))));
  }

  if (before.length) {
    const list = h('div', { class: 'card todo-list', hidden: true },
      before.map((it) => h('div', { class: 'todo-old' },
        h('span', {}, it.hw ? '📚 ' : '', it.text),
        h('span', { class: 'row', style: { gap: '8px' } },
          it.late && h('span', { class: 'hw-tag late' }, 'late'),
          h('span', { class: 'todo-age' }, doneLabel(it.done)),
          it.proof && h('button', { class: 'proof-thumb small', type: 'button', 'aria-label': 'See proof photo', onclick: () => viewProof(it) }, photo(it.proof))))),
      h('button', { class: 'btn ghost small block', type: 'button', style: { marginTop: '8px' }, onclick: () => {
        if (before.some((i) => i.proof) && !confirm('Clear this list? The proof photos will be deleted too.')) return;
        removeItems((i) => i.done && i.done !== dateKey());
        save(); app.render(); toast('Cleared');
      } }, 'Clear this list'));
    const toggle = h('button', { class: 'todo-head todo-toggle', type: 'button', onclick: () => {
      list.hidden = !list.hidden;
      toggle.querySelector('.ic').style.transform = list.hidden ? '' : 'rotate(90deg)';
    } }, `Done before (${before.length})`, icon('right', 18));
    root.append(toggle, list);
  }
}

// Small card for the Today page.
export function todoCard() {
  const open = openTodos();
  open.sort((a, b) => (b.hw ? 1 : 0) - (a.hw ? 1 : 0) || (a.hw && b.hw ? deadline(a) - deadline(b) : 0));
  const shown = open.slice(0, 4);
  const late = open.some((i) => i.hw && Date.now() > deadline(i));
  return h('div', { class: 'card tap', onclick: () => app.go('todo') },
    h('div', { class: 'card-title' },
      h('div', { class: 'row' }, h('div', { class: 'home-badge todo' }, icon('list')), h('h3', {}, 'To-do')),
      open.length > 0 && h('span', { class: 'small ' + (late ? 'hw-late-text' : 'muted') }, late ? 'Homework late!' : `${open.length} left`)),
    shown.length
      ? [h('div', { class: 'todo-list' }, shown.map((it) => todoRow(it, { compact: true }))),
        open.length > shown.length && h('div', { class: 'small muted', style: { marginTop: '6px' } }, `+ ${open.length - shown.length} more`)]
      : [h('p', { class: 'muted small', style: { marginBottom: '12px' } }, doneToday().length ? 'All done for today 🎉' : 'Nothing on your list.'),
        h('button', { class: 'btn todo soft block', type: 'button', onclick: (e) => { e.stopPropagation(); app.go('todo'); } }, 'Add a to-do')]);
}

// For backups: the proof photos to save along with your data.
export const proofPhotoIds = () => T().items.filter((i) => i.proof).map((i) => i.proof);

export default { id: 'todo', label: 'To-do', icon: 'list', render };
