import * as Schema from "effect/Schema";
import { readLocalStorageValue, subscribeLocalStorageKey } from "./hooks/useLocalStorage";

export const PHOTO_WALLPAPER_STORAGE_KEY = "t3code:photo-wallpaper";
export const ILLUSTRATED_WALLPAPER_STORAGE_KEY = "shazeuscode:illustrated-wallpaper";
export const DEFAULT_PHOTO_WALLPAPER = "standard";
export const PHOTO_WALLPAPER_LEVELS = ["hidden", "subtle", "standard", "vivid"] as const;
export const PhotoWallpaperPreference = Schema.Literals(PHOTO_WALLPAPER_LEVELS);
export type PhotoWallpaperPreference = typeof PhotoWallpaperPreference.Type;

export function startWallpaperPreferences(root: Pick<HTMLElement, "dataset">): () => void {
  const preferences = [
    [PHOTO_WALLPAPER_STORAGE_KEY, "scodePhotoWallpaper"],
    [ILLUSTRATED_WALLPAPER_STORAGE_KEY, "scodeIllustratedWallpaper"],
  ] as const;
  const subscriptions = preferences.map(([key, attribute]) => {
    const apply = () => {
      const preference = readLocalStorageValue(
        key,
        DEFAULT_PHOTO_WALLPAPER,
        PhotoWallpaperPreference,
      );
      if (root.dataset[attribute] !== preference) root.dataset[attribute] = preference;
    };
    apply();
    return subscribeLocalStorageKey(key, apply);
  });
  return () => subscriptions.forEach((unsubscribe) => unsubscribe());
}
