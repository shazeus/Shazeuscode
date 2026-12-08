import { useLocale } from "gt-react";
import { Trash2Icon, UploadIcon } from "lucide-react";
import { useId, useRef, useSyncExternalStore, type RefObject } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import {
  getLocalWallpaperSnapshot,
  LOCAL_WALLPAPER_FILE_TYPES,
  setLocalWallpaper,
  subscribeLocalWallpaper,
} from "../../localWallpaper";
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

export function LocalWallpaperSetting() {
  const copy = getThemeGalleryCopy(useLocale());
  const titleId = useId();
  const intensityId = useId();
  const input = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const { url, status, error } = useSyncExternalStore(
    subscribeLocalWallpaper,
    getLocalWallpaperSnapshot,
    getLocalWallpaperSnapshot,
  );
  const [preference, setPreference] = usePhotoWallpaperPreference();
  const available = status === "ready";

  return (
    <section
      aria-labelledby={titleId}
      className="space-y-3 rounded-xl border border-border/70 bg-card/60 px-3 py-3 sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          <img alt="" className="aspect-video w-24 shrink-0 rounded-md object-cover" src={url} />
        ) : null}
        <div className="min-w-40 flex-1">
          <h4 className="text-sm font-medium text-foreground" id={titleId}>
            {copy.localWallpaper}
          </h4>
          <p className="mt-0.5 text-xs text-muted-foreground">{copy.localWallpaperDescription}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <input
            ref={input}
            accept={LOCAL_WALLPAPER_FILE_TYPES}
            hidden
            type="file"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file || !available) return;
              void setLocalWallpaper(file).then((saved) => {
                if (saved) {
                  setPreference((current) =>
                    current === "hidden" ? DEFAULT_PHOTO_WALLPAPER : current,
                  );
                }
              });
            }}
          />
          <Button
            ref={choose}
            aria-disabled={!available}
            size="sm-touch"
            variant="outline"
            onClick={() => {
              if (available) input.current?.click();
            }}
          >
            <UploadIcon />
            {url ? copy.changeLocalWallpaper : copy.chooseLocalWallpaper}
          </Button>
          {url ? (
            <Button
              aria-disabled={!available}
              size="sm-touch"
              variant="ghost"
              onClick={() => {
                if (!available) return;
                void setLocalWallpaper(null).then((removed) => {
                  if (removed) choose.current?.focus({ preventScroll: true });
                });
              }}
            >
              <Trash2Icon />
              {copy.removeLocalWallpaper}
            </Button>
          ) : null}
        </div>
      </div>
      {url ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <span className="text-xs font-medium text-muted-foreground" id={intensityId}>
            {copy.wallpaper}
          </span>
          <div className="w-36">
            <PhotoWallpaperLevelSelect
              labelId={intensityId}
              onChange={setPreference}
              preference={preference}
            />
          </div>
        </div>
      ) : null}
      {status === "saving" ? (
        <p className="text-xs text-muted-foreground" role="status">
          {copy.savingLocalWallpaper}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs text-destructive-foreground" role="alert">
          {error === "image" ? copy.localWallpaperImageError : copy.localWallpaperStorageError}
        </p>
      ) : null}
    </section>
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
