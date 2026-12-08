import { useLocale } from "gt-react";
import { useId } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import {
  DEFAULT_PHOTO_WALLPAPER,
  PHOTO_WALLPAPER_LEVELS,
  PHOTO_WALLPAPER_STORAGE_KEY,
  PhotoWallpaperPreference,
} from "../../photoWallpaperPreference";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { getThemeGalleryCopy } from "./themeGallery";

export function PhotoWallpaperSetting() {
  const copy = getThemeGalleryCopy(useLocale());
  const labelId = useId();
  const descriptionId = useId();
  const [preference, setPreference] = useLocalStorage(
    PHOTO_WALLPAPER_STORAGE_KEY,
    DEFAULT_PHOTO_WALLPAPER,
    PhotoWallpaperPreference,
  );

  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground" id={labelId}>
          {copy.wallpaper}
        </div>
        <p className="text-xs text-muted-foreground" id={descriptionId}>
          {copy.wallpaperScope}
        </p>
      </div>
      <div className="w-full @min-[28rem]/theme-library:w-40">
        <Select
          value={preference}
          onValueChange={(value) => {
            if (value !== null) setPreference(value);
          }}
        >
          <SelectTrigger aria-describedby={descriptionId} aria-labelledby={labelId}>
            <SelectValue>{copy.wallpaperLevels[preference]}</SelectValue>
          </SelectTrigger>
          <SelectPopup>
            {PHOTO_WALLPAPER_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {copy.wallpaperLevels[level]}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </div>
    </div>
  );
}
