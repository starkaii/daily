// Clothing photos are stored in IndexedDB (it can hold much more than localStorage).

let dbPromise;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('daily-photos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction('photos', mode);
    const store = tx.objectStore('photos');
    const req = fn(store);
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
  }));
}

const urlCache = new Map();

export function putPhoto(id, blob) {
  if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
  return run('readwrite', (s) => s.put(blob, id));
}

export function getPhoto(id) {
  return run('readonly', (s) => s.get(id));
}

export function deletePhoto(id) {
  if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
  return run('readwrite', (s) => s.delete(id));
}

export function clearPhotos() {
  urlCache.forEach((u) => URL.revokeObjectURL(u));
  urlCache.clear();
  return run('readwrite', (s) => s.clear());
}

export async function photoURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await getPhoto(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

// Shrinks a camera photo so it doesn't eat storage. Returns a JPEG Blob.
export function resizeImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const src = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(src);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('Could not read photo')); };
    img.src = src;
  });
}

export const blobToDataURL = (blob) => new Promise((resolve) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.readAsDataURL(blob);
});

export const dataURLToBlob = (url) => fetch(url).then((r) => r.blob());
