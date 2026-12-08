import {
  BUILT_IN_THEMES,
  MOBILE_THEME_IDS,
  MOTION_THEME_IDS,
  RESERVED_THEME_IDS,
} from "@t3tools/shared/themePalettes";
import { describe, expect, it } from "vite-plus/test";
import {
  getSavedThemeGalleryEntries,
  getThemeArtwork,
  getThemeSearchTerms,
  matchesThemeSearch,
} from "./themeGallery";

function searchBuiltIns(query: string) {
  const terms = getThemeSearchTerms(query);
  return BUILT_IN_THEMES.filter((theme) => matchesThemeSearch(terms, theme, true)).map(
    ({ id }) => id,
  );
}

describe("theme gallery search", () => {
  it("matches English aliases and Turkish names with or without accents", () => {
    expect(searchBuiltIns("Scode Coast")).toEqual(["scode-kiyi"]);
    expect(searchBuiltIns("SCODE KIYI")).toEqual(["scode-kiyi"]);
    expect(searchBuiltIns("lagün")).toEqual(["scode-lagun"]);
    expect(searchBuiltIns("digital rain")).toEqual(["scode-digital-rain"]);
    expect(searchBuiltIns("dijital yağmur")).toEqual(["scode-digital-rain"]);
  });

  it("registers every motion theme for both modes and matches its artwork category", () => {
    expect(searchBuiltIns("hareketli")).toEqual(MOTION_THEME_IDS);
    expect(searchBuiltIns("animation")).toEqual(MOTION_THEME_IDS);
    expect(searchBuiltIns("animated logo")).toEqual(MOTION_THEME_IDS.slice(0, 4));
    for (const id of MOTION_THEME_IDS) {
      expect(getThemeArtwork(id)).toEqual({ kind: "motion", id });
      expect(BUILT_IN_THEMES.find((theme) => theme.id === id)?.variants?.dark).toBeDefined();
      expect(RESERVED_THEME_IDS.has(id)).toBe(true);
      expect(MOBILE_THEME_IDS).not.toContain(id);
    }
  });

  it("opens the matching saved variant directly while retaining its original collection", () => {
    const [seed] = BUILT_IN_THEMES;
    const collection = { id: "lunar-pack", label: "Lunar Pack" };
    const light = { ...seed!, id: "moonlight", label: "Moonlight", collection };
    const dark = { ...seed!, id: "new-moon", label: "New Moon", collection };
    const themes = [light, dark];
    const selected = new Set([dark.id]);

    const unfiltered = getSavedThemeGalleryEntries(themes, [], selected);
    expect(unfiltered.all).toEqual([{ key: "collection:lunar-pack", themes, collection: themes }]);
    expect(unfiltered.selected.map((entry) => entry.themes)).toEqual([[dark]]);

    const matched = getSavedThemeGalleryEntries(
      themes,
      getThemeSearchTerms("lunar moonlight"),
      selected,
    );
    expect(matched.all).toEqual([
      { key: "variant:moonlight", themes: [light], collection: themes },
    ]);
    expect(matched.selected).toEqual([]);
  });
});
