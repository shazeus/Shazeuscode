import {
  BUILT_IN_THEMES,
  LOGO_THEME_IDS,
  MOBILE_THEME_IDS,
  MOTION_SCENE_THEME_IDS,
  MOTION_THEME_IDS,
  PIXEL_ART_THEME_IDS,
  RESERVED_THEME_IDS,
} from "@t3tools/shared/themePalettes";
import { describe, expect, it } from "vite-plus/test";
import {
  getSavedThemeGalleryEntries,
  getThemeArtwork,
  getThemeSearchTerms,
  matchesThemeSearch,
  toggleFavoriteThemePreset,
} from "./themeGallery";

function searchBuiltIns(query: string) {
  const terms = getThemeSearchTerms(query);
  return BUILT_IN_THEMES.filter((theme) => matchesThemeSearch(terms, theme, true)).map(
    ({ id }) => id,
  );
}

describe("theme gallery search", () => {
  it("matches English aliases and Turkish names with or without accents", () => {
    expect(searchBuiltIns("Scode Coast")).toEqual(["scode-kiyi", "scode-moonlit-coast"]);
    expect(searchBuiltIns("SCODE KIYI")).toEqual(["scode-kiyi", "scode-moonlit-coast"]);
    expect(searchBuiltIns("lagün")).toEqual(["scode-lagun", "scode-turtle-lagoon"]);
    expect(searchBuiltIns("digital rain")).toEqual(["scode-digital-rain"]);
    expect(searchBuiltIns("dijital yağmur")).toEqual(["scode-digital-rain"]);
    expect(searchBuiltIns("aquarium fish")).toEqual(["scode-aquarium"]);
    expect(searchBuiltIns("akvaryum balik")).toEqual(["scode-aquarium"]);
    expect(searchBuiltIns("mountain sunset")).toEqual(["scode-pixel-dusk"]);
    expect(searchBuiltIns("morning light")).toEqual(["scode-morning-light"]);
    expect(searchBuiltIns("kuzey isiklari")).toEqual(["scode-northern-lights"]);
    expect(searchBuiltIns("cat café mocha")).toEqual(["scode-cat-cafe"]);
    expect(searchBuiltIns("gece treni")).toEqual(["scode-night-train"]);
    expect(searchBuiltIns("sky islands")).toEqual(["scode-sky-islands"]);
    expect(searchBuiltIns("kaplumbaga lagunu")).toEqual(["scode-turtle-lagoon"]);
    expect(searchBuiltIns("sahil kulubesi")).toEqual(["scode-beach-bungalow"]);
  });

  it("keeps favorite presets distinct and preserves the order of other favorites", () => {
    const original = ["default", "scode-fireside"];
    const added = toggleFavoriteThemePreset(original, "scode-morning-light");
    expect(added).toEqual(["default", "scode-fireside", "scode-morning-light"]);
    expect(toggleFavoriteThemePreset(added, "scode-fireside")).toEqual([
      "default",
      "scode-morning-light",
    ]);
    expect(original).toEqual(["default", "scode-fireside"]);
  });

  it("registers the separate artwork categories for both appearances", () => {
    expect(searchBuiltIns("hareketli")).toEqual(MOTION_THEME_IDS);
    expect(searchBuiltIns("animation")).toEqual(MOTION_THEME_IDS);
    expect(searchBuiltIns("animated logo")).toEqual(LOGO_THEME_IDS);
    expect(searchBuiltIns("pixel art")).toEqual(
      expect.arrayContaining([...PIXEL_ART_THEME_IDS, "scode-pixel-cafe", "scode-pixel-den"]),
    );
    expect(searchBuiltIns("piksel animasyon")).toContain("scode-pixel-cafe");
    expect(searchBuiltIns("pixel art")).not.toContain("scode-aquarium");
    for (const id of LOGO_THEME_IDS) expect(getThemeArtwork(id)).toEqual({ kind: "logo", id });
    for (const id of MOTION_SCENE_THEME_IDS) {
      expect(getThemeArtwork(id)).toEqual({ kind: "motion", id });
    }
    for (const id of PIXEL_ART_THEME_IDS)
      expect(getThemeArtwork(id)).toEqual({ kind: "pixel", id });
    for (const id of [...MOTION_THEME_IDS, ...PIXEL_ART_THEME_IDS]) {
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
