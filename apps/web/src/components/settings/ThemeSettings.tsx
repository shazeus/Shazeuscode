import {
  CheckIcon,
  CopyIcon,
  MonitorIcon,
  MoonIcon,
  PaintbrushIcon,
  PenLineIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import * as Schema from "effect/Schema";
import { BUILT_IN_THEMES, getThemeDisplayName } from "@t3tools/shared/themePalettes";
import { useEnvironmentThemeDefinitions } from "../../hooks/useEnvironmentTheme";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { readThemeHalvesRaw } from "../../hooks/useTheme";
import { cn } from "../../lib/utils";
import {
  getThemeDefinition,
  singleAppearanceOf,
  getThemeModes,
  removeCustomThemes,
  serializeThemeFile,
  type ThemeAppearance,
  type ThemeDefinition,
  type ThemeHalves,
} from "../../themePalette";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { MotionWallpaperSetting } from "./MotionWallpaperSetting";
import { LocalWallpaperSetting, PhotoWallpaperSetting } from "./PhotoWallpaperSetting";
import { ThemeFavoriteButton } from "./ThemeFavoriteButton";
import { ThemeImportDialog } from "./ThemeImportDialog";
import { useSearchableSetting } from "./settingsSearch";
import { useThemeEditorStore } from "./themeEditorStore";
import {
  artworkCategories,
  FAVORITE_THEME_PRESETS_KEY,
  getSavedThemeGalleryEntries,
  getThemeArtwork,
  getThemeGalleryCopy,
  getThemeSearchTerms,
  isPixelArtwork,
  matchesThemeSearch,
  themeGalleryCategories,
  toggleFavoriteThemePreset,
  type ThemeArtwork,
  type ThemeGalleryCategory,
} from "./themeGallery";
import { ThemeWallpaperCard, type ThemeWallpaperEntry } from "./ThemeWallpaperCard";
import {
  STANDARD_THEME_CARDS,
  getThemeCardDefinition,
  previewColorsOf,
  ThemePreviewCircles,
  ThemePreviewCircle,
  type ThemeCardDefinition,
  type ThemeMode,
} from "./ThemePreviewCircles";
import { ThemeWireframe } from "./ThemeWireframe";
import { T, useGT, useLocale, useMessages, plural, part } from "gt-react";

const themeResultSelector = "button[data-theme-gallery-result]";
const emptyFavoriteThemeIds: ReadonlyArray<string> = [];
const FavoriteThemeIds = Schema.Array(Schema.String);

function ThemeGalleryGroup({
  title,
  showTitle,
  artwork,
  showMotionControl = false,
  children,
}: {
  title: string;
  showTitle: boolean;
  artwork?: ThemeArtwork["kind"];
  showMotionControl?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="space-y-2.5">
      {showTitle ? <h4 className="text-sm font-medium text-foreground">{title}</h4> : null}
      {artwork === "photo" ? <PhotoWallpaperSetting /> : null}
      {showMotionControl ? <MotionWallpaperSetting /> : null}
      <div
        className={cn(
          "grid gap-3",
          artwork
            ? "grid-cols-1 @min-[20rem]/theme-library:grid-cols-2 @min-[34rem]/theme-library:grid-cols-3"
            : "grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]",
        )}
      >
        {children}
      </div>
    </section>
  );
}

function collectionVariantLabels(themes: ReadonlyArray<ThemeDefinition>): ReadonlyArray<string> {
  if (themes.length === 0) return [];
  const words = themes.map((theme) => theme.label.trim().split(/\s+/));
  const firstWords = words[0]!;
  const sharedWordCount = firstWords.findIndex((word, index) =>
    words.some((labelWords) => labelWords[index]?.toLocaleLowerCase() !== word.toLocaleLowerCase()),
  );
  const prefixLength = sharedWordCount === -1 ? firstWords.length - 1 : sharedWordCount;

  return themes.map((theme, index) => {
    const shortLabel = words[index]?.slice(Math.max(0, prefixLength)).join(" ").trim();
    return shortLabel || theme.label;
  });
}

function downloadThemeFile(filename: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  // Delay revocation so browsers can open the download stream.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function ThemeVariantTooltip({
  label,
  children,
  holdPositionOnExit = false,
}: {
  label: string;
  children: ReactElement;
  holdPositionOnExit?: boolean;
}) {
  return (
    <SharedTooltipTrigger render={children} label={label} holdPositionOnExit={holdPositionOnExit} />
  );
}

