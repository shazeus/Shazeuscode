import type { DesktopSkillMarketEntry } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";
import {
  allSkills,
  retainSkillCategory,
  searchSkills,
  skillCategoryKey,
  skillPublisherKey,
  uncategorizedSkill,
} from "./skillMarketSearch";

const editor = {
  slug: "anthropic--editor",
  name: "editor",
  title: "İçerik Düzenleyici",
  publisher: "Anthropic",
  category: "Yazım",
  logo: null,
} satisfies DesktopSkillMarketEntry;
const workflow = {
  slug: "anthropic--content-workflow",
  name: "content-workflow",
  title: "İçerik Otomasyonu",
  publisher: "Anthropic",
  category: "Otomasyon",
  logo: null,
} satisfies DesktopSkillMarketEntry;
const report = {
  slug: "openai--report-draft",
  name: "report-draft",
  title: "Anthropic İçerik Raporu",
  publisher: "OpenAI",
  category: "Yazım",
  logo: null,
} satisfies DesktopSkillMarketEntry;
const catalog = [editor, workflow, report];

describe("Skill Market search", () => {
  it("retains a translated category by matching its previous skills across locales", () => {
    const translatedEditor = { ...editor, category: "Writing" };
    const translatedReport = { ...report, category: "Writing" };
    const choice = skillCategoryKey(editor);
    expect(retainSkillCategory(choice, catalog, [translatedEditor, translatedReport], true)).toBe(
      skillCategoryKey(translatedEditor),
    );
    expect(retainSkillCategory(choice, catalog, [translatedEditor], false)).toBe(allSkills);
    expect(
      retainSkillCategory(
        choice,
        catalog,
        [translatedEditor, { ...report, category: "Reports" }],
        true,
      ),
    ).toBe(allSkills);
  });

  it("matches the exact publisher in addition to category and normalized search terms", () => {
    const result = searchSkills(catalog, {
      query: "  ICERIK   YAZIM  ",
      locale: "tr",
      category: skillCategoryKey(editor),
      publisher: skillPublisherKey(editor),
    });
    expect(result.matches).toEqual([editor]);
    expect(result.publisherCounts.get(skillPublisherKey(report))).toBe(1);
    expect(result.publisherCounts.get(allSkills)).toBe(2);
    expect(result.categoryCounts.has(skillCategoryKey(workflow))).toBe(false);
    expect(result.categoryCounts.get(allSkills)).toBe(1);
  });

  it("counts the alternative choices within each facet and the current view", () => {
    const result = searchSkills([editor, workflow], {
      query: "",
      locale: "tr",
      category: skillCategoryKey(editor),
      publisher: skillPublisherKey(editor),
    });
    expect(result.matches).toEqual([editor]);
    expect(result.categoryCounts.get(skillCategoryKey(workflow))).toBe(1);
    expect(result.categoryCounts.get(allSkills)).toBe(2);
    expect(result.publisherCounts.has(skillPublisherKey(report))).toBe(false);
    expect(result.publisherCounts.get(allSkills)).toBe(1);
  });

  it("retains uncategorized skills and keeps publisher names distinct from the all option", () => {
    const item = { ...editor, category: null, publisher: "all" };
    const result = searchSkills([item], {
      query: "editor",
      locale: "en",
      category: uncategorizedSkill,
      publisher: skillPublisherKey(item),
    });
    expect(result.matches).toEqual([item]);
    expect(result.categoryCounts.get(uncategorizedSkill)).toBe(1);
    expect(result.publisherCounts.get(skillPublisherKey(item))).toBe(1);
    expect(result.publisherCounts.size).toBe(2);
  });
});
