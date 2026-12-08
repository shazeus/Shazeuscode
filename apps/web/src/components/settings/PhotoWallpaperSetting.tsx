import { useLocale } from "gt-react";
import { useId, useRef, type RefObject } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import {
  DEFAULT_PHOTO_WALLPAPER,
  PHOTO_WALLPAPER_LEVELS,
  PHOTO_WALLPAPER_STORAGE_KEY,
  PhotoWallpaperPreference,
} from "../../photoWallpaperPreference";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Button } from "../ui/button";
import { getThemeGalleryCopy } from "./themeGallery";

function usePhotoWallpaperPreference() {
  return useLocalStorage(
    PHOTO_WALLPAPER_STORAGE_KEY,
    DEFAULT_PHOTO_WALLPAPER,
    PhotoWallpaperPreference,
  );
}

function PhotoWallpaperLevelSelect({
  preference,
  onChange,
  labelId,
  descriptionId,
  triggerRef,
}: {
  preference: PhotoWallpaperPreference;
  onChange: (preference: PhotoWallpaperPreference) => void;
  labelId: string;
  descriptionId?: string;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const copy = getThemeGalleryCopy(useLocale());
  return (
    <Select
      value={preference}
      onValueChange={(value) => {
        if (value !== null) onChange(value);
      }}
    >
      <SelectTrigger aria-describedby={descriptionId} aria-labelledby={labelId} ref={triggerRef}>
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
  );
}

export function PhotoWallpaperSetting() {
  const copy = getThemeGalleryCopy(useLocale());
  const labelId = useId();
  const descriptionId = useId();
  const [preference, setPreference] = usePhotoWallpaperPreference();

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
        <PhotoWallpaperLevelSelect
          descriptionId={descriptionId}
          labelId={labelId}
          onChange={setPreference}
          preference={preference}
        />
      </div>
    </div>
  );
}

export function PhotoWallpaperPreviewSetting({
  trial,
  onTrialChange,
}: {
  trial: PhotoWallpaperPreference | null;
  onTrialChange: (preference: PhotoWallpaperPreference | null) => void;
}) {
  const copy = getThemeGalleryCopy(useLocale());
  const labelId = useId();
  const selectTrigger = useRef<HTMLButtonElement>(null);
  const [savedPreference, setSavedPreference] = usePhotoWallpaperPreference();
  const preference = trial ?? savedPreference;

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <span className="shrink-0 text-xs font-medium text-muted-foreground" id={labelId}>
        {copy.wallpaperPreviewIntensity}
      </span>
      <div className="w-36">
        <PhotoWallpaperLevelSelect
          labelId={labelId}
          onChange={(level) => onTrialChange(level === savedPreference ? null : level)}
          preference={preference}
          triggerRef={selectTrigger}
        />
      </div>
      {preference !== savedPreference ? (
        <Button
          size="sm-touch"
          variant="outline"
          onClick={() => {
            selectTrigger.current?.focus({ preventScroll: true });
            setSavedPreference(preference);
            onTrialChange(null);
          }}
        >
          {copy.saveWallpaperIntensity}
        </Button>
      ) : null}
    </div>
  );
}