function ThemeLibraryCard({
  theme,
  isActive,
  onUse,
  onUseMode,
  activeModes,
  onEdit,
  onDuplicate,
  onDownload,
  onRemove,
  favorite,
  variantNavigation,
}: {
  theme: ThemeCardDefinition;
  isActive: boolean;
  onUse: () => void;
  onUseMode: (mode: ThemeMode) => void;
  activeModes: ReadonlyArray<ThemeMode>;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDownload?: () => void;
  onRemove?: () => void;
  favorite?: { active: boolean; toggle: () => void };
  variantNavigation?: {
    collectionLabel: string;
    options: ReadonlyArray<{
      themeIndex: number;
      label: string;
      activeModes: ReadonlyArray<ThemeMode>;
      preview: ThemeCardDefinition["previews"][number];
    }>;
    onSelectAndUse: (themeIndex: number, mode: ThemeAppearance) => void;
  };
}) {
  const gt = useGT();
  const copy = getThemeGalleryCopy(useLocale());
  const selectedModes = (["light", "dark"] as const).filter((mode) =>
    variantNavigation
      ? variantNavigation.options.some((option) => option.activeModes.includes(mode))
      : activeModes.includes(mode),
  );
  const cardModes = theme.previews.map((preview) => preview.mode);
  const [radialModeOpen, setRadialModeOpen] = useState<ThemeAppearance | null>(null);
  const radialModeGroups = (["light", "dark"] as const).map((mode) => {
    const options =
      variantNavigation?.options.flatMap((option) => {
        const preview = option.preview;
        return preview.mode === mode ? [{ option, preview }] : [];
      }) ?? [];
    return {
      mode,
      options,
      selected: options.find(({ option }) => option.activeModes.includes(mode)) ?? options[0],
    };
  });
  const hasOpenRadialPicker = radialModeGroups.some(
    (group) => group.mode === radialModeOpen && group.options.length > 1,
  );
  return (
    <SharedTooltipTrigger
      render={
        <div
          className={cn(
            "cursor-pointer overflow-hidden rounded-xl border border-border/70 bg-card/60 transition-colors hover:bg-accent/10",
            selectedModes.length > 0 && "border-ring/70",
            isActive && "bg-accent/30",
          )}
          data-theme-library-card={theme.id}
          onClick={onUse}
          style={isActive ? { boxShadow: "inset 0 0 0 1px var(--ring)" } : undefined}
        >
          <div className="relative" data-theme-library-preview="">
            {variantNavigation ? (
              <div
                aria-label={gt`Light and dark theme variants`}
                className="relative h-20"
                role="group"
                onBlurCapture={(event) => {
                  const nextTarget = event.relatedTarget;
                  if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                    setRadialModeOpen(null);
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Escape" || !hasOpenRadialPicker) return;
                  event.preventDefault();
                  event.stopPropagation();
                  const trigger = event.currentTarget.querySelector<HTMLButtonElement>(
                    `[data-radial-trigger="${radialModeOpen}"]`,
                  );
                  // Focus first: the trigger's onFocus reopen is batched before this close.
                  if (event.target !== trigger) trigger?.focus();
                  setRadialModeOpen(null);
                }}
                onMouseLeave={() => setRadialModeOpen(null)}
              >
                {radialModeGroups.map(({ mode, options, selected }) => {
                  if (!selected) return null;
                  const rootOffsetX = mode === "light" ? -52 : 52;
                  const isOpen = radialModeOpen === mode;
                  const isActive = selected.option.activeModes.includes(mode);
                  const modeLabel = mode === "light" ? gt`Light` : gt`Dark`;
                  return (
                    <div className="contents" key={mode}>
                      <ThemeVariantTooltip label={`${modeLabel}: ${selected.option.label}`}>
                        <button
                          aria-label={
                            options.length > 1
                              ? mode === "light"
                                ? gt`Choose light variant, ${{ length: options.length }} options, currently ${{ label: selected.option.label }}`
                                : gt`Choose dark variant, ${{ length: options.length }} options, currently ${{ label: selected.option.label }}`
                              : mode === "light"
                                ? gt`Use light variant, currently ${{ label: selected.option.label }}`
                                : gt`Use dark variant, currently ${{ label: selected.option.label }}`
                          }
                          aria-pressed={isActive}
                          className="absolute left-1/2 top-2 z-20 flex size-14 items-center justify-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-5 focus-visible:outline-foreground/60"
                          data-radial-trigger={mode}
                          style={{
                            transform: `translateX(calc(-50% + ${rootOffsetX}px))`,
                          }}
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            variantNavigation.onSelectAndUse(selected.option.themeIndex, mode);
                          }}
                          onFocus={() => setRadialModeOpen(mode)}
                          onMouseEnter={() => setRadialModeOpen(mode)}
                        >
                          <ThemePreviewCircle
                            colors={selected.preview.colors}
                            mode={selected.preview.mode}
                          />
                          {isActive ? (
                            <span
                              aria-hidden
                              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-inset ring-ring"
                            />
                          ) : null}
                          {isActive ? (
                            <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full border border-border/70 bg-background text-foreground shadow-sm">
                              {mode === "light" ? (
                                <SunIcon className="size-2.5" />
                              ) : (
                                <MoonIcon className="size-2.5" />
                              )}
                            </span>
                          ) : null}
                        </button>
                      </ThemeVariantTooltip>
                      <span
                        className="pointer-events-none absolute bottom-0 left-1/2 inline-flex max-w-24 -translate-x-1/2 items-center gap-1 text-2xs font-medium text-foreground"
                        style={{ marginLeft: rootOffsetX }}
                      >
                        <span className="truncate">{selected.option.label}</span>
                        {options.length > 1 ? (
                          <span className="shrink-0 rounded-full bg-muted px-1 text-3xs text-muted-foreground">
                            +{options.length - 1}
                          </span>
                        ) : null}
                      </span>
                      {options.length > 1
                        ? options.map(({ option, preview }, optionIndex) => {
                            const progress = optionIndex / (options.length - 1) - 0.5;
                            const childOffsetX = rootOffsetX + progress * 68;
                            const childOffsetY = Math.abs(progress) * 10;
                            const optionIsActive = option.activeModes.includes(mode);
                            return (
                              <ThemeVariantTooltip
                                key={option.label}
                                holdPositionOnExit
                                label={
                                  mode === "light"
                                    ? gt`Use ${{ label: option.label }} for light mode`
                                    : gt`Use ${{ label: option.label }} for dark mode`
                                }
                              >
                                <button
                                  aria-label={
                                    mode === "light"
                                      ? optionIsActive
                                        ? gt`Use ${{ label: option.label }} for light mode, currently active`
                                        : gt`Use ${{ label: option.label }} for light mode`
                                      : optionIsActive
                                        ? gt`Use ${{ label: option.label }} for dark mode, currently active`
                                        : gt`Use ${{ label: option.label }} for dark mode`
                                  }
                                  aria-pressed={optionIsActive}
                                  className={cn(
                                    "absolute left-1/2 top-1 z-30 flex size-7 items-center justify-center rounded-full bg-background shadow-sm outline-none transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                                    optionIsActive
                                      ? "ring-2 ring-inset ring-ring"
                                      : "ring-1 ring-border/70",
                                  )}
                                  style={{
                                    opacity: isOpen ? 1 : 0,
                                    pointerEvents: isOpen ? "auto" : "none",
                                    transform: `translate(calc(-50% + ${isOpen ? childOffsetX : rootOffsetX}px), ${isOpen ? childOffsetY : 28}px) scale(${isOpen ? 1 : 0.55})`,
                                    transitionDelay: isOpen ? `${optionIndex * 35}ms` : "0ms",
                                  }}
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    variantNavigation.onSelectAndUse(option.themeIndex, mode);
                                  }}
                                  onFocus={() => setRadialModeOpen(mode)}
                                  onMouseEnter={() => setRadialModeOpen(mode)}
                                >
                                  <span className="pointer-events-none scale-[0.43]">
                                    <ThemePreviewCircle
                                      colors={preview.colors}
                                      mode={preview.mode}
                                    />
                                  </span>
                                </button>
                              </ThemeVariantTooltip>
                            );
                          })
                        : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <ThemePreviewCircles
                label={theme.label}
                activeModes={activeModes}
                onSelectMode={onUseMode}
                previews={theme.previews}
              />
            )}
          </div>
          <div className="flex items-center gap-2 px-3 pb-3 pt-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <button
                  aria-description={
                    selectedModes.length > 0
                      ? copy.assigned(
                          selectedModes
                            .map((mode) => (mode === "light" ? gt`Light` : gt`Dark`))
                            .join(", "),
                        )
                      : undefined
                  }
                  aria-label={
                    variantNavigation
                      ? isActive
                        ? gt`Use ${{ collection: variantNavigation.collectionLabel }}, ${{ label: theme.label }} variant, currently active`
                        : gt`Use ${{ collection: variantNavigation.collectionLabel }}, ${{ label: theme.label }} variant`
                      : isActive
                        ? gt`Use ${{ label: theme.label }} theme, currently active`
                        : gt`Use ${{ label: theme.label }} theme`
                  }
                  aria-pressed={isActive}
                  className="min-w-0 cursor-pointer truncate rounded-sm text-left text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  data-theme-gallery-result=""
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onUse();
                  }}
                >
                  {variantNavigation?.collectionLabel ?? theme.label}
                </button>
              </div>
            </div>
            {favorite || onEdit || onDuplicate || onDownload || onRemove ? (
              <div className="flex shrink-0 items-center gap-1">
                {favorite ? (
                  <ThemeFavoriteButton
                    label={theme.label}
                    favorite={favorite.active}
                    onToggle={favorite.toggle}
                  />
                ) : null}
                {onDuplicate ? (
                  <SharedTooltipTrigger
                    render={
                      <Button
                        aria-label={gt`Duplicate ${{ label: theme.label }}`}
                        size="icon-xs"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          onDuplicate();
                        }}
                      >
                        <CopyIcon />
                      </Button>
                    }
                    label={
                      <>
                        <T>Duplicate theme</T>
                      </>
                    }
                  />
                ) : null}
                {onEdit ? (
                  <SharedTooltipTrigger
                    render={
                      <Button
                        aria-label={gt`Edit ${{ label: theme.label }}`}
                        size="icon-xs"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          onEdit();
                        }}
                      >
                        <PenLineIcon />
                      </Button>
                    }
                    label={
                      <>
                        <T>Edit theme</T>
                      </>
                    }
                  />
                ) : null}
                {onDownload ? (
                  <SharedTooltipTrigger
                    render={
                      <Button
                        aria-label={gt`Export ${{ label: theme.label }}`}
                        size="icon-xs"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          onDownload();
                        }}
                      >
                        <UploadIcon />
                      </Button>
                    }
                    label={
                      <>
                        <T>Export theme file</T>
                      </>
                    }
                  />
                ) : null}
                {onRemove ? (
                  <SharedTooltipTrigger
                    render={
                      <Button
                        aria-label={
                          variantNavigation
                            ? gt`Remove themes from ${{ collectionLabel: variantNavigation.collectionLabel }}`
                            : gt`Remove ${{ label: theme.label }}`
                        }
                        size="icon-xs"
                        variant="ghost-destructive"
                        onClick={(event) => {
                          event.stopPropagation();
                          onRemove();
                        }}
                      >
                        <Trash2Icon />
                      </Button>
                    }
                    label={variantNavigation ? gt`Remove themes` : gt`Remove theme`}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      }
      label={
        variantNavigation
          ? gt`Use the first variants for light and dark`
          : cardModes.length > 1
            ? gt`Use for both light and dark`
            : cardModes[0] === "light"
              ? gt`Use for light mode only`
              : gt`Use for dark mode only`
      }
    />
  );
}

