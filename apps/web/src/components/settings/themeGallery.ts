import { MOTION_THEME_IDS, type MotionThemeId } from "@t3tools/shared/themePalettes";
import type { ThemeDefinition } from "../../themePalette";

export const themeGalleryCategories = [
  "all",
  "selected",
  "photos",
  "motion",
  "palettes",
  "library",
] as const;
export type ThemeGalleryCategory = (typeof themeGalleryCategories)[number];

const photoThemeIds = [
  "scode-obsidyen",
  "scode-lagun",
  "scode-sis",
  "scode-kum",
  "scode-kiyi",
  "scode-ufuk",
] as const;

export type PhotoThemeId = (typeof photoThemeIds)[number];
export type ThemeArtwork =
  | { kind: "photo"; id: PhotoThemeId }
  | { kind: "motion"; id: MotionThemeId };

const photoThemes: ReadonlySet<string> = new Set(photoThemeIds);
const motionThemes: ReadonlySet<string> = new Set(MOTION_THEME_IDS);

const builtInSearchNames: Readonly<Record<string, string | undefined>> = {
  default: "Scode Classic default varsayılan klasik",
  "t3-chat": "Scode Chat sohbet",
  "scode-kirmizi": "Scode Red kırmızı",
  grove: "Scode Green yeşil",
  "scode-sari": "Scode Yellow sarı",
  ocean: "Scode Blue mavi",
  ember: "Scode Orange turuncu",
  iris: "Scode Purple mor",
  "scode-obsidyen": "Scode Obsidian",
  "scode-lagun": "Scode Lagoon",
  "scode-sis": "Scode Fog Mist",
  "scode-kum": "Scode Sand",
  "scode-kiyi": "Scode Coast Shore",
  "scode-ufuk": "Scode Horizon",
  "scode-ascii-signal": "ASCII Signal logo",
  "scode-dot-matrix": "Dot Matrix logo",
  "scode-dither": "Dither logo",
  "scode-halftone": "Halftone logo",
  "scode-digital-rain": "Digital Rain ASCII",
  "scode-pixel-cosmos": "Pixel Cosmos",
};

const artworkSearchNames = {
  photo: "photo photograph wallpaper fotoğraf duvar kağıdı",
  motion: "animation motion animated wallpaper hareketli animasyon duvar kağıdı",
};

export function isPhotoTheme(id: string): id is PhotoThemeId {
  return photoThemes.has(id);
}

export function isMotionTheme(id: string): id is MotionThemeId {
  return motionThemes.has(id);
}

export function getThemeArtwork(id: string): ThemeArtwork | undefined {
  if (isPhotoTheme(id)) return { kind: "photo", id };
  if (isMotionTheme(id)) return { kind: "motion", id };
}

