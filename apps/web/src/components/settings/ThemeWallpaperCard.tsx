import { getThemeDisplayName } from "@t3tools/shared/themePalettes";
import { useGT, useLocale, useMessages } from "gt-react";
import {
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  ImageIcon,
  Maximize2Icon,
  MessageSquareIcon,
  MoonIcon,
  PanelLeftIcon,
  PlusIcon,
  SunIcon,
} from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "../../lib/utils";
import type { PhotoWallpaperPreference } from "../../photoWallpaperPreference";
import {
  getThemeColorsForMode,
  type ThemeAppearance,
  type ThemeDefinition,
} from "../../themePalette";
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
import { WallpaperPreviewSetting } from "./PhotoWallpaperSetting";
import { ThemeFavoriteButton } from "./ThemeFavoriteButton";
import { ThemeWallpaperArtwork } from "./ThemeWireframe";
import { getThemeGalleryCopy, type ThemeArtwork } from "./themeGallery";

const appearances = ["light", "dark"] as const;
const previewViews = [
  { id: "wallpaper", icon: ImageIcon },
  { id: "workspace", icon: MessageSquareIcon },
] as const;

export type ThemeWallpaperEntry = { artwork: ThemeArtwork; theme: ThemeDefinition };

function WallpaperChatPreview({
  appearance,
  artwork,
  colors,
  copy,
}: {
  appearance: ThemeAppearance;
  artwork: ThemeArtwork;
  colors: ThemeDefinition["colors"];
  copy: ReturnType<typeof getThemeGalleryCopy>;
}) {
  const assistantTone = appearance === "light" ? "#e2e8f0" : "#334155";
  const assistantMix = appearance === "light" ? "66%" : "56%";
  const assistantSurface =
    artwork.kind === "photo"
      ? `color-mix(in oklab, ${colors.surface} ${assistantMix}, ${assistantTone})`
      : `color-mix(in srgb, ${colors.surface} 96%, transparent)`;
  return (
    <div
      className="absolute inset-0 grid grid-cols-[1fr] sm:grid-cols-[minmax(0,21%)_1fr]"
      style={
        {
          "--preview-edge": colors.border,
          "--preview-sidebar": colors.sidebar,
          "--preview-sidebar-text": colors.sidebarForeground,
          "--preview-header": colors.toolbar,
          "--preview-header-text": colors.toolbarForeground,
        } as CSSProperties
      }
    >
      <div className="hidden min-w-0 border-e border-(--preview-edge) bg-(--preview-sidebar)/[0.68] p-3 text-(--preview-sidebar-text) backdrop-blur-md sm:block [@media(prefers-reduced-transparency:reduce)]:bg-(--preview-sidebar)">
        <div className="mb-4 flex items-center justify-between gap-2">
          <PanelLeftIcon className="size-4 shrink-0" />
          <PlusIcon className="size-3.5 shrink-0" />
        </div>
        <div
          className="truncate rounded-md px-2 py-1.5 text-xs"
          style={{ background: colors.sidebarRowSelected }}
        >
          {copy.previewThread}
        </div>
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="truncate border-b border-(--preview-edge) bg-(--preview-header)/[0.64] px-3 py-2 text-xs font-medium text-(--preview-header-text) backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:bg-(--preview-header)">
          {copy.previewThread}
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-2.5 px-3 py-2.5 sm:px-6 sm:py-4">
          <div
            className="ms-auto w-fit max-w-[85%] rounded-xl rounded-br-sm px-2.5 py-1.5 text-xs shadow-sm"
            style={{ background: colors.messageSurface, color: colors.messageForeground }}
          >
            {copy.previewUserMessage}
          </div>
          <div
            className="me-auto w-fit min-w-0 max-w-[90%] rounded-xl rounded-bl-sm px-2.5 py-1.5 text-xs shadow-sm"
            style={{ background: assistantSurface, color: colors.text }}
          >
            {copy.previewAssistantMessage}
            <code
              className="mt-1.5 hidden w-fit rounded px-1.5 py-0.5 font-mono sm:block"
              style={{ background: colors.codeBackground, color: colors.codeForeground }}
            >
              {"vp test"}
            </code>
          </div>
          <div
            className="mt-auto flex min-w-0 items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs shadow-sm"
            style={{
              background: colors.surface,
              borderColor: colors.border,
              color: colors.placeholder,
            }}
          >
            <span className="truncate">{copy.previewComposer}</span>
            <span
              className="grid size-6 shrink-0 place-items-center rounded-full"
              style={{ background: colors.messageAction, color: colors.messageActionForeground }}
            >
              <ArrowUpIcon className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThemeWallpaperCard({
  entry,
  gallery,
  activeModes,
  initialAppearance,
  onUse,
  onUseMode,
  onDuplicate,
  favorite,
}: {
  entry: ThemeWallpaperEntry;
  gallery: ReadonlyArray<ThemeWallpaperEntry>;
  activeModes: ReadonlyArray<ThemeAppearance>;
  initialAppearance: ThemeAppearance;
  onUse: (themeId: string) => boolean;
  onUseMode: (appearance: ThemeAppearance, themeId: string) => boolean;
  onDuplicate: () => void;
  favorite: { active: boolean; toggle: () => void };
}) {
  const gt = useGT();
  const copy = getThemeGalleryCopy(useLocale());
  const resolve = useMessages();
  const { artwork, theme } = entry;
  const label = getThemeDisplayName(theme, resolve);
  const [open, setOpen] = useState(false);
  const [appearance, setAppearance] = useState(initialAppearance);
  const [view, setView] = useState<(typeof previewViews)[number]["id"]>("wallpaper");
  const [previewThemeId, setPreviewThemeId] = useState(theme.id);
  const [intensityTrial, setIntensityTrial] = useState<PhotoWallpaperPreference | null>(null);
  const firstPreviewControl = useRef<HTMLButtonElement>(null);
  const previewIndex = gallery.findIndex(({ theme }) => theme.id === previewThemeId);
  const { artwork: previewArtwork, theme: previewTheme } = gallery[previewIndex] ?? entry;
  const colors = getThemeColorsForMode(previewTheme, appearance) ?? previewTheme.colors;
  const thumbnailColors = getThemeColorsForMode(theme, initialAppearance) ?? theme.colors;
  const modeLabels = { light: gt`Light`, dark: gt`Dark` };
  const animated = previewArtwork.kind === "motion" || previewArtwork.kind === "logo";
  const intensityKind = previewArtwork.kind === "photo" ? "photo" : "illustrated";
  const canBrowse = gallery.length > 1;
  const movePreview = (step: -1 | 1) => {
    const nextIndex = (Math.max(0, previewIndex) + step + gallery.length) % gallery.length;
    const next = gallery[nextIndex]!;
    if ((next.artwork.kind === "photo") !== (intensityKind === "photo")) {
      setIntensityTrial(null);
    }
    setPreviewThemeId(next.theme.id);
  };
  const handlePreviewKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      !canBrowse ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !(event.target instanceof Element) ||
      !event.currentTarget.contains(event.target) ||
      event.target.closest('[data-slot="select-trigger"]') ||
      (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    movePreview(event.key === "ArrowLeft" ? -1 : 1);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setAppearance(initialAppearance);
          setView("wallpaper");
          setPreviewThemeId(theme.id);
          setIntensityTrial(null);
        }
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
          aria-label={copy.preview(label)}
          data-theme-gallery-result=""
          render={
            <button
              className="group cursor-pointer overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              type="button"
            />
          }
        >
          <span className="relative block aspect-[16/9] overflow-hidden bg-muted">
            <ThemeWallpaperArtwork
              appearance={initialAppearance}
              artwork={artwork}
              colors={thumbnailColors}
              presentation="thumbnail"
            />
            <span className="absolute end-2 top-2 flex size-7 items-center justify-center rounded-lg bg-black/65 text-white">
              <Maximize2Icon aria-hidden className="size-3.5" />
            </span>
          </span>
          <span className="flex min-h-11 items-center justify-between gap-2 px-3 pe-10 text-start">
            <span className="min-w-0 truncate text-sm font-medium text-foreground">{label}</span>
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
        <div className="absolute start-2 top-2">
          <ThemeFavoriteButton
            label={label}
            favorite={favorite.active}
            onToggle={favorite.toggle}
            overlay
          />
        </div>
        <div className="absolute bottom-2 end-2">
          <SharedTooltipTrigger
            label={gt`Duplicate theme`}
            render={
              <Button
                aria-label={gt`Duplicate ${{ label }}`}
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
      <DialogPopup
        className="max-w-4xl"
        data-scode-motion-preview-dialog={animated ? "" : undefined}
        initialFocus={firstPreviewControl}
        onKeyDown={handlePreviewKeyDown}
      >
        <DialogHeader className="me-8">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <DialogTitle aria-live="polite">
              {getThemeDisplayName(previewTheme, resolve)}
            </DialogTitle>
            {canBrowse ? (
              <div
                aria-label={copy.browseWallpapers}
                className="flex shrink-0 items-center gap-1"
                role="group"
              >
                <SharedTooltipTrigger
                  label={copy.previewPrevious}
                  render={
                    <Button
                      aria-label={copy.previewPrevious}
                      size="icon"
                      variant="outline"
                      onClick={() => movePreview(-1)}
                    >
                      <ChevronLeftIcon />
                    </Button>
                  }
                />
                <SharedTooltipTrigger
                  label={copy.previewNext}
                  render={
                    <Button
                      aria-label={copy.previewNext}
                      size="icon"
                      variant="outline"
                      onClick={() => movePreview(1)}
                    >
                      <ChevronRightIcon />
                    </Button>
                  }
                />
              </div>
            ) : null}
          </div>
          <DialogDescription className="sr-only">
            {animated ? copy.motionPreviewHint : copy.previewHint}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div aria-label={copy.previewView} className="flex flex-wrap gap-1.5" role="group">
              {previewViews.map(({ id, icon: Icon }) => (
                <Button
                  aria-pressed={view === id}
                  key={id}
                  ref={id === "wallpaper" ? firstPreviewControl : undefined}
                  size="sm-touch"
                  variant={view === id ? "secondary" : "ghost"}
                  onClick={() => setView(id)}
                >
                  <Icon />
                  {id === "wallpaper" ? copy.previewWallpaper : copy.previewWorkspace}
                </Button>
              ))}
            </div>
            <div aria-label={copy.previewMode} className="flex flex-wrap gap-1.5" role="group">
              {appearances.map((mode) => {
                const Icon = mode === "light" ? SunIcon : MoonIcon;
                return (
                  <Button
                    aria-pressed={mode === appearance}
                    key={mode}
                    size="sm-touch"
                    variant={mode === appearance ? "secondary" : "ghost"}
                    onClick={() => setAppearance(mode)}
                  >
                    <Icon />
                    {modeLabels[mode]}
                  </Button>
                );
              })}
            </div>
          </div>
          {view === "workspace" ? (
            <WallpaperPreviewSetting
              kind={intensityKind}
              trial={intensityTrial}
              onTrialChange={setIntensityTrial}
            />
          ) : null}
          <div
            aria-hidden
            className="relative isolate aspect-[4/3] min-h-48 w-full overflow-hidden rounded-lg border border-border/70 sm:aspect-video sm:max-h-[max(14rem,55dvh)]"
            data-scode-photo-wallpaper={
              view === "workspace" && intensityKind === "photo"
                ? (intensityTrial ?? undefined)
                : undefined
            }
            data-scode-illustrated-wallpaper={
              view === "workspace" && intensityKind === "illustrated"
                ? (intensityTrial ?? undefined)
                : undefined
            }
            data-theme-library-card={previewArtwork.id}
            style={{ backgroundColor: colors.canvas }}
          >
            <ThemeWallpaperArtwork
              appearance={appearance}
              artwork={previewArtwork}
              colors={colors}
              presentation={view}
            />
            {view === "workspace" ? (
              <WallpaperChatPreview
                appearance={appearance}
                artwork={previewArtwork}
                colors={colors}
                copy={copy}
              />
            ) : null}
          </div>
        </DialogPanel>
        <DialogFooter>
          <Button
            size="sm-touch"
            variant="outline"
            onClick={() => {
              if (onUse(previewTheme.id)) setOpen(false);
            }}
          >
            {copy.applyBoth}
          </Button>
          <DialogAction
            size="sm-touch"
            onClick={() => {
              if (onUseMode(appearance, previewTheme.id)) setOpen(false);
            }}
          >
            {appearance === "light" ? copy.applyLight : copy.applyDark}
          </DialogAction>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
