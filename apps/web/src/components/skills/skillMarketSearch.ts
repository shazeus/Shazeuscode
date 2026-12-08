import type { DesktopSkillMarketEntry } from "@t3tools/contracts";
import type { SkillMarketLocale } from "./skillMarketCopy";

export const allSkills = "all";
export const uncategorizedSkill = "uncategorized";

export function skillCategoryKey(item: DesktopSkillMarketEntry) {
  return item.category ? `category:${item.category}` : uncategorizedSkill;
}

export function skillPublisherKey(item: DesktopSkillMarketEntry) {
  return `publisher:${item.publisher}`;
}

function searchText(value: string, locale: SkillMarketLocale) {
  return value
    .toLocaleLowerCase(locale)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("ı", "i");
}

export function searchSkills(
  source: readonly DesktopSkillMarketEntry[],
  {
    query,
    locale,
    category,
    publisher,
  }: {
    query: string;
    locale: SkillMarketLocale;
    category: string;
    publisher: string;
  },
) {
  const terms = searchText(query, locale).trim().split(/\s+/).filter(Boolean);
  const categoryCounts = new Map([[allSkills, 0]]);
  const publisherCounts = new Map([[allSkills, 0]]);
  const matches: DesktopSkillMarketEntry[] = [];

  for (const item of source) {
    if (terms.length > 0) {
      const searchable = searchText(
        `${item.name} ${item.title} ${item.publisher} ${item.slug} ${item.category ?? ""}`,
        locale,
      );
      if (!terms.every((term) => searchable.includes(term))) continue;
    }

    const itemCategory = skillCategoryKey(item);
    const itemPublisher = skillPublisherKey(item);
    const matchesCategory = category === allSkills || category === itemCategory;
    const matchesPublisher = publisher === allSkills || publisher === itemPublisher;

    // Each menu counts the results it would show with that option and the other facet selected.
    if (matchesPublisher) {
      categoryCounts.set(itemCategory, (categoryCounts.get(itemCategory) ?? 0) + 1);
      categoryCounts.set(allSkills, (categoryCounts.get(allSkills) ?? 0) + 1);
    }
    if (matchesCategory) {
      publisherCounts.set(itemPublisher, (publisherCounts.get(itemPublisher) ?? 0) + 1);
      publisherCounts.set(allSkills, (publisherCounts.get(allSkills) ?? 0) + 1);
    }
    if (matchesCategory && matchesPublisher) matches.push(item);
  }

  return { matches, categoryCounts, publisherCounts };
}
