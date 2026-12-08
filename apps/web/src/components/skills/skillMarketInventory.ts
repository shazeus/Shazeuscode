import type {
  DesktopSkillMarketEntry,
  DesktopSkillMarketResult,
  DesktopSkillTarget,
} from "@t3tools/contracts";

export type SkillInstallResults = Partial<Record<string, DesktopSkillMarketResult>>;

export function skillInstallResult(
  item: DesktopSkillMarketEntry,
  target: DesktopSkillTarget,
  attempt: DesktopSkillMarketResult | undefined,
): DesktopSkillMarketResult | undefined {
  const localFolder = item.localInstalls?.[target];
  return localFolder ? { status: "installed", folder: localFolder } : attempt;
}

export function retainSkillInstallResults(
  previous: readonly DesktopSkillMarketEntry[],
  next: readonly DesktopSkillMarketEntry[],
  attempts: SkillInstallResults,
): SkillInstallResults {
  const previousBySlug = new Map(previous.map((item) => [item.slug, item]));
  const retained: SkillInstallResults = {};
  for (const item of next) {
    for (const target of ["codex", "claude"] as const) {
      if (item.localInstalls?.[target] !== undefined) continue;
      const key = `${target}:${item.slug}`;
      const prior = previousBySlug.get(item.slug);
      const result = prior ? skillInstallResult(prior, target, attempts[key]) : attempts[key];
      if (result) retained[key] = result;
    }
  }
  return retained;
}