function CustomThemeCollectionCard({
  themes,
  activeModesFor,
  onUse,
  onUseMode,
  onDuplicate,
  onEdit,
  onDownload,
  onRemove,
}: {
  themes: ReadonlyArray<ThemeDefinition>;
  activeModesFor: (themeId: string) => ReadonlyArray<ThemeMode>;
  onUse: (theme: ThemeDefinition) => void;
  onUseMode: (theme: ThemeDefinition, mode: ThemeMode) => void;
  onDuplicate: (theme: ThemeDefinition) => void;
  onEdit: (theme: ThemeDefinition) => void;
  onDownload: (theme: ThemeDefinition) => void;
  onRemove: (theme: ThemeDefinition) => void;
}) {
  const [variantIndex, setVariantIndex] = useState(() => {
    const activeIndex = themes.findIndex((theme) => activeModesFor(theme.id).length > 0);
    return activeIndex < 0 ? 0 : activeIndex;
  });
  const safeIndex = Math.min(variantIndex, themes.length - 1);
  const theme = themes[safeIndex];

  if (variantIndex !== safeIndex) setVariantIndex(safeIndex);

  if (!theme) return null;
  const activeModes = activeModesFor(theme.id);
  const card = getThemeCardDefinition(theme);
  const collectionLabel = theme.collection?.label ?? theme.label;
  const variantLabels = collectionVariantLabels(themes);
  const defaultLightTheme = themes.find((candidate) => getThemeModes(candidate).includes("light"));
  const defaultDarkTheme = themes.find((candidate) => getThemeModes(candidate).includes("dark"));
  const selectCollectionDefaults = () => {
    if (themes.length === 1) {
      onUse(theme);
      return;
    }
    if (defaultLightTheme) onUseMode(defaultLightTheme, "light");
    if (defaultDarkTheme) onUseMode(defaultDarkTheme, "dark");
    setVariantIndex(0);
  };

  return (
    <ThemeLibraryCard
      activeModes={activeModes}
      isActive={themes.length === 1 && activeModes.length === card.previews.length}
      onDownload={() => onDownload(theme)}
      onDuplicate={() => onDuplicate(theme)}
      onEdit={() => onEdit(theme)}
      onRemove={() => onRemove(theme)}
      onUse={selectCollectionDefaults}
      onUseMode={(mode) => onUseMode(theme, mode)}
      theme={card}
      {...(themes.length > 1
        ? {
            variantNavigation: {
              collectionLabel,
              options: themes.flatMap((variant, themeIndex) =>
                getThemeCardDefinition(variant).previews.map((preview) => ({
                  themeIndex,
                  label: variantLabels[themeIndex] ?? variant.label,
                  activeModes: activeModesFor(variant.id),
                  preview,
                })),
              ),
              onSelectAndUse: (themeIndex, mode) => {
                const selectedTheme = themes[themeIndex];
                if (!selectedTheme) return;
                setVariantIndex(themeIndex);
                onUseMode(selectedTheme, mode);
              },
            },
          }
        : {})}
    />
  );
}

