import * as Schema from "effect/Schema";

export const DesktopSkillTarget = Schema.Literals(["codex", "claude"]);
export type DesktopSkillTarget = typeof DesktopSkillTarget.Type;

export const DesktopSkillMarketEntry = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  name: Schema.String,
  publisher: Schema.String,
  logo: Schema.NullOr(Schema.String),
  category: Schema.optionalKey(Schema.NullOr(Schema.String)),
  // Relative folder when verified, null for no match, and an omitted provider if it could not be checked.
  localInstalls: Schema.optionalKey(
    Schema.Struct({
      codex: Schema.optionalKey(Schema.NullOr(Schema.String)),
      claude: Schema.optionalKey(Schema.NullOr(Schema.String)),
    }),
  ),
});
export type DesktopSkillMarketEntry = typeof DesktopSkillMarketEntry.Type;

export const DesktopSkillMarketResult = Schema.Union([
  Schema.Struct({
    status: Schema.Literals(["installed", "exists"]),
    folder: Schema.String,
  }),
  Schema.Struct({ status: Schema.Literal("failed") }),
]);
export type DesktopSkillMarketResult = typeof DesktopSkillMarketResult.Type;

export const DesktopSkillMarketOpenFolderResult = Schema.Literals([
  "opened",
  "notFound",
  "ambiguous",
  "unavailable",
  "failed",
]);
export type DesktopSkillMarketOpenFolderResult = typeof DesktopSkillMarketOpenFolderResult.Type;

export interface DesktopSkillMarket {
  list: (locale: "en" | "tr") => Promise<readonly DesktopSkillMarketEntry[]>;
  install: (slug: string, target: DesktopSkillTarget) => Promise<DesktopSkillMarketResult>;
  openInstalledFolder?: (
    slug: string,
    target: DesktopSkillTarget,
  ) => Promise<DesktopSkillMarketOpenFolderResult>;
}
