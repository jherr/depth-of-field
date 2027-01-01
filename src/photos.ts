// Taking, storing and playing back photos from the simulated camera monitor.

export type PhotoMeta = {
  focalLength: number; // mm
  aperture: number;
  shutter: string; // e.g. "1/500"
  iso: string;
  distance: string; // formatted focus distance
  gear?: string; // camera / lens names, if picked
};

export type Photo = {
  id: string;
  createdAt: number; // ms since epoch
  blob: Blob;
  meta: PhotoMeta;
};

/**
 * Render the monitor SVG to a JPEG, without the on-screen overlays
 * (grid, AF box, HUD text), which carry data-hud.
 */
export async function captureSvg(svg: SVGSVGElement, scale = 6): Promise<Blob> {
  const vb = svg.viewBox.baseVal;
  const w = Math.round(vb.width * scale);
  const h = Math.round(vb.height * scale);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[data-hud]").forEach((n) => n.remove());
  clone.removeAttribute("style");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(w));
  clone.setAttribute("height", String(h));

  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Could not encode photo"))),
        "image/jpeg",
        0.92
      )
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ── Storage: IndexedDB, falling back to memory if the browser refuses it ──

const DB_NAME = "dof-photos";
const STORE = "photos";
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE))
          req.result.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(null);
        try {
          const req = fn(db.transaction(STORE, mode).objectStore(STORE));
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

export async function loadPhotos(): Promise<Photo[]> {
  const all = (await run<Photo[]>("readonly", (s) => s.getAll())) ?? [];
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function savePhoto(photo: Photo): Promise<void> {
  await run("readwrite", (s) => s.put(photo));
}

export async function deletePhoto(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
}

export function newPhotoId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ── Shutter sound: two short filtered noise clicks (mirror up / down) ──

let audioCtx: AudioContext | null = null;

export function playShutterSound() {
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    audioCtx ??= new AC();
    const ctx = audioCtx;
    void ctx.resume();
    const click = (at: number, gain: number) => {
      const len = Math.floor(ctx.sampleRate * 0.045);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++)
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2400;
      filter.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start(ctx.currentTime + at);
    };
    click(0, 0.6);
    click(0.07, 0.45);
  } catch {
    /* audio unavailable */
  }
}

export function photoFileName(p: Photo) {
  const d = new Date(p.createdAt);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `DOF_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`;
}
