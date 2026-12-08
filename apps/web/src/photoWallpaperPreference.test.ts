import { afterEach, expect, it, vi } from "vite-plus/test";
import { writeLocalStorageValue } from "./hooks/useLocalStorage";
import {
  DEFAULT_PHOTO_WALLPAPER,
  PHOTO_WALLPAPER_STORAGE_KEY,
  PhotoWallpaperPreference,
  startPhotoWallpaperPreference,
} from "./photoWallpaperPreference";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubStorage() {
  const storedValues = new Map<string, string>();
  const events = new EventTarget();
  vi.stubGlobal(
    "window",
    Object.assign(events, {
      localStorage: {
        getItem: (key: string) => storedValues.get(key) ?? null,
        setItem: (key: string, value: string) => storedValues.set(key, value),
      },
    }),
  );
  return { storedValues, events };
}

it("starts at standard and restores a persisted photo setting before the first render", () => {
  const { storedValues } = stubStorage();
  const firstDocument = { dataset: {} as DOMStringMap };
  const stop = startPhotoWallpaperPreference(firstDocument);
  expect(firstDocument.dataset.scodePhotoWallpaper).toBe("standard");

  writeLocalStorageValue(
    PHOTO_WALLPAPER_STORAGE_KEY,
    "vivid",
    DEFAULT_PHOTO_WALLPAPER,
    PhotoWallpaperPreference,
  );
  expect(firstDocument.dataset.scodePhotoWallpaper).toBe("vivid");
  expect(storedValues.get(PHOTO_WALLPAPER_STORAGE_KEY)).toBe('"vivid"');
  stop();

  const nextDocument = { dataset: {} as DOMStringMap };
  const stopNext = startPhotoWallpaperPreference(nextDocument);
  expect(nextDocument.dataset.scodePhotoWallpaper).toBe("vivid");
  stopNext();
});

it("responds to cross-tab changes and falls back to standard for invalid settings", () => {
  const { storedValues, events } = stubStorage();
  const documentRoot = { dataset: {} as DOMStringMap };
  const stop = startPhotoWallpaperPreference(documentRoot);
  const changeFromAnotherTab = (serializedValue: string) => {
    storedValues.set(PHOTO_WALLPAPER_STORAGE_KEY, serializedValue);
    events.dispatchEvent(Object.assign(new Event("storage"), { key: PHOTO_WALLPAPER_STORAGE_KEY }));
  };

  changeFromAnotherTab('"hidden"');
  expect(documentRoot.dataset.scodePhotoWallpaper).toBe("hidden");

  vi.spyOn(console, "error").mockImplementation(() => {});
  changeFromAnotherTab('"unknown"');
  expect(documentRoot.dataset.scodePhotoWallpaper).toBe("standard");
  stop();
});
