import {
  IMAGE_DIMENSIONS_HEADER_BYTES,
  readImageDimensions,
} from "@t3tools/shared/imageDimensions";

const fileTypes = ["image/jpeg", "image/png", "image/webp"];
export const LOCAL_WALLPAPER_FILE_TYPES = fileTypes.join(",");

const databaseName = "shazeuscode:local-wallpaper";
const storeName = "images";
const imageKey = "workspace";
const imageVariable = "--scode-local-wallpaper-image";
const maxFileBytes = 32 * 1024 * 1024;
const maxInputPixels = 64_000_000;
const maxOutputPixels = 3840 * 2160;
const maxOutputEdge = 3840;

type WallpaperSnapshot = {
  readonly url: string | null;
  readonly status: "loading" | "ready" | "saving";
  readonly error?: "image" | "storage";
};

let current: WallpaperSnapshot = { url: null, status: "loading" };
let restoring: Promise<void> | undefined;
const listeners = new Set<() => void>();

function update(next: WallpaperSnapshot): void {
  const previousUrl = current.url;
  current = next;
  for (const listener of listeners) listener();
  if (previousUrl && previousUrl !== next.url) URL.revokeObjectURL(previousUrl);
}

export function subscribeLocalWallpaper(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLocalWallpaperSnapshot(): WallpaperSnapshot {
  return current;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.addEventListener("upgradeneeded", () => {
      request.result.createObjectStore(storeName);
    });
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
    request.addEventListener("blocked", () => {
      request.addEventListener("success", () => request.result.close());
      reject(new Error("Wallpaper storage is blocked."));
    });
  });
}

async function withImageStore<A>(
  mode: IDBTransactionMode,
  access: (store: IDBObjectStore) => IDBRequest<A>,
): Promise<A> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = access(transaction.objectStore(storeName));
      transaction.addEventListener("complete", () => resolve(request.result));
      transaction.addEventListener("abort", () => reject(transaction.error));
    });
  } finally {
    database.close();
  }
}

async function prepareWallpaper(file: File): Promise<Blob> {
  if (file.size === 0 || file.size > maxFileBytes || !fileTypes.includes(file.type)) {
    throw new Error("Unsupported wallpaper image.");
  }
  const header = readImageDimensions(
    new Uint8Array(await file.slice(0, IMAGE_DIMENSIONS_HEADER_BYTES).arrayBuffer()),
  );
  if (!header || header.width * header.height > maxInputPixels) {
    throw new Error("Unsupported wallpaper dimensions.");
  }

  const { createCanvas, encodeCanvasOnThisThread, readImageColorSpace } =
    await import("./lib/imageCanvas");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(
      1,
      maxOutputEdge / Math.max(bitmap.width, bitmap.height),
      Math.sqrt(maxOutputPixels / (bitmap.width * bitmap.height)),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const colorSpace = await readImageColorSpace(file);
    const surface = createCanvas(width, height, colorSpace);
    if (!surface) throw new Error("Wallpaper canvas is unavailable.");
    surface.context.imageSmoothingQuality = "high";
    surface.context.drawImage(bitmap, 0, 0, width, height);
    const image = await encodeCanvasOnThisThread(surface.canvas, colorSpace, 0.9, "image/webp");
    if (!image) throw new Error("Could not encode the wallpaper.");
    return image;
  } finally {
    bitmap.close();
  }
}

/** The saved wallpaper is an encoded image in this browser profile's local storage database. */
export async function setLocalWallpaper(file: File | null): Promise<boolean> {
  if (current.status !== "ready") return false;
  const previousUrl = current.url;
  update({ url: previousUrl, status: "saving" });

  let image: Blob | null;
  try {
    image = file ? await prepareWallpaper(file) : null;
  } catch {
    update({ url: previousUrl, status: "ready", error: "image" });
    return false;
  }

  let url: string | null = null;
  try {
    if (image) {
      url = URL.createObjectURL(image);
      await withImageStore("readwrite", (store) => store.put(image, imageKey));
    } else {
      await withImageStore("readwrite", (store) => store.delete(imageKey));
    }
    update({ url, status: "ready" });
    return true;
  } catch {
    if (url) URL.revokeObjectURL(url);
    update({ url: previousUrl, status: "ready", error: "storage" });
    return false;
  }
}

export function startLocalWallpaper(root: HTMLElement): () => void {
  const apply = () => {
    if (current.url) {
      root.style.setProperty(imageVariable, `url("${current.url}")`);
      root.dataset.scodeLocalWallpaper = "";
    } else {
      root.style.removeProperty(imageVariable);
      delete root.dataset.scodeLocalWallpaper;
    }
  };
  const unsubscribe = subscribeLocalWallpaper(apply);
  apply();
  if (!restoring && current.status !== "saving") {
    update({ url: current.url, status: "loading" });
    restoring = withImageStore<unknown>("readonly", (store) => store.get(imageKey))
      .then((image) => {
        const url =
          image instanceof Blob && image.type === "image/webp" ? URL.createObjectURL(image) : null;
        update({ url, status: "ready" });
      })
      .catch(() => {
        update({ url: current.url, status: "ready", error: "storage" });
      })
      .finally(() => {
        restoring = undefined;
      });
  }
  return () => {
    unsubscribe();
    root.style.removeProperty(imageVariable);
    delete root.dataset.scodeLocalWallpaper;
  };
}
