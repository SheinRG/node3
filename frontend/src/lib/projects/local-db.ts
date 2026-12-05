/**
 * Local demo mode storage. When Supabase isn't configured, projects and their
 * photos live in this browser's IndexedDB so the whole app still works.
 */

const DB_NAME = "facade-local";
const DB_VERSION = 1;
const PROJECTS = "projects";
const IMAGES = "images";

/** A fixed, valid UUID used as the owner of every local project. */
export const LOCAL_USER_ID = "00000000-0000-4000-8000-000000000001";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("This browser can't store projects locally."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(IMAGES)) db.createObjectStore(IMAGES);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Couldn't open local storage."));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function wrap<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local storage request failed."));
  });
}

async function store(name: string, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const db = await openDb();
  return db.transaction(name, mode).objectStore(name);
}

export async function getAllRows(): Promise<unknown[]> {
  return wrap((await store(PROJECTS, "readonly")).getAll());
}

export async function getRow(id: string): Promise<unknown> {
  return wrap((await store(PROJECTS, "readonly")).get(id));
}

export async function putRow(row: { id: string }): Promise<void> {
  await wrap((await store(PROJECTS, "readwrite")).put(row));
}

export async function deleteRow(id: string): Promise<void> {
  await wrap((await store(PROJECTS, "readwrite")).delete(id));
}

export async function getImage(path: string): Promise<Blob | null> {
  const value: unknown = await wrap((await store(IMAGES, "readonly")).get(path));
  return value instanceof Blob ? value : null;
}

export async function putImage(path: string, blob: Blob): Promise<void> {
  await wrap((await store(IMAGES, "readwrite")).put(blob, path));
  const cached = urlCache.get(path);
  if (cached) {
    URL.revokeObjectURL(cached.url);
    urlCache.delete(path);
  }
}

export async function deleteImagesUnder(folder: string): Promise<void> {
  const images = await store(IMAGES, "readwrite");
  const keys = await wrap(images.getAllKeys());
  for (const key of keys) {
    if (typeof key === "string" && key.startsWith(`${folder}/`)) images.delete(key);
  }
}

export async function copyImagesUnder(fromFolder: string, toFolder: string): Promise<void> {
  const keys = await wrap((await store(IMAGES, "readonly")).getAllKeys());
  for (const key of keys) {
    if (typeof key !== "string" || !key.startsWith(`${fromFolder}/`)) continue;
    const blob = await getImage(key);
    if (blob) await putImage(`${toFolder}/${key.slice(fromFolder.length + 1)}`, blob);
  }
}

/** Object URLs are cached per path so repeated lookups don't leak memory. */
const urlCache = new Map<string, { blob: Blob; url: string }>();

export async function localImageUrl(path: string): Promise<string | null> {
  const blob = await getImage(path);
  if (!blob) return null;
  const cached = urlCache.get(path);
  if (cached && cached.blob.size === blob.size && cached.blob.type === blob.type) return cached.url;
  if (cached) URL.revokeObjectURL(cached.url);
  const url = URL.createObjectURL(blob);
  urlCache.set(path, { blob, url });
  return url;
}
