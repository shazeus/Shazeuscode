import * as Schema from "effect/Schema";
import { readLocalStorageValue, subscribeLocalStorageKey } from "./hooks/useLocalStorage";

export const MOTION_WALLPAPER_STORAGE_KEY = "t3code:motion-wallpaper-playing";
export const DEFAULT_MOTION_WALLPAPER_PLAYING = true;

export function startMotionWallpaperPreference(root: Pick<HTMLElement, "dataset">): () => void {
  const apply = () => {
    const playing = readLocalStorageValue(
      MOTION_WALLPAPER_STORAGE_KEY,
      DEFAULT_MOTION_WALLPAPER_PLAYING,
      Schema.Boolean,
    );
    if (playing) delete root.dataset.scodeMotionWallpaper;
    else root.dataset.scodeMotionWallpaper = "paused";
  };
  apply();
  return subscribeLocalStorageKey(MOTION_WALLPAPER_STORAGE_KEY, apply);
}
