const photoThemeIds = [
  "scode-obsidyen",
  "scode-lagun",
  "scode-sis",
  "scode-kum",
  "scode-kiyi",
  "scode-ufuk",
] as const;

export type PhotoThemeId = (typeof photoThemeIds)[number];

const photoThemes: ReadonlySet<string> = new Set(photoThemeIds);

export function isPhotoTheme(id: string): id is PhotoThemeId {
  return photoThemes.has(id);
}

function normalizeThemeSearch(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

export function getThemeSearchTerms(query: string): ReadonlyArray<string> {
  return normalizeThemeSearch(query).trim().split(/\s+/).filter(Boolean);
}

export function matchesThemeSearch(terms: ReadonlyArray<string>, ...fields: ReadonlyArray<string>) {
  const candidate = normalizeThemeSearch(fields.join(" "));
  return terms.every((term) => candidate.includes(term));
}

const galleryCopy = {
  en: {
    all: "All themes",
    photos: "Photo themes",
    palettes: "Color palettes",
    library: "Custom & published",
    filter: "Theme categories",
    search: "Search themes",
    clearSearch: "Clear theme search",
    noMatches: "No themes match your search.",
    emptyLibrary: "Create or add a theme to start your library.",
    preview: (label: string) => `Preview ${label}`,
    assigned: (modes: string) => `Selected for ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "See how your chat looks in light and dark mode before applying this theme.",
    previewMode: "Preview appearance",
    applyLight: "Apply to light mode",
    applyDark: "Apply to dark mode",
    applyBoth: "Apply to both modes",
    wallpaper: "Wallpaper intensity",
    wallpaperScope: "Applies to photo themes on this device.",
    wallpaperLevels: { hidden: "Off", subtle: "Subtle", standard: "Standard", vivid: "Vivid" },
  },
  tr: {
    all: "Tüm temalar",
    photos: "Fotoğraflı temalar",
    palettes: "Renk paletleri",
    library: "Özel ve yayımlanmış",
    filter: "Tema kategorileri",
    search: "Tema ara",
    clearSearch: "Tema aramasını temizle",
    noMatches: "Aramanıza uyan tema bulunamadı.",
    emptyLibrary: "Kitaplığınızı oluşturmak için bir tema tasarlayın veya ekleyin.",
    preview: (label: string) => `${label} temasını önizle`,
    assigned: (modes: string) => `Seçili modlar: ${modes}`,
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getThemeGalleryCopy selects the localized text.
    previewHint: "Temayı uygulamadan önce sohbetin açık ve koyu modda nasıl göründüğüne bakın.",
    previewMode: "Önizleme modu",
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