function normalizeThemeSearch(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

export function getThemeSearchTerms(query: string): ReadonlyArray<string> {
  return normalizeThemeSearch(query).trim().split(/\s+/).filter(Boolean);
}

export function matchesThemeSearch(
  terms: ReadonlyArray<string>,
  theme: Pick<ThemeDefinition, "id" | "label" | "collection">,
  builtIn = false,
) {
  if (terms.length === 0) return true;
  const artwork = builtIn ? getThemeArtwork(theme.id) : undefined;
  const candidate = normalizeThemeSearch(
    [
      theme.label,
      theme.id,
      theme.collection?.label,
      builtIn ? builtInSearchNames[theme.id] : "",
      artwork ? artworkSearchNames[artwork.kind] : "",
    ].join(" "),
  );
  return terms.every((term) => candidate.includes(term));
}

type SavedThemeGalleryEntry = {
  key: string;
  themes: ReadonlyArray<ThemeDefinition>;
  collection: ReadonlyArray<ThemeDefinition>;
};

export function getSavedThemeGalleryEntries(
  themes: ReadonlyArray<ThemeDefinition>,
  terms: ReadonlyArray<string>,
  selectedThemeIds: ReadonlySet<string>,
) {
  const collections = new Map<string, ThemeDefinition[]>();
  for (const theme of themes) {
    const key = theme.collection ? `collection:${theme.collection.id}` : `theme:${theme.id}`;
    const collection = collections.get(key);
    if (collection) collection.push(theme);
    else collections.set(key, [theme]);
  }

  const all: SavedThemeGalleryEntry[] = [];
  const selected: SavedThemeGalleryEntry[] = [];
  for (const [key, collection] of collections) {
    if (terms.length === 0) all.push({ key, themes: collection, collection });
    for (const theme of collection) {
      if (!matchesThemeSearch(terms, theme)) continue;
      const entry = { key: `variant:${theme.id}`, themes: [theme], collection };
      if (terms.length > 0) all.push(entry);
      if (selectedThemeIds.has(theme.id)) selected.push(entry);
    }
  }
  return { all, selected };
}

const galleryCopy = {
  en: {
    all: "All themes",
    selected: "Selected",
    photos: "Photo themes",
    motion: "Motion themes",
    palettes: "Color palettes",
    library: "Custom & published",
    filter: "Theme categories",
    search: "Search themes",
    clearSearch: "Clear theme search",
    noMatches: "No themes match your search.",
    noCategoryMatches: "No matching themes in this category.",
    noSelectedThemes: "No selected themes are available.",
    searchAll: "Search all themes",
    browseAll: "Browse all themes",
    searchNavigation: "Press the down arrow to move to the first theme.",
    resultCount: (count: number) => `${count} ${count === 1 ? "theme" : "themes"} found`,
    emptyLibrary: "Create or add a theme to start your library.",
    preview: (label: string) => `Preview ${label}`,
    assigned: (modes: string) => `Selected for ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "See how your chat looks in light and dark mode before applying this theme.",
    previewMode: "Preview appearance",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    motionPreviewHint: "Animation plays in the workspace.",
    motionPlayback: "Play animated wallpapers",
    motionPlaybackScope: "Your device’s reduced-motion setting takes priority.",
    applyLight: "Apply to light mode",
    applyDark: "Apply to dark mode",
    applyBoth: "Apply to both modes",
    wallpaper: "Wallpaper intensity",
    wallpaperScope: "Applies to photo themes on this device.",
    wallpaperLevels: { hidden: "Off", subtle: "Subtle", standard: "Standard", vivid: "Vivid" },
  },
  tr: {
    all: "Tüm temalar",
    selected: "Seçili temalar",
    photos: "Fotoğraflı temalar",
    motion: "Hareketli temalar",
    palettes: "Renk paletleri",
    library: "Özel ve yayımlanmış",
    filter: "Tema kategorileri",
    search: "Tema ara",
    clearSearch: "Tema aramasını temizle",
    noMatches: "Aramanıza uyan tema bulunamadı.",
    noCategoryMatches: "Bu kategoride aramanıza uyan tema yok.",
    noSelectedThemes: "Seçili tema bulunamadı.",
    searchAll: "Tüm temalarda ara",
    browseAll: "Tüm temalara göz at",
    searchNavigation: "İlk temaya geçmek için aşağı ok tuşuna basın.",
    resultCount: (count: number) => `${count} tema bulundu`,
    emptyLibrary: "Kitaplığınızı oluşturmak için bir tema tasarlayın veya ekleyin.",
    preview: (label: string) => `${label} temasını önizle`,
    assigned: (modes: string) => `Seçili modlar: ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "Temayı uygulamadan önce sohbetin açık ve koyu modda nasıl göründüğüne bakın.",
    previewMode: "Önizleme modu",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    motionPreviewHint: "Animasyon çalışma alanında oynatılır.",
    motionPlayback: "Hareketli arka planları oynat",
    motionPlaybackScope: "Cihazınızdaki hareketi azalt ayarı önceliklidir.",
    applyLight: "Açık moda uygula",
    applyDark: "Koyu moda uygula",
    applyBoth: "İki moda da uygula",
    wallpaper: "Fotoğraf yoğunluğu",
    wallpaperScope: "Bu cihazdaki fotoğraflı temalar için geçerlidir.",
    wallpaperLevels: { hidden: "Kapalı", subtle: "Hafif", standard: "Standart", vivid: "Belirgin" },
  },
};

export function getThemeGalleryCopy(locale: string) {
  return locale.startsWith("tr") ? galleryCopy.tr : galleryCopy.en;
}
