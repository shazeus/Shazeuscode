import {
  IMAGE_DIMENSIONS_HEADER_BYTES,
  readImageDimensions,
} from "@t3tools/shared/imageDimensions";
import { randomUUID } from "./lib/utils";

const fileTypes = ["image/jpeg", "image/png", "image/webp"];
export const LOCAL_WALLPAPER_FILE_TYPES = fileTypes.join(",");

const databaseName = "shazeuscode:local-wallpaper";
const storeName = "images";
const imageKey = "workspace";
const imageVariable = "--scode-local-wallpaper-image";
const positionVariable = "--scode-local-wallpaper-position";
const maxFileBytes = 32 * 1024 * 1024;
const maxInputPixels = 64_000_000;
const maxOutputPixels = 3840 * 2160;
const maxOutputEdge = 3840;

export type LocalWallpaperPosition = { readonly x: number; readonly y: number };
export const DEFAULT_LOCAL_WALLPAPER_POSITION = { x: 50, y: 50 } as const;

type SavedWallpaper = {
  readonly image: Blob;
  readonly imageId: string | null;
  readonly position: LocalWallpaperPosition;
};

type WallpaperSnapshot = {
  readonly url: string | null;
  readonly imageId: string | null;
  readonly position: LocalWallpaperPosition;
  readonly status: "loading" | "ready" | "saving";
  readonly error?: "image" | "storage";
};

let current: WallpaperSnapshot = {
  url: null,
  imageId: null,
  position: DEFAULT_LOCAL_WALLPAPER_POSITION,
  status: "loading",
};
let restoring: Promise<void> | undefined;
const listeners = new Set<() => void>();

export function formatLocalWallpaperPosition({ x, y }: LocalWallpaperPosition): string {
  return `${x}% ${y}%`;
}

function normalizeCoordinate(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 50;
}

function readSavedWallpaper(value: unknown): SavedWallpaper | null {
  if (value instanceof Blob && value.type === "image/webp") {
    return { image: value, imageId: null, position: DEFAULT_LOCAL_WALLPAPER_POSITION };
  }
  if (
    typeof value !== "object" ||
    value === null ||
    !("image" in value) ||
    !(value.image instanceof Blob) ||
    value.image.type !== "image/webp"
  ) {
    return null;
  }
  const position = "position" in value ? value.position : null;
  const coordinates = position !== null && typeof position === "object" ? position : {};
  return {
    image: value.image,
    imageId: "imageId" in value && typeof value.imageId === "string" ? value.imageId : null,
    position: {
      x: normalizeCoordinate("x" in coordinates ? coordinates.x : undefined),
      y: normalizeCoordinate("y" in coordinates ? coordinates.y : undefined),
    },
  };
}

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

/** The saved wallpaper stays in this browser profile's local database. */
export async function setLocalWallpaper(file: File | null): Promise<boolean> {
  if (current.status !== "ready") return false;
  const { url, imageId, position } = current;
  const previous = { url, imageId, position };
  update({ ...previous, status: "saving" });

  let image: Blob | null;
  try {
    image = file ? await prepareWallpaper(file) : null;
  } catch {
    update({ ...previous, status: "ready", error: "image" });
    return false;
  }

  let nextUrl: string | null = null;
  try {
    const nextPosition = DEFAULT_LOCAL_WALLPAPER_POSITION;
    const nextImageId = image ? randomUUID() : null;
    if (image) {
      nextUrl = URL.createObjectURL(image);
      const record: SavedWallpaper = { image, imageId: nextImageId, position: nextPosition };
      await withImageStore("readwrite", (store) => store.put(record, imageKey));
    } else {
      await withImageStore("readwrite", (store) => store.delete(imageKey));
    }
    update({ url: nextUrl, imageId: nextImageId, position: nextPosition, status: "ready" });
    return true;
  } catch {
    if (nextUrl) URL.revokeObjectURL(nextUrl);
    update({ ...previous, status: "ready", error: "storage" });
    return false;
  }
}

export async function setLocalWallpaperPosition(
  url: string,
  position: LocalWallpaperPosition,
): Promise<boolean> {
  if (current.status !== "ready" || current.url !== url) return false;
  const { imageId, position: previousPosition } = current;
  const normalized = { x: normalizeCoordinate(position.x), y: normalizeCoordinate(position.y) };
  update({ url, imageId, position: previousPosition, status: "saving" });

  try {
    let written = false;
    await withImageStore<unknown>("readwrite", (store) => {
      const request = store.get(imageKey);
      request.addEventListener("success", () => {
        const record = readSavedWallpaper(request.result);
        // A different window may have replaced or removed the image while this one was open.
        if (!record || record.imageId !== imageId) return;
        store.put({ ...record, position: normalized }, imageKey);
        written = true;
      });
      return request;
    });
    if (!written) throw new Error("Wallpaper changed while editing its position.");
    update({ url, imageId, position: normalized, status: "ready" });
    return true;
  } catch {
    update({ url, imageId, position: previousPosition, status: "ready", error: "storage" });
    return false;
  }
}

export function startLocalWallpaper(root: HTMLElement): () => void {
  const apply = () => {
    if (current.url) {
      root.style.setProperty(imageVariable, `url("${current.url}")`);
      root.style.setProperty(positionVariable, formatLocalWallpaperPosition(current.position));
      root.dataset.scodeLocalWallpaper = "";
    } else {
      root.style.removeProperty(imageVariable);
      root.style.removeProperty(positionVariable);
      delete root.dataset.scodeLocalWallpaper;
    }
  };
  const unsubscribe = subscribeLocalWallpaper(apply);
  apply();
  if (!restoring && current.status !== "saving") {
    const { url, imageId, position } = current;
    const previous = { url, imageId, position };
    update({ ...previous, status: "loading" });
    restoring = withImageStore<unknown>("readonly", (store) => store.get(imageKey))
      .then((value) => {
        const record = readSavedWallpaper(value);
        update({
          url: record ? URL.createObjectURL(record.image) : null,
          imageId: record?.imageId ?? null,
          position: record?.position ?? DEFAULT_LOCAL_WALLPAPER_POSITION,
          status: "ready",
        });
      })
      .catch(() => {
        update({ ...previous, status: "ready", error: "storage" });
      })
      .finally(() => {
        restoring = undefined;
      });
  }
  return () => {
    unsubscribe();
    root.style.removeProperty(imageVariable);
    root.style.removeProperty(positionVariable);
    delete root.dataset.scodeLocalWallpaper;
  };
}
