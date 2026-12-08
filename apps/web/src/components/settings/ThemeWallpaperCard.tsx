import { useGT, useLocale } from "gt-react";
import {
  ArrowUpIcon,
  CopyIcon,
  ImageIcon,
  Maximize2Icon,
  MessageSquareIcon,
  MoonIcon,
  PanelLeftIcon,
  PlusIcon,
  SunIcon,
} from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { cn } from "../../lib/utils";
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
import { ThemeFavoriteButton } from "./ThemeFavoriteButton";
import { ThemeWallpaperArtwork } from "./ThemeWireframe";
import { getThemeGalleryCopy, type ThemeArtwork } from "./themeGallery";

const appearances = ["light", "dark"] as const;
const previewViews = [
  { id: "wallpaper", icon: ImageIcon },
  { id: "workspace", icon: MessageSquareIcon },
] as const;

function WallpaperChatPreview({
  appearance,
  colors,
  copy,
}: {
  appearance: ThemeAppearance;
  colors: ThemeDefinition["colors"];
  copy: ReturnType<typeof getThemeGalleryCopy>;
}) {
  const assistantTone = appearance === "light" ? "#e2e8f0" : "#334155";
  const assistantMix = appearance === "light" ? "66%" : "56%";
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
      <div className="hidden min-w-0 border-e border-(--preview-edge) bg-(--preview-sidebar)/60 p-3 text-(--preview-sidebar-text) backdrop-blur-md sm:block">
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
        <div className="truncate border-b border-(--preview-edge) bg-(--preview-header)/70 px-3 py-2 text-xs font-medium text-(--preview-header-text) backdrop-blur-sm">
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
            className="me-auto w-fit max-w-[90%] rounded-xl rounded-bl-sm px-2.5 py-1.5 text-xs shadow-sm"
            style={{
              background: `color-mix(in oklab, ${colors.surface} ${assistantMix}, ${assistantTone})`,
              color: colors.text,
            }}
          >
            {copy.previewAssistantMessage}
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
  artwork,
  theme,
  activeModes,
  initialAppearance,
  onUse,
  onUseMode,
  onDuplicate,
  favorite,
}: {
  artwork: ThemeArtwork;
  theme: ThemeDefinition;
  activeModes: ReadonlyArray<ThemeAppearance>;
  initialAppearance: ThemeAppearance;
  onUse: () => boolean;
  onUseMode: (appearance: ThemeAppearance) => boolean;
  onDuplicate: () => void;
  favorite: { active: boolean; toggle: () => void };
}) {
  const gt = useGT();
  const copy = getThemeGalleryCopy(useLocale());
  const [open, setOpen] = useState(false);
  const [appearance, setAppearance] = useState(initialAppearance);
  const [view, setView] = useState<(typeof previewViews)[number]["id"]>("wallpaper");
  const firstPreviewControl = useRef<HTMLButtonElement>(null);
  const colors = getThemeColorsForMode(theme, appearance) ?? theme.colors;
  const thumbnailColors = getThemeColorsForMode(theme, initialAppearance) ?? theme.colors;
  const modeLabels = { light: gt`Light`, dark: gt`Dark` };
  const animated = artwork.kind === "motion" || artwork.kind === "logo";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setAppearance(initialAppearance);
          setView("wallpaper");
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
        <div className="absolute start-2 top-2">
          <ThemeFavoriteButton
            label={theme.label}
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
      <DialogPopup
        className="max-w-4xl"
        data-scode-motion-preview-dialog={animated ? "" : undefined}
        initialFocus={firstPreviewControl}
      >
        <DialogHeader className="me-8">
          <DialogTitle>{theme.label}</DialogTitle>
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
          <div
            aria-hidden
            className="relative isolate aspect-[4/3] min-h-48 w-full overflow-hidden rounded-lg border border-border/70 sm:aspect-video sm:max-h-[max(14rem,55dvh)]"
            data-theme-library-card={artwork.id}
            style={{ backgroundColor: colors.canvas }}
          >
            <ThemeWallpaperArtwork
              appearance={appearance}
              artwork={artwork}
              colors={colors}
              presentation={view}
            />
            {view === "workspace" ? (
              <WallpaperChatPreview appearance={appearance} colors={colors} copy={copy} />
            ) : null}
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
