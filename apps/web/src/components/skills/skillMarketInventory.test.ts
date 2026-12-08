import type { DesktopSkillMarketEntry } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";
import { retainSkillInstallResults, skillInstallResult } from "./skillMarketInventory";

const skill = {
  slug: "publisher--example",
  name: "example",
  title: "Example skill",
  publisher: "Publisher",
  logo: null,
} satisfies DesktopSkillMarketEntry;

describe("Skill Market inventory after refresh", () => {
  it("retains a provider's last known folder if the latest inventory could not check it", () => {
    const previous = { ...skill, localInstalls: { codex: "example", claude: "installed-claude" } };
    const refreshed = { ...skill, localInstalls: { claude: null } };
    const retained = retainSkillInstallResults([previous], [refreshed], {});

    expect(skillInstallResult(refreshed, "codex", retained[`codex:${skill.slug}`])).toEqual({
      status: "installed",
      folder: "example",
    });
    expect(
      skillInstallResult(refreshed, "claude", retained[`claude:${skill.slug}`]),
    ).toBeUndefined();
  });

  it("keeps legacy session installs until a provider check can confirm its folder", () => {
    const attempts = {
      [`codex:${skill.slug}`]: { status: "installed", folder: "example" },
    } as const;
    expect(retainSkillInstallResults([skill], [skill], attempts)).toEqual(attempts);
    expect(
      retainSkillInstallResults([skill], [{ ...skill, localInstalls: { codex: null } }], attempts),
    ).toEqual({});
    expect(retainSkillInstallResults([skill], [], attempts)).toEqual({});
  });
});
