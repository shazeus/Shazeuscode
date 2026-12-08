import { expect, it, vi } from "vite-plus/test";
import { listSkills } from "./SkillMarket.ts";

const liveCatalogSkill = {
  slug: "anthropics--academy-guide-cc621",
  title: "Academy Guide",
  name: "academy-guide",
  publisher: "Anthropic",
  logo: null,
};

it.each([
  ["en", "Development"],
  ["tr", "Geliştirme"],
] as const)("backfills production catalog categories in %s", async (locale, category) => {
  using _fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      items: [liveCatalogSkill, { ...liveCatalogSkill, slug: "new-uncategorized-skill" }],
    }),
  );

  const matched = await listSkills(locale);
  expect(matched.map((skill) => skill.category)).toEqual([category, null]);
});

it("prefers a category supplied by the catalog, including an explicit null", async () => {
  using _fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      items: [
        { ...liveCatalogSkill, category: " Agent learning " },
        { ...liveCatalogSkill, slug: "anthropics--frontend-design-e7890", category: null },
      ],
    }),
  );

  const matched = await listSkills("en");
  expect(matched.map((skill) => skill.category)).toEqual(["Agent learning", null]);
});
