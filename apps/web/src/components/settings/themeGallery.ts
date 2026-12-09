import {
  LOGO_THEME_IDS,
  MOTION_SCENE_THEME_IDS,
  PIXEL_ART_THEME_IDS,
} from "@t3tools/shared/themePalettes";
import type { ThemeDefinition } from "../../themePalette";

export const themeGalleryCategories = [
  "all",
  "favorites",
  "selected",
  "motion",
  "pixel",
  "photos",
  "logos",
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
  | { kind: "motion"; id: (typeof MOTION_SCENE_THEME_IDS)[number] }
  | { kind: "logo"; id: (typeof LOGO_THEME_IDS)[number] }
  | { kind: "pixel"; id: (typeof PIXEL_ART_THEME_IDS)[number] };

export const artworkCategories = {
  motion: "motion",
  pixel: "pixel",
  photo: "photos",
  logo: "logos",
} as const satisfies Record<ThemeArtwork["kind"], ThemeGalleryCategory>;

const themeArtwork = new Map<string, ThemeArtwork>([
  ...photoThemeIds.map((id) => [id, { kind: "photo", id }] as const),
  ...MOTION_SCENE_THEME_IDS.map((id) => [id, { kind: "motion", id }] as const),
  ...LOGO_THEME_IDS.map((id) => [id, { kind: "logo", id }] as const),
  ...PIXEL_ART_THEME_IDS.map((id) => [id, { kind: "pixel", id }] as const),
]);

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
  "scode-digital-rain": "Digital Rain ASCII dijital yağmur",
  "scode-pixel-cosmos": "Pixel Cosmos",
  "scode-aquarium": "Aquarium fish underwater akvaryum balık su altı",
  "scode-night-train": "Gece treni",
  "scode-sky-islands": "Gökyüzü adaları",
  "scode-turtle-lagoon": "Turtle Lagoon kaplumbağa lagünü",
  "scode-beach-bungalow": "Sahil kulübesi",
  "scode-earthrise": "Earthrise astronaut lunar moon landscape dünya doğuşu ay yüzeyi",
  "scode-capybara-onsen": "Capybara Onsen hot springs snow kapibara kaplıca kar",
  "scode-pixel-shrine": "Pixel Shrine pagoda moon reflection piksel tapınak ay ışığı",
  "scode-pixel-den": "Pixel Den retro room CRT computer rain cat piksel oda ekran yağmur kedi",
  "scode-pixel-cafe": "Pixel Café coffee counter rain piksel kafe kahve tezgâh yağmur",
  "scode-firefly-night": "Firefly Night fireflies forest sakin gece orman ateş böceği yaprak",
  "scode-sunny-greenhouse":
    "Sunny Greenhouse pixel greenhouse plants daylight piksel sera bitki güneş",
  "scode-ink-wave": "Ink Wave ocean sea waves mountain sun mürekkep okyanus dalga deniz dağ güneş",
  "scode-morning-light": "Morning Light sun tea window sabah güneş pencere sakin",
  "scode-fireside": "Fireside fireplace hearth snow cat şömine ocak kar kedi sakin",
  "scode-northern-lights": "Northern Lights aurora mountains kuzey ışıkları kutup ışıkları",
  "scode-snowy-bookshop": "Snowy Bookshop library winter karlı kitapçı kütüphane kış",
  "scode-cat-cafe": "Cat Café Mocha cats night kedi kafesi kediler gece",
  "scode-lofi-rain": "Lo-Fi Lofi Rain yağmur pencere sakin",
  "scode-sakura": "Sakura Cherry Blossom kiraz çiçeği bahar",
  "scode-pixel-camp": "Pixel Camp Campfire kamp ateşi gece",
  "scode-lantern-alley": "Lantern Alley fenerli sokak",
  "scode-auburn-forest": "Auburn Forest Path orman yolu sonbahar",
  "scode-moonlit-coast": "Night Coast gece okyanus deniz kıyı",
  "scode-pixel-dusk": "Pixel Dusk Mountain Sunset dağ günbatımı alacakaranlık",
};

const artworkSearchNames = {
  photo: "photo photograph wallpaper fotoğraf duvar kağıdı",
  motion: "animation motion animated scene wallpaper hareketli animasyon sahne duvar kağıdı",
  logo: "animation motion animated logo wallpaper hareketli animasyon logo duvar kağıdı",
  pixel: "pixel art illustration wallpaper piksel sanatı illüstrasyon duvar kağıdı",
};

