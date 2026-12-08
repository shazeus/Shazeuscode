import * as Schema from "effect/Schema";
import { readLocalStorageValue, subscribeLocalStorageKey } from "./hooks/useLocalStorage";

export const PHOTO_WALLPAPER_STORAGE_KEY = "t3code:photo-wallpaper";
export const DEFAULT_PHOTO_WALLPAPER = "standard";
export const PHOTO_WALLPAPER_LEVELS = ["hidden", "subtle", "standard", "vivid"] as const;
export const PhotoWallpaperPreference = Schema.Literals(PHOTO_WALLPAPER_LEVELS);
export type PhotoWallpaperPreference = typeof PhotoWallpaperPreference.Type;

export function startPhotoWallpaperPreference(root: Pick<HTMLElement, "dataset">): () => void {
  const apply = () => {
    const preference = readLocalStorageValue(
      PHOTO_WALLPAPER_STORAGE_KEY,
      DEFAULT_PHOTO_WALLPAPER,
      PhotoWallpaperPreference,
    );
    if (root.dataset.scodePhotoWallpaper !== preference) {
      root.dataset.scodePhotoWallpaper = preference;
    }
  };
  apply();
  return subscribeLocalStorageKey(PHOTO_WALLPAPER_STORAGE_KEY, apply);
}
