import { describe, expect, it } from "vite-plus/test";

import { nativeLanguageName, resolveLocaleSelection } from "./locales.ts";

const SUPPORTED = ["en", "pt-BR", "tr", "zh"];

it("identifies Turkish by its native name", () => {
  expect(nativeLanguageName("tr")).toBe("Türkçe");
});

describe("resolveLocaleSelection", () => {
  it.each([
    [["pt-BR-u-nu-latn", "en-GB"], "pt-BR", "pt-BR-u-nu-latn"],
    [["tr-TR", "en-GB"], "tr", "tr-TR"],
    [["zh-TW-u-nu-latn", "en-US"], "en", "en-US"],
  ] as const)("system languages %j", (systemLocales, catalogLocale, formattingLocale) => {
    expect(resolveLocaleSelection("system", systemLocales, SUPPORTED, "en")).toEqual({
      catalogLocale,
      formattingLocale,
    });
  });
});
