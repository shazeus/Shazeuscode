import * as Schema from "effect/Schema";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { writeLocalStorageValue } from "./hooks/useLocalStorage";
import {
  DEFAULT_MOTION_WALLPAPER_PLAYING,
  MOTION_WALLPAPER_STORAGE_KEY,
  startMotionWallpaperPreference,
} from "./motionWallpaperPreference";
import {
  DEFAULT_PHOTO_WALLPAPER,
  ILLUSTRATED_WALLPAPER_STORAGE_KEY,
  PHOTO_WALLPAPER_STORAGE_KEY,
  PhotoWallpaperPreference,
  startWallpaperPreferences,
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
  const stop = startWallpaperPreferences(firstDocument);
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
  const stopNext = startWallpaperPreferences(nextDocument);
  expect(nextDocument.dataset.scodePhotoWallpaper).toBe("vivid");
  stopNext();
});

it("responds to cross-tab changes and falls back to standard for invalid settings", () => {
  const { storedValues, events } = stubStorage();
  const documentRoot = { dataset: {} as DOMStringMap };
  const stop = startWallpaperPreferences(documentRoot);
  const changeFromAnotherTab = (serializedValue: string) => {
    storedValues.set(PHOTO_WALLPAPER_STORAGE_KEY, serializedValue);
    events.dispatchEvent(Object.assign(new Event("storage"), { key: PHOTO_WALLPAPER_STORAGE_KEY }));
  };

  changeFromAnotherTab('"hidden"');
  expect(documentRoot.dataset.scodePhotoWallpaper).toBe("hidden");
  expect(documentRoot.dataset.scodeIllustratedWallpaper).toBe("standard");

  storedValues.set(ILLUSTRATED_WALLPAPER_STORAGE_KEY, '"vivid"');
  events.dispatchEvent(
    Object.assign(new Event("storage"), { key: ILLUSTRATED_WALLPAPER_STORAGE_KEY }),
  );
  expect(documentRoot.dataset.scodeIllustratedWallpaper).toBe("vivid");
  expect(documentRoot.dataset.scodePhotoWallpaper).toBe("hidden");

  vi.spyOn(console, "error").mockImplementation(() => {});
  changeFromAnotherTab('"unknown"');
  expect(documentRoot.dataset.scodePhotoWallpaper).toBe("standard");
  stop();
});

it("starts motion by default and restores a device-local pause across reloads and tabs", () => {
  const { storedValues, events } = stubStorage();
  const firstDocument = { dataset: {} as DOMStringMap };
  const stop = startMotionWallpaperPreference(firstDocument);
  expect(firstDocument.dataset.scodeMotionWallpaper).toBeUndefined();

  writeLocalStorageValue(
    MOTION_WALLPAPER_STORAGE_KEY,
    false,
    DEFAULT_MOTION_WALLPAPER_PLAYING,
    Schema.Boolean,
  );
  expect(storedValues.get(MOTION_WALLPAPER_STORAGE_KEY)).toBe("false");
  expect(firstDocument.dataset.scodeMotionWallpaper).toBe("paused");
  stop();

  const nextDocument = { dataset: {} as DOMStringMap };
  const stopNext = startMotionWallpaperPreference(nextDocument);
  expect(nextDocument.dataset.scodeMotionWallpaper).toBe("paused");
  storedValues.set(MOTION_WALLPAPER_STORAGE_KEY, "true");
  events.dispatchEvent(Object.assign(new Event("storage"), { key: MOTION_WALLPAPER_STORAGE_KEY }));
  expect(nextDocument.dataset.scodeMotionWallpaper).toBeUndefined();
  stopNext();
});
