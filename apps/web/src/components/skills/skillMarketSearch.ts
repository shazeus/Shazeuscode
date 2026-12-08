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

export function retainSkillCategory(
  current: string,
  oldEntries: readonly DesktopSkillMarketEntry[],
  newEntries: readonly DesktopSkillMarketEntry[],
  localeChanged: boolean,
) {
  if (current === allSkills || newEntries.some((item) => skillCategoryKey(item) === current)) {
    return current;
  }
  if (!localeChanged || current === uncategorizedSkill) return allSkills;

  // Localized category labels may change, but the shared skill slugs identify the same entries.
  const previousSlugs = new Set(
    oldEntries.filter((item) => skillCategoryKey(item) === current).map((item) => item.slug),
  );
  const matchingCategories = new Set(
    newEntries.filter((item) => previousSlugs.has(item.slug)).map(skillCategoryKey),
  );
  const [match] = matchingCategories;
  return matchingCategories.size === 1 && match && match !== uncategorizedSkill ? match : allSkills;
}

function recordCategoryMatch(
  matches: Map<string | null, Set<string | null>>,
  label: string | null,
  otherLabel: string | null,
) {
  let alternateLabels = matches.get(label);
  if (!alternateLabels) {
    alternateLabels = new Set();
    matches.set(label, alternateLabels);
  }
  alternateLabels.add(otherLabel);
}

export function skillCategorySearchAliases(
  entries: readonly DesktopSkillMarketEntry[],
  otherLocaleLabels: ReadonlyMap<string, string | null>,
) {
  const categoryMatches = new Map<string | null, Set<string | null>>();
  const reverseMatches = new Map<string | null, Set<string | null>>();
  for (const item of entries) {
    const otherLabel = otherLocaleLabels.get(item.slug);
    if (otherLabel === undefined) continue;
    const label = item.category ?? null;
    recordCategoryMatch(categoryMatches, label, otherLabel);
    recordCategoryMatch(reverseMatches, otherLabel, label);
  }

  // A split, merge, or move to an uncategorized group is not a translation of the same category.
  const aliases = new Map<string, string>();
  for (const [label, matches] of categoryMatches) {
    const [otherLabel] = matches;
    if (
      label &&
      otherLabel &&
      label !== otherLabel &&
      matches.size === 1 &&
      reverseMatches.get(otherLabel)?.size === 1
    ) {
      aliases.set(label, otherLabel);
    }
  }
  return aliases;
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
    categoryAliases,
  }: {
    query: string;
    locale: SkillMarketLocale;
    category: string;
    publisher: string;
    categoryAliases?: ReadonlyMap<string, string> | undefined;
  },
) {
  const terms = searchText(query, locale).trim().split(/\s+/).filter(Boolean);
  const categoryCounts = new Map([[allSkills, 0]]);
  const publisherCounts = new Map([[allSkills, 0]]);
  const matches: DesktopSkillMarketEntry[] = [];

  for (const item of source) {
    if (terms.length > 0) {
      const categoryLabel = item.category ?? "";
      const categoryAlias = categoryAliases?.get(categoryLabel) ?? "";
      const searchable = searchText(
        `${item.name} ${item.title} ${item.publisher} ${item.slug} ${categoryLabel} ${categoryAlias}`,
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
