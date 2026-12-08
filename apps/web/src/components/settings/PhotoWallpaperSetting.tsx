import { useLocale } from "gt-react";
import { Trash2Icon, UploadIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { observeResize } from "../../lib/observeResize";
import {
  DEFAULT_LOCAL_WALLPAPER_POSITION,
  formatLocalWallpaperPosition,
  getLocalWallpaperSnapshot,
  LOCAL_WALLPAPER_FILE_TYPES,
  type LocalWallpaperPosition,
  setLocalWallpaper,
  setLocalWallpaperPosition,
  subscribeLocalWallpaper,
} from "../../localWallpaper";
import {
  DEFAULT_PHOTO_WALLPAPER,
  ILLUSTRATED_WALLPAPER_STORAGE_KEY,
  PHOTO_WALLPAPER_LEVELS,
  PHOTO_WALLPAPER_STORAGE_KEY,
  PhotoWallpaperPreference,
} from "../../photoWallpaperPreference";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Button } from "../ui/button";
import { getThemeGalleryCopy } from "./themeGallery";

function useWallpaperPreference(kind: "photo" | "illustrated") {
  return useLocalStorage(
    kind === "photo" ? PHOTO_WALLPAPER_STORAGE_KEY : ILLUSTRATED_WALLPAPER_STORAGE_KEY,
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
  const [preference, setPreference] = useWallpaperPreference("photo");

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
  const { url, position, status, error } = useSyncExternalStore(
    subscribeLocalWallpaper,
    getLocalWallpaperSnapshot,
    getLocalWallpaperSnapshot,
  );
  const [preference, setPreference] = useWallpaperPreference("photo");
  const available = status === "ready";

  return (
    <section
      aria-labelledby={titleId}
      className="space-y-3 rounded-xl border border-border/70 bg-card/60 px-3 py-3 sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          <img
            alt=""
            className="aspect-video w-24 shrink-0 rounded-md object-cover"
            src={url}
            style={{ objectPosition: formatLocalWallpaperPosition(position) }}
          />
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
        <>
          <LocalWallpaperCrop available={available} key={url} position={position} url={url} />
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
        </>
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

function LocalWallpaperCrop({
  available,
  position,
  url,
}: {
  available: boolean;
  position: LocalWallpaperPosition;
  url: string;
}) {
  const copy = getThemeGalleryCopy(useLocale());
  const [draft, setDraft] = useState<LocalWallpaperPosition | null>(null);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const preview = draft ?? position;
  const changed = preview.x !== position.x || preview.y !== position.y;
  const centered =
    preview.x === DEFAULT_LOCAL_WALLPAPER_POSITION.x &&
    preview.y === DEFAULT_LOCAL_WALLPAPER_POSITION.y;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Observe the workspace DOM so the crop preview follows its aspect ratio as the window resizes.
  useEffect(() => {
    const workspace = document.querySelector("[data-scode-workspace]") ?? document.documentElement;
    return observeResize(workspace, ([entry]) => {
      const width = entry?.contentRect.width || document.documentElement.clientWidth;
      const height = entry?.contentRect.height || document.documentElement.clientHeight;
      if (width && height) setAspectRatio(width / height);
    });
  }, []);

  return (
    <details className="border-t border-border/60 pt-1.5">
      <summary className="-mx-1 w-fit cursor-pointer rounded-sm px-1 py-2 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:py-3.5">
        {copy.adjustLocalWallpaperCrop}
      </summary>
      <div className="mt-3 grid items-center gap-3 @min-[28rem]/theme-library:grid-cols-[auto_minmax(0,1fr)]">
        <figure
          aria-label={copy.localWallpaperCropPreview}
          className="relative mx-auto max-w-full overflow-hidden rounded-md bg-muted"
          style={{ aspectRatio, width: Math.min(224, 144 * aspectRatio) }}
        >
          <img
            alt=""
            className="absolute inset-0 size-full object-cover"
            src={url}
            style={{ objectPosition: formatLocalWallpaperPosition(preview) }}
          />
        </figure>
        <div className="grid min-w-0 gap-2">
          <label className="grid gap-0.5 text-xs text-muted-foreground">
            {copy.localWallpaperCropHorizontal}
            <input
              className="h-7 w-full accent-primary"
              disabled={!available}
              max={100}
              min={0}
              onChange={(event) => setDraft({ ...preview, x: event.currentTarget.valueAsNumber })}
              type="range"
              value={preview.x}
            />
          </label>
          <label className="grid gap-0.5 text-xs text-muted-foreground">
            {copy.localWallpaperCropVertical}
            <input
              className="h-7 w-full accent-primary"
              disabled={!available}
              max={100}
              min={0}
              onChange={(event) => setDraft({ ...preview, y: event.currentTarget.valueAsNumber })}
              type="range"
              value={preview.y}
            />
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              aria-disabled={centered || !available}
              onClick={() => {
                if (!centered && available) setDraft(DEFAULT_LOCAL_WALLPAPER_POSITION);
              }}
              size="sm-touch"
              variant="ghost"
            >
              {copy.centerLocalWallpaperCrop}
            </Button>
            <Button
              aria-disabled={!changed || !available}
              onClick={() => {
                if (changed && available) {
                  void setLocalWallpaperPosition(url, preview).then((saved) => {
                    if (saved) setDraft(null);
                  });
                }
              }}
              size="sm-touch"
              variant="outline"
            >
              {copy.saveLocalWallpaperCrop}
            </Button>
          </div>
        </div>
      </div>
    </details>
  );
}

export function WallpaperPreviewSetting({
  kind,
  trial,
  onTrialChange,
}: {
  kind: "photo" | "illustrated";
  trial: PhotoWallpaperPreference | null;
  onTrialChange: (preference: PhotoWallpaperPreference | null) => void;
}) {
  const copy = getThemeGalleryCopy(useLocale());
  const labelId = useId();
  const selectTrigger = useRef<HTMLButtonElement>(null);
  const [savedPreference, setSavedPreference] = useWallpaperPreference(kind);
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
