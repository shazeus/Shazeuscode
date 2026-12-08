import { useGT, useLocale } from "gt-react";
import { CopyIcon, Maximize2Icon, MoonIcon, SunIcon } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { cn } from "../../lib/utils";
import type { ThemeAppearance, ThemeDefinition } from "../../themePalette";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogAction,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { getThemeCardDefinition, previewColorsOf } from "./ThemePreviewCircles";
import { ThemeWireframe } from "./ThemeWireframe";
import { getThemeGalleryCopy, type ThemeArtwork } from "./themeGallery";

const appearances = ["light", "dark"] as const;

export function ThemeWallpaperCard({
  artwork,
  theme,
  activeModes,
  initialAppearance,
  onUse,
  onUseMode,
  onDuplicate,
}: {
  artwork: ThemeArtwork;
  theme: ThemeDefinition;
  activeModes: ReadonlyArray<ThemeAppearance>;
  initialAppearance: ThemeAppearance;
  onUse: () => boolean;
  onUseMode: (appearance: ThemeAppearance) => boolean;
  onDuplicate: () => void;
}) {
  const gt = useGT();
  const copy = getThemeGalleryCopy(useLocale());
  const [open, setOpen] = useState(false);
  const [appearance, setAppearance] = useState(initialAppearance);
  const card = getThemeCardDefinition(theme);
  const colors = previewColorsOf(card, appearance) ?? card.previews[0]!.colors;
  const thumbnailColors = previewColorsOf(card, initialAppearance) ?? card.previews[0]!.colors;
  const modeLabels = { light: gt`Light`, dark: gt`Dark` };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setAppearance(initialAppearance);
        setOpen(nextOpen);
      }}
    >
      <div
        className={cn(
          "relative flex min-w-0 flex-col rounded-xl border border-border/70 bg-card/60",
          activeModes.length > 0 && "border-ring/70",
        )}
        data-theme-library-card={artwork.id}
      >
        <DialogTrigger
          aria-description={
            activeModes.length > 0
              ? copy.assigned(activeModes.map((mode) => modeLabels[mode]).join(", "))
              : undefined
          }
          aria-label={copy.preview(theme.label)}
          data-theme-gallery-result=""
          render={
            <button
              className="group cursor-pointer overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              type="button"
            />
          }
        >
          <span className="relative block aspect-[16/9] overflow-hidden bg-muted">
            {artwork.kind === "photo" ? (
              <span
                aria-hidden
                className="absolute inset-0 bg-(image:--scode-theme-photo) bg-cover [background-position:var(--scode-theme-photo-position)] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
              />
            ) : (
              <span
                aria-hidden
                className="absolute inset-0"
                data-scode-motion-preview={artwork.id}
                data-scode-motion-preview-mode={initialAppearance}
                style={
                  {
                    backgroundColor: thumbnailColors.canvas,
                    "--scode-motion-preview-canvas": thumbnailColors.canvas,
                    "--scode-motion-preview-ink": thumbnailColors.accent,
                  } as CSSProperties
                }
              />
            )}
            <span className="absolute end-2 top-2 flex size-7 items-center justify-center rounded-lg bg-black/65 text-white">
              <Maximize2Icon aria-hidden className="size-3.5" />
            </span>
          </span>
          <span className="flex min-h-11 items-center justify-between gap-2 px-3 pe-10 text-start">
            <span className="min-w-0 truncate text-sm font-medium text-foreground">
              {theme.label}
            </span>
            {activeModes.length > 0 ? (
              <span className="flex shrink-0 items-center gap-1.5 text-foreground">
                {activeModes.map((mode) => {
                  const Icon = mode === "light" ? SunIcon : MoonIcon;
                  return <Icon aria-hidden className="size-3.5" key={mode} />;
                })}
              </span>
            ) : null}
          </span>
        </DialogTrigger>
        <div className="absolute bottom-2 end-2">
          <SharedTooltipTrigger
            label={gt`Duplicate theme`}
            render={
              <Button
                aria-label={gt`Duplicate ${{ label: theme.label }}`}
                size="icon-xs"
                variant="ghost"
                onClick={onDuplicate}
              >
                <CopyIcon />
              </Button>
            }
          />
        </div>
      </div>
      <DialogPopup className="max-w-2xl">
        <DialogHeader className="me-8">
          <DialogTitle>{theme.label}</DialogTitle>
          <DialogDescription>
            {artwork.kind === "photo" ? copy.previewHint : copy.motionPreviewHint}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ThemeWireframe
            className="aspect-[16/10] max-h-[42vh] min-h-32"
            panes={[{ appearance, colors, artwork }]}
          />
          <div aria-label={copy.previewMode} className="flex flex-wrap gap-2" role="group">
            {appearances.map((mode) => {
              const Icon = mode === "light" ? SunIcon : MoonIcon;
              return (
                <Button
                  aria-pressed={mode === appearance}
                  key={mode}
                  size="sm-touch"
                  variant={mode === appearance ? "secondary" : "outline"}
                  onClick={() => setAppearance(mode)}
                >
                  <Icon />
                  {modeLabels[mode]}
                </Button>
              );
            })}
          </div>
        </DialogPanel>
        <DialogFooter>
          <Button
            size="sm-touch"
            variant="outline"
            onClick={() => {
              if (onUse()) setOpen(false);
            }}
          >
            {copy.applyBoth}
          </Button>
          <DialogAction
            size="sm-touch"
            onClick={() => {
              if (onUseMode(appearance)) setOpen(false);
            }}
          >
            {appearance === "light" ? copy.applyLight : copy.applyDark}
          </DialogAction>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