export function ThemeLibrary({
  theme,
  setTheme,
  appearanceMode,
  setAppearanceMode,
  customThemes,
  initialQuery = "",
  initialAppearance,
  refreshTheme,
  isImportOpen,
  onImportOpenChange,
  themeHalves,
  setThemeHalf,
}: {
  theme: string;
  setTheme: (theme: string) => boolean;
  appearanceMode: ThemeMode;
  setAppearanceMode: (mode: ThemeMode) => boolean;
  customThemes: ReadonlyArray<ThemeDefinition>;
  initialQuery?: string;
  initialAppearance: ThemeAppearance;
  refreshTheme: () => void;
  isImportOpen: boolean;
  onImportOpenChange: (open: boolean) => void;
  themeHalves: ThemeHalves | null;
  setThemeHalf: (appearance: ThemeAppearance, themeId: string | null) => boolean;
}) {
  const setting = useSearchableSetting();
  const gt = useGT();
  const copy = getThemeGalleryCopy(useLocale());
  const resolveThemeName = useMessages();
  const openThemeEditor = useThemeEditorStore((store) => store.openThemeEditor);
  const environmentThemes = useEnvironmentThemeDefinitions();
  const [category, setCategory] = useState<ThemeGalleryCategory>("all");
  const [query, setQuery] = useState(initialQuery);
  const [storedFavorites, setStoredFavorites] = useLocalStorage(
    FAVORITE_THEME_PRESETS_KEY,
    emptyFavoriteThemeIds,
    FavoriteThemeIds,
  );
  const galleryResultsId = useId();
  const themeSearchRef = useRef<HTMLInputElement>(null);
  const themeResultsRef = useRef<HTMLDivElement>(null);
  const [themeRemovalTarget, setThemeRemovalTarget] = useState<{
    theme: ThemeDefinition;
    collectionThemes: ReadonlyArray<ThemeDefinition>;
  } | null>(null);
  const [isThemeRemovalOpen, setIsThemeRemovalOpen] = useState(false);
  const [themeIdsToRemove, setThemeIdsToRemove] = useState<ReadonlyArray<string>>([]);
  const themeIdsToRemoveSet = new Set(themeIdsToRemove);
  const removeDialogTheme = themeRemovalTarget?.theme;
  const removeDialogCollectionThemes = themeRemovalTarget?.collectionThemes ?? [];
  const canRemoveCollection = removeDialogCollectionThemes.length > 1;
  const removeDialogCollectionLabel =
    removeDialogTheme?.collection?.label ?? removeDialogTheme?.label;

  const notifyThemeSaveFailure = () => {
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: gt`Couldn’t save theme selection`,
        description: gt`Try again.`,
      }),
    );
  };

  const notifyThemeRemovalFailure = () => {
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: gt`Couldn’t remove theme`,
        description: gt`Try again.`,
      }),
    );
  };

  const persistTheme = (nextTheme: string) => {
    const didSave = setTheme(nextTheme);
    if (!didSave) notifyThemeSaveFailure();
    return didSave;
  };

  const handleRemoveTheme = (
    customTheme: ThemeDefinition,
    collectionThemes: ReadonlyArray<ThemeDefinition>,
  ) => {
    setThemeRemovalTarget({ theme: customTheme, collectionThemes });
    setThemeIdsToRemove(collectionThemes.length > 1 ? [] : [customTheme.id]);
    setIsThemeRemovalOpen(true);
  };

  const handleConfirmRemoveTheme = () => {
    if (!themeRemovalTarget) return;
    const removedIds = new Set(themeIdsToRemove);
    if (removedIds.size === 0) return;
    const removesBase = removedIds.has(getThemeDefinition(theme)?.id ?? "");
    // Read raw halves before persistTheme clears them; themeHalves omits published themes not yet streamed
    // in.
    const storedHalves = readThemeHalvesRaw();
    if (removesBase && !persistTheme(appearanceMode === "system" ? "system" : appearanceMode)) {
      return;
    }
    for (const appearance of ["light", "dark"] as const) {
      const half = storedHalves[appearance];
      if (half === undefined) continue;
      const next = half && removedIds.has(half) ? null : removesBase ? half : undefined;
      if (next !== undefined && !setThemeHalf(appearance, next)) {
        notifyThemeRemovalFailure();
        return;
      }
    }
    try {
      removeCustomThemes([...removedIds]);
    } catch {
      notifyThemeRemovalFailure();
      return;
    }
    setIsThemeRemovalOpen(false);
  };

  const baseCardId = getThemeDefinition(theme)?.id ?? null;
  const lightOwner = themeHalves?.light ?? baseCardId;
  const darkOwner = themeHalves?.dark ?? baseCardId;

  const assignHalf = (appearance: ThemeAppearance, cardId: string | null) => {
    const otherAppearance = appearance === "light" ? "dark" : "light";
    // To restore one default appearance, move the themed base to the opposite explicit half.
    if (cardId === null && baseCardId !== null) {
      // Read raw before persistTheme clears the mix; unstreamed published halves must not fall back to the
      // base.
      const otherOwner = readThemeHalvesRaw()[otherAppearance] ?? baseCardId;
      if (!persistTheme(appearanceMode === "system" ? "system" : appearanceMode)) return false;
      if (!setThemeHalf(otherAppearance, otherOwner)) {
        setTheme(theme);
        notifyThemeSaveFailure();
        return false;
      }
      return true;
    }
    const didSave = setThemeHalf(appearance, cardId);
    if (!didSave) notifyThemeSaveFailure();
    return didSave;
  };

  const activeThemeForAppearance =
    getThemeDefinition((initialAppearance === "light" ? lightOwner : darkOwner) ?? "") ?? null;

  const cardDefById = (id: string | null): ThemeCardDefinition => {
    if (id === null) return STANDARD_THEME_CARDS[0]!;
    const definition = getThemeDefinition(id);
    return definition ? getThemeCardDefinition(definition) : STANDARD_THEME_CARDS[0]!;
  };

  const setMode = (mode: ThemeMode) => {
    if (!setAppearanceMode(mode)) notifyThemeSaveFailure();
  };

  const handlePairPick = (cardId: string | null) => (mode: ThemeMode) => {
    if (mode === "system") return;
    assignHalf(mode, cardId);
  };

  const pickedModesFor = (cardId: string | null): ThemeAppearance[] => {
    const rings: ThemeAppearance[] = [];
    if (lightOwner === cardId) rings.push("light");
    if (darkOwner === cardId) rings.push("dark");
    return rings;
  };

  const lightCard = cardDefById(lightOwner);
  const darkCard = cardDefById(darkOwner);

  const wireframePane = (appearance: ThemeAppearance) => {
    const card = appearance === "light" ? lightCard : darkCard;
    return {
      appearance,
      colors: previewColorsOf(card, appearance) ?? card.previews[0]!.colors,
      artwork: getThemeArtwork(card.id),
    };
  };

  const renderWireframe = (mode: ThemeMode) => (
    <ThemeWireframe
      className="h-12 @min-[30rem]/theme-library:h-20"
      panes={
        mode === "system"
          ? [
              { clip: "left", ...wireframePane("light") },
              { clip: "right", ...wireframePane("dark") },
            ]
          : [wireframePane(mode)]
      }
    />
  );

  const renderModeTiles = () => (
    <div
      aria-label={gt`Appearance mode`}
      className="grid w-full grid-cols-3 gap-2 sm:gap-3"
      role="group"
    >
      {(["system", "light", "dark"] as const).map((mode) => {
        const isActive = appearanceMode === mode;
        const Icon = mode === "system" ? MonitorIcon : mode === "light" ? SunIcon : MoonIcon;
        const label = mode === "system" ? gt`System` : mode === "light" ? gt`Light` : gt`Dark`;
        const themeLabel =
          mode === "system"
            ? null
            : getThemeDisplayName(mode === "light" ? lightCard : darkCard, resolveThemeName);
        return (
          <button
            aria-description={themeLabel ?? undefined}
            aria-label={
              mode === "system"
                ? gt`Follow the system appearance`
                : mode === "light"
                  ? gt`Use light mode`
                  : gt`Use dark mode`
            }
            aria-pressed={isActive}
            className={cn(
              // The accent ring marks the picked tile; focus is a neutral ring set inside it with a gap.
              "relative flex min-w-0 cursor-pointer flex-col items-stretch gap-1.5 rounded-xl border p-2 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-foreground/60",
              isActive
                ? "border-transparent bg-accent/30 ring-2 ring-inset ring-ring"
                : "border-border/70 bg-card/60 hover:bg-accent/10",
            )}
            key={mode}
            onClick={() => setMode(mode)}
            type="button"
          >
            {renderWireframe(mode)}
            <span className="flex min-w-0 items-center justify-center gap-1.5 text-xs font-medium text-foreground">
              <Icon aria-hidden className="size-3.5 shrink-0" />
              <span className="min-w-0 truncate">{label}</span>
              {isActive ? <CheckIcon aria-hidden className="size-3.5 shrink-0" /> : null}
            </span>
            {themeLabel ? (
              <span className="truncate text-2xs text-muted-foreground">{themeLabel}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );

  const terms = getThemeSearchTerms(query);
  const searching = terms.length > 0;
  const selectedOnly = category === "selected";
  const favoritesOnly = category === "favorites";
  const showGroupHeadings = category === "all" || selectedOnly || favoritesOnly;
  const favoriteThemeIds = new Set(storedFavorites);
  const defaultCardId = STANDARD_THEME_CARDS[0]!.id;
  const selectedThemeIds = new Set([lightOwner ?? defaultCardId, darkOwner ?? defaultCardId]);
  const inCurrentSelection = ({ id }: { id: string }) =>
    (!selectedOnly || selectedThemeIds.has(id)) && (!favoritesOnly || favoriteThemeIds.has(id));
  const standardMatches = STANDARD_THEME_CARDS.map((card) => ({
    ...card,
    label: getThemeDisplayName(card, resolveThemeName),
  })).filter((card) => matchesThemeSearch(terms, card, true));
  const builtInMatches = BUILT_IN_THEMES.map((theme) => ({
    ...theme,
    label: getThemeDisplayName(theme, resolveThemeName),
  })).filter((theme) => matchesThemeSearch(terms, theme, true));
  const wallpaperMatches: Record<ThemeArtwork["kind"], ThemeWallpaperEntry[]> = {
    motion: [],
    pixel: [],
    photo: [],
    logo: [],
  };
  const paletteMatches: ThemeDefinition[] = [];
  for (const theme of builtInMatches) {
    const artwork = getThemeArtwork(theme.id);
    if (artwork) wallpaperMatches[artwork.kind].push({ artwork, theme });
    else paletteMatches.push(theme);
  }
  const savedThemeIds = new Set(customThemes.map((theme) => theme.id));
  const publishedMatches = environmentThemes.filter(
    (theme) => !savedThemeIds.has(theme.id) && matchesThemeSearch(terms, theme),
  );
  const savedMatches = getSavedThemeGalleryEntries(customThemes, terms, selectedThemeIds);
  const animatedPixelMatches = wallpaperMatches.motion.filter(({ artwork }) =>
    isPixelArtwork(artwork),
  );
  const pixelMatches = [...animatedPixelMatches, ...wallpaperMatches.pixel];
  const groupedCounts = {
    photos: wallpaperMatches.photo.length,
    motion: wallpaperMatches.motion.length,
    pixel: wallpaperMatches.pixel.length,
    logos: wallpaperMatches.logo.length,
    palettes: standardMatches.length + paletteMatches.length,
    library: publishedMatches.length + savedMatches.all.length,
  };
  const counts = {
    ...groupedCounts,
    pixel: pixelMatches.length,
    all: Object.values(groupedCounts).reduce((total, count) => total + count, 0),
    favorites: [...standardMatches, ...builtInMatches].filter(({ id }) => favoriteThemeIds.has(id))
      .length,
    selected:
      [...standardMatches, ...builtInMatches, ...publishedMatches].filter(({ id }) =>
        selectedThemeIds.has(id),
      ).length + savedMatches.selected.length,
  };
  const artworkGroups = (Object.keys(artworkCategories) as ReadonlyArray<ThemeArtwork["kind"]>)
    .filter((kind) => showGroupHeadings || category === artworkCategories[kind])
    .map((kind) => ({
      kind,
      entries: (kind === "pixel" && category === "pixel"
        ? pixelMatches
        : wallpaperMatches[kind]
      ).filter(({ theme }) => inCurrentSelection(theme)),
    }))
    .filter(({ entries }) => entries.length > 0);
  const hasSceneGroup = artworkGroups.some(({ kind }) => kind === "motion");
  const standardThemes = standardMatches.filter(inCurrentSelection);
  const paletteThemes = paletteMatches.filter(inCurrentSelection);
  const publishedThemes = publishedMatches.filter(inCurrentSelection);
  const savedThemeCollections = selectedOnly ? savedMatches.selected : savedMatches.all;
  const showPalettes =
    (showGroupHeadings || category === "palettes") &&
    standardThemes.length + paletteThemes.length > 0;
  const showLibrary =
    !favoritesOnly &&
    (showGroupHeadings || category === "library") &&
    publishedThemes.length + savedThemeCollections.length > 0;
  const noResults = counts[category] === 0;
  const otherCategoriesHaveMatches = category !== "all" && counts.all > 0;
  const emptyMessage = searching
    ? otherCategoriesHaveMatches
      ? copy.noCategoryMatches
      : copy.noMatches
    : category === "library"
      ? copy.emptyLibrary
      : favoritesOnly
        ? copy.noFavoriteThemes
        : copy.noSelectedThemes;

  const favoriteActionFor = (themeId: string) => ({
    active: favoriteThemeIds.has(themeId),
    toggle: () => {
      if (favoritesOnly && favoriteThemeIds.has(themeId)) {
        themeSearchRef.current?.focus({ preventScroll: true });
      }
      setStoredFavorites((current) => toggleFavoriteThemePreset(current, themeId));
    },
  });

  const clearThemeSearch = () => {
    themeSearchRef.current?.focus();
    setQuery("");
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && query) {
      event.preventDefault();
      event.stopPropagation();
      clearThemeSearch();
    } else if (event.key === "ArrowDown") {
      const firstResult =
        themeResultsRef.current?.querySelector<HTMLButtonElement>(themeResultSelector);
      if (!firstResult) return;
      event.preventDefault();
      firstResult.focus();
    }
  };

  const handleResultKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const button = event.target;
    if (
      event.defaultPrevented ||
      !(button instanceof HTMLButtonElement) ||
      !button.matches(themeResultSelector) ||
      !event.currentTarget.contains(button)
    )
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      themeSearchRef.current?.focus();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const buttons = Array.from(
        event.currentTarget.querySelectorAll<HTMLButtonElement>(themeResultSelector),
      );
      const nextIndex = buttons.indexOf(button) + (event.key === "ArrowDown" ? 1 : -1);
      event.preventDefault();
      if (nextIndex < 0) themeSearchRef.current?.focus();
      else buttons[nextIndex]?.focus();
    }
  };

  const duplicateTheme = (seedThemeId: string | null, label: string) =>
    openThemeEditor({
      editingThemeId: null,
      seedThemeId,
      seedName: gt`${{ label }} copy`,
      initialAppearance,
    });

  const renderWallpaperThemes = (
    kind: ThemeArtwork["kind"],
    entries: ReadonlyArray<ThemeWallpaperEntry>,
  ) => (
    <ThemeGalleryGroup
      artwork={kind}
      key={kind}
      showMotionControl={
        kind === "motion" ||
        (kind === "logo" && !hasSceneGroup) ||
        (kind === "pixel" && entries.some(({ artwork }) => artwork.kind === "motion"))
      }
      showTitle={showGroupHeadings}
      title={copy[artworkCategories[kind]]}
    >
      {entries.map((entry) => (
        <ThemeWallpaperCard
          activeModes={pickedModesFor(entry.theme.id)}
          entry={entry}
          favorite={favoriteActionFor(entry.theme.id)}
          gallery={entries}
          initialAppearance={initialAppearance}
          key={entry.theme.id}
          onDuplicate={() => duplicateTheme(entry.theme.id, entry.theme.label)}
          onUse={persistTheme}
          onUseMode={assignHalf}
        />
      ))}
    </ThemeGalleryGroup>
  );

  const renderPalettes = () => (
    <ThemeGalleryGroup showTitle={showGroupHeadings} title={copy.palettes}>
      {standardThemes.map((standardTheme) => (
        <ThemeLibraryCard
          activeModes={pickedModesFor(null)}
          favorite={favoriteActionFor(standardTheme.id)}
          isActive={pickedModesFor(null).length === 2}
          key={standardTheme.id}
          onDuplicate={() => duplicateTheme(null, standardTheme.label)}
          onUse={() => persistTheme(appearanceMode === "system" ? "system" : appearanceMode)}
          onUseMode={handlePairPick(null)}
          theme={standardTheme}
        />
      ))}
      {paletteThemes.map((maintainerTheme) => {
        const card = getThemeCardDefinition(maintainerTheme);
        const activeModes = pickedModesFor(maintainerTheme.id);
        return (
          <ThemeLibraryCard
            activeModes={activeModes}
            favorite={favoriteActionFor(maintainerTheme.id)}
            isActive={activeModes.length === card.previews.length}
            key={maintainerTheme.id}
            onDuplicate={() => duplicateTheme(maintainerTheme.id, maintainerTheme.label)}
            onUse={() => persistTheme(maintainerTheme.id)}
            onUseMode={handlePairPick(maintainerTheme.id)}
            theme={card}
          />
        );
      })}
    </ThemeGalleryGroup>
  );

  const renderLibrary = () => (
    <ThemeGalleryGroup showTitle={showGroupHeadings} title={copy.library}>
      {publishedThemes.map((environmentTheme) => {
        const card = getThemeCardDefinition(environmentTheme);
        const activeModes = pickedModesFor(environmentTheme.id);
        return (
          <ThemeLibraryCard
            activeModes={activeModes}
            isActive={activeModes.length === card.previews.length}
            key={environmentTheme.id}
            onDuplicate={() => duplicateTheme(environmentTheme.id, environmentTheme.label)}
            onUse={() => {
              const half = singleAppearanceOf(environmentTheme);
              if (half === null) persistTheme(environmentTheme.id);
              else assignHalf(half, environmentTheme.id);
            }}
            onUseMode={handlePairPick(environmentTheme.id)}
            theme={card}
          />
        );
      })}
      {savedThemeCollections.map(({ key, themes, collection }) => (
        <CustomThemeCollectionCard
          activeModesFor={pickedModesFor}
          key={key}
          onDownload={(customTheme) =>
            downloadThemeFile(`${customTheme.id}.json`, serializeThemeFile(customTheme))
          }
          onDuplicate={(customTheme) => duplicateTheme(customTheme.id, customTheme.label)}
          onEdit={(customTheme) =>
            openThemeEditor({
              editingThemeId: customTheme.id,
              seedThemeId: null,
              seedName: null,
              initialAppearance,
            })
          }
          onRemove={(customTheme) => handleRemoveTheme(customTheme, collection)}
          onUse={(customTheme) => {
            const modes = getThemeModes(customTheme);
            if (modes.length === 1) assignHalf(modes[0]!, customTheme.id);
            else persistTheme(customTheme.id);
          }}
          onUseMode={(customTheme, mode) => handlePairPick(customTheme.id)(mode)}
          themes={themes}
        />
      ))}
    </ThemeGalleryGroup>
  );

  return (
    <div className="@container/theme-library space-y-3">
      <h3 className="flex min-h-7 items-center px-3 text-base font-semibold text-foreground sm:px-4">
        {setting("color-scheme").title}
      </h3>
      {renderModeTiles()}
      <LocalWallpaperSetting />
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3 px-3 pt-5 sm:px-4">
        <h3 className="text-base font-semibold text-foreground">{setting("theme").title}</h3>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              openThemeEditor({
                editingThemeId: null,
                seedThemeId: activeThemeForAppearance?.id ?? null,
                seedName: null,
                initialAppearance,
              })
            }
          >
            <PaintbrushIcon />
            <T>Create theme</T>
          </Button>
          <Button size="xs" variant="outline" onClick={() => onImportOpenChange(true)}>
            <PlusIcon />
            <T>Add theme</T>
          </Button>
        </div>
      </div>
      <div className="space-y-2 pt-1">
        <div className="min-w-0">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              aria-controls={galleryResultsId}
              aria-description={!noResults ? copy.searchNavigation : undefined}
              aria-label={copy.search}
              placeholder={copy.search}
              ref={themeSearchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={handleSearchKeyDown}
            />
            {query ? (
              <InputGroupAddon align="inline-end">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={copy.clearSearch}
                  onClick={clearThemeSearch}
                >
                  <XIcon />
                </Button>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </div>
        <div aria-label={copy.filter} className="flex flex-wrap gap-1.5" role="group">
          {themeGalleryCategories.map((item) => (
            <Button
              aria-controls={galleryResultsId}
              aria-description={searching ? copy.resultCount(counts[item]) : undefined}
              aria-pressed={category === item}
              key={item}
              size="sm-touch"
              variant={category === item ? "secondary" : "ghost-muted"}
              onClick={() => setCategory(item)}
            >
              {copy[item]}
              {searching ? (
                <span aria-hidden className="text-xs tabular-nums opacity-65">
                  {counts[item]}
                </span>
              ) : null}
            </Button>
          ))}
        </div>
      </div>
      <p
        className={searching && !noResults ? "text-xs text-muted-foreground" : "sr-only"}
        role="status"
      >
        {noResults ? emptyMessage : searching ? copy.resultCount(counts[category]) : ""}
      </p>
      <div
        className="space-y-6 pt-2"
        id={galleryResultsId}
        ref={themeResultsRef}
        onKeyDown={handleResultKeyDown}
      >
        {artworkGroups.map(({ kind, entries }) => renderWallpaperThemes(kind, entries))}
        {showPalettes ? renderPalettes() : null}
        {showLibrary ? renderLibrary() : null}
        {noResults ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            <p>{emptyMessage}</p>
            {otherCategoriesHaveMatches ? (
              <Button
                size="sm-touch"
                variant="outline"
                onClick={() => {
                  setCategory("all");
                  themeSearchRef.current?.focus();
                }}
              >
                {searching ? copy.searchAll : copy.browseAll}
              </Button>
            ) : searching ? (
              <Button size="sm-touch" variant="outline" onClick={clearThemeSearch}>
                {copy.clearSearch}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <ThemeImportDialog
        onImportedMany={(importedThemes, { updated }) => {
          if (updated) refreshTheme();
          setCategory("library");
          setQuery("");
          const title = updated
            ? gt`${plural(
                { count: importedThemes.length },
                {
                  "=1": part`${{ label: importedThemes[0]!.label }} updated`,
                  other: part`${{ count: importedThemes.length }} themes updated`,
                },
              )}`
            : gt`${plural(
                { count: importedThemes.length },
                {
                  "=1": part`${{ label: importedThemes[0]!.label }} added`,
                  other: part`${{ count: importedThemes.length }} themes added`,
                },
              )}`;
          toastManager.add(
            stackedThreadToast({
              type: "success",
              title,
              description: importedThemes.map((imported) => imported.label).join(", "),
            }),
          );
        }}
        onImported={(importedTheme) => {
          const modes = getThemeModes(importedTheme);
          const didSave =
            modes.length === 1
              ? assignHalf(modes[0]!, importedTheme.id)
              : persistTheme(importedTheme.id);
          if (!didSave) return false;
          setCategory("library");
          setQuery("");
          if (modes.length === 1) {
            toastManager.add(
              stackedThreadToast({
                type: "success",
                title: gt`${{ label: importedTheme.label }} added`,
                description:
                  modes[0] === "light"
                    ? gt`It’s now your light theme.`
                    : gt`It’s now your dark theme.`,
              }),
            );
            return true;
          }
          toastManager.add(
            stackedThreadToast({
              type: "success",
              title: gt`${{ label: importedTheme.label }} added`,
              description: gt`It’s now active.`,
            }),
          );
          return true;
        }}
        onOpenChange={onImportOpenChange}
        open={isImportOpen}
      />
      <AlertDialog open={isThemeRemovalOpen} onOpenChange={setIsThemeRemovalOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {canRemoveCollection
                ? gt`Remove themes from “${{ removeDialogCollectionLabel }}”?`
                : gt`Remove “${{ label: removeDialogTheme?.label }}”?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {canRemoveCollection
                ? gt`Select the variants you want to remove. You can restore them by importing the extension again.`
                : gt`You can bring it back anytime by importing its JSON file.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {canRemoveCollection ? (
            <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto px-6 pb-6 sm:grid-cols-2">
              {removeDialogCollectionThemes.map((customTheme) => {
                const checked = themeIdsToRemoveSet.has(customTheme.id);
                const card = getThemeCardDefinition(customTheme);
                const checkboxId = `remove-theme-${customTheme.id}`;
                return (
                  <label
                    className="group relative flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-border/70 bg-muted/25 p-3 has-checked:border-ring has-checked:bg-accent/20 hover:bg-muted/40"
                    htmlFor={checkboxId}
                    key={customTheme.id}
                  >
                    <span className="absolute right-2 top-2 inline-grid size-5 grid-cols-1 sm:size-4">
                      <input
                        checked={checked}
                        className="col-start-1 row-start-1 size-full appearance-none rounded-sm border border-input bg-background outline-none checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring checked:focus-visible:inset-ring-3 checked:focus-visible:inset-ring-background dark:not-checked:bg-input/32 forced-colors:appearance-auto"
                        id={checkboxId}
                        name="themes-to-remove"
                        type="checkbox"
                        onChange={(event) => {
                          const shouldRemove = event.currentTarget.checked;
                          setThemeIdsToRemove((current) =>
                            shouldRemove
                              ? [...current, customTheme.id]
                              : current.filter((themeId) => themeId !== customTheme.id),
                          );
                        }}
                      />
                      <CheckIcon className="pointer-events-none col-start-1 row-start-1 size-3.5 shrink-0 self-center justify-self-center stroke-primary-foreground opacity-0 group-has-checked:opacity-100 sm:size-3" />
                    </span>
                    <span className="flex min-h-12 items-center justify-center gap-1">
                      {card.previews.map((preview) => (
                        <span
                          className="flex size-11 shrink-0 items-center justify-center"
                          key={preview.mode}
                        >
                          <span className="flex scale-75">
                            <ThemePreviewCircle colors={preview.colors} mode={preview.mode} />
                          </span>
                        </span>
                      ))}
                    </span>
                    <p className="max-w-full truncate text-center text-base font-medium text-foreground sm:text-sm">
                      {customTheme.label}
                    </p>
                  </label>
                );
              })}
            </div>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              <T>Cancel</T>
            </AlertDialogClose>
            <Button
              disabled={themeIdsToRemove.length === 0}
              variant="destructive"
              onClick={handleConfirmRemoveTheme}
            >
              {canRemoveCollection
                ? themeIdsToRemove.length > 0
                  ? gt`Remove selected (${{ count: themeIdsToRemove.length }})`
                  : gt`Remove selected`
                : gt`Remove theme`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
}