export function getThemeArtwork(id: string): ThemeArtwork | undefined {
  return themeArtwork.get(id);
}

const animatedPixelArtwork: ReadonlySet<string> = new Set([
  "scode-pixel-den",
  "scode-pixel-cafe",
  "scode-sunny-greenhouse",
  "scode-earthrise",
  "scode-capybara-onsen",
  "scode-pixel-shrine",
  "scode-pixel-camp",
  "scode-pixel-cosmos",
] satisfies ReadonlyArray<(typeof MOTION_SCENE_THEME_IDS)[number]>);

export function isPixelArtwork(artwork: ThemeArtwork): boolean {
  return artwork.kind === "pixel" || animatedPixelArtwork.has(artwork.id);
}

function normalizeThemeSearch(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

export function getThemeSearchTerms(query: string): ReadonlyArray<string> {
  return normalizeThemeSearch(query).trim().split(/\s+/).filter(Boolean);
}

export const FAVORITE_THEME_PRESETS_KEY = "t3code:favorite-theme-presets";

export function toggleFavoriteThemePreset(
  ids: ReadonlyArray<string>,
  id: string,
): ReadonlyArray<string> {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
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
      artwork?.kind === "motion" && isPixelArtwork(artwork) ? artworkSearchNames.pixel : "",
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
    favorites: "Favorites",
    selected: "Selected",
    photos: "Photo themes",
    motion: "Animated scenes",
    pixel: "Pixel art",
    logos: "Animated logos",
    palettes: "Color palettes",
    library: "Custom & published",
    filter: "Theme categories",
    search: "Search themes",
    clearSearch: "Clear theme search",
    noMatches: "No themes match your search.",
    noCategoryMatches: "No matching themes in this category.",
    noSelectedThemes: "No selected themes are available.",
    noFavoriteThemes: "Star a theme preset to find it here.",
    favoriteTheme: (label: string) => `Favorite ${label}`,
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    searchAll: "Search all themes",
    browseAll: "Browse all themes",
    searchNavigation: "Press the down arrow to move to the first theme.",
    resultCount: (count: number) => `${count} ${count === 1 ? "theme" : "themes"} found`,
    emptyLibrary: "Create or add a theme to start your library.",
    preview: (label: string) => `Preview ${label}`,
    assigned: (modes: string) => `Selected for ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "View the wallpaper on its own or behind a sample conversation.",
    previewView: "Preview content",
    previewMode: "Preview appearance",
    browseWallpapers: "Browse wallpapers",
    previewPrevious: "Previous wallpaper",
    previewNext: "Next wallpaper",
    previewWallpaper: "Wallpaper",
    previewWorkspace: "Chat",
    previewThread: "New chat",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewUserMessage: "Can you check the latest changes?",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewAssistantMessage: "I checked the changes and verified the tests pass.",
    previewComposer: "Write a message",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    motionPreviewHint: "The preview follows your motion settings.",
    motionPlayback: "Play animated wallpapers",
    motionPlaybackScope: "Your device’s reduced-motion setting takes priority.",
    applyLight: "Apply to light mode",
    applyDark: "Apply to dark mode",
    applyBoth: "Apply to both modes",
    wallpaper: "Wallpaper intensity",
    wallpaperPreviewIntensity: "Preview intensity",
    saveWallpaperIntensity: "Save on this device",
    wallpaperScope: "Applies to personal photos and photo themes on this device.",
    localWallpaper: "Personal wallpaper",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    localWallpaperDescription: "Use a photo from this device behind your chats.",
    chooseLocalWallpaper: "Choose photo",
    changeLocalWallpaper: "Change photo",
    removeLocalWallpaper: "Remove photo",
    adjustLocalWallpaperCrop: "Adjust crop",
    localWallpaperCropPreview: "Crop preview",
    localWallpaperCropHorizontal: "Horizontal focus",
    localWallpaperCropVertical: "Vertical focus",
    centerLocalWallpaperCrop: "Center",
    saveLocalWallpaperCrop: "Save crop",
    savingLocalWallpaper: "Saving wallpaper…",
    localWallpaperImageError:
      "Could not open the photo. Choose a JPEG, PNG, or WebP file up to 32 MB.",
    localWallpaperStorageError: "Could not update the wallpaper on this device.",
    wallpaperLevels: { hidden: "Off", subtle: "Subtle", standard: "Standard", vivid: "Vivid" },
  },
  tr: {
    all: "Tüm temalar",
    favorites: "Favoriler",
    selected: "Seçili temalar",
    photos: "Fotoğraflı temalar",
    motion: "Hareketli sahneler",
    pixel: "Piksel sanatı",
    logos: "Hareketli logolar",
    palettes: "Renk paletleri",
    library: "Özel ve yayımlanmış",
    filter: "Tema kategorileri",
    search: "Tema ara",
    clearSearch: "Tema aramasını temizle",
    noMatches: "Aramanıza uyan tema bulunamadı.",
    noCategoryMatches: "Bu kategoride aramanıza uyan tema yok.",
    noSelectedThemes: "Seçili tema bulunamadı.",
    noFavoriteThemes: "Hazır bir temayı yıldızlayarak buraya ekleyin.",
    favoriteTheme: (label: string) => `${label} temasını favori olarak işaretle`,
    addFavorite: "Favorilere ekle",
    removeFavorite: "Favorilerden çıkar",
    searchAll: "Tüm temalarda ara",
    browseAll: "Tüm temalara göz at",
    searchNavigation: "İlk temaya geçmek için aşağı ok tuşuna basın.",
    resultCount: (count: number) => `${count} tema bulundu`,
    emptyLibrary: "Kitaplığınızı oluşturmak için bir tema tasarlayın veya ekleyin.",
    preview: (label: string) => `${label} temasını önizle`,
    assigned: (modes: string) => `Seçili modlar: ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "Duvar kâğıdını tek başına veya örnek bir sohbetle önizleyin.",
    previewView: "Önizleme içeriği",
    previewMode: "Önizleme modu",
    browseWallpapers: "Duvar kâğıtlarına göz at",
    previewPrevious: "Önceki duvar kâğıdı",
    previewNext: "Sonraki duvar kâğıdı",
    previewWallpaper: "Duvar kâğıdı",
    previewWorkspace: "Sohbet",
    previewThread: "Yeni sohbet",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewUserMessage: "Son değişikliklere bakar mısın?",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewAssistantMessage: "Değişiklikleri inceledim. Testler geçti.",
    previewComposer: "Mesaj yaz",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    motionPreviewHint: "Önizleme, hareket ayarlarınızı kullanır.",
    motionPlayback: "Hareketli arka planları oynat",
    motionPlaybackScope: "Cihazınızdaki hareketi azalt ayarı önceliklidir.",
    applyLight: "Açık moda uygula",
    applyDark: "Koyu moda uygula",
    applyBoth: "İki moda da uygula",
    wallpaper: "Fotoğraf yoğunluğu",
    wallpaperPreviewIntensity: "Önizleme yoğunluğu",
    saveWallpaperIntensity: "Cihaza kaydet",
    wallpaperScope: "Bu cihazdaki kişisel fotoğraf ve fotoğraflı temalar için geçerlidir.",
    localWallpaper: "Kişisel duvar kâğıdı",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    localWallpaperDescription: "Cihazındaki bir fotoğrafı sohbet arka planı olarak kullan.",
    chooseLocalWallpaper: "Fotoğraf seç",
    changeLocalWallpaper: "Fotoğrafı değiştir",
    removeLocalWallpaper: "Fotoğrafı kaldır",
    adjustLocalWallpaperCrop: "Kadrajı ayarla",
    localWallpaperCropPreview: "Kadraj önizlemesi",
    localWallpaperCropHorizontal: "Yatay odak",
    localWallpaperCropVertical: "Dikey odak",
    centerLocalWallpaperCrop: "Ortala",
    saveLocalWallpaperCrop: "Kadrajı kaydet",
    savingLocalWallpaper: "Duvar kâğıdı kaydediliyor…",
    localWallpaperImageError:
      "Fotoğraf açılamadı. En fazla 32 MB boyutunda bir JPEG, PNG veya WebP dosyası seç.",
    localWallpaperStorageError: "Bu cihazdaki duvar kâğıdı güncellenemedi.",
    wallpaperLevels: { hidden: "Kapalı", subtle: "Hafif", standard: "Standart", vivid: "Belirgin" },
  },
};

export function getThemeGalleryCopy(locale: string) {
  return locale.startsWith("tr") ? galleryCopy.tr : galleryCopy.en;
}
