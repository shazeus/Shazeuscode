import * as Schema from "effect/Schema";
import { useLocale } from "gt-react";
import { useId } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import {
  DEFAULT_MOTION_WALLPAPER_PLAYING,
  MOTION_WALLPAPER_STORAGE_KEY,
} from "../../motionWallpaperPreference";
import { Switch } from "../ui/switch";
import { getThemeGalleryCopy } from "./themeGallery";

export function MotionWallpaperSetting() {
  const copy = getThemeGalleryCopy(useLocale());
  const labelId = useId();
  const descriptionId = useId();
  const [playing, setPlaying] = useLocalStorage(
    MOTION_WALLPAPER_STORAGE_KEY,
    DEFAULT_MOTION_WALLPAPER_PLAYING,
    Schema.Boolean,
  );

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground" id={labelId}>
          {copy.motionPlayback}
        </div>
        <p className="text-xs text-muted-foreground" id={descriptionId}>
          {copy.motionPlaybackScope}
        </p>
      </div>
      <Switch
        aria-describedby={descriptionId}
        aria-labelledby={labelId}
        checked={playing}
        onCheckedChange={setPlaying}
      />
    </div>
  );
}
