import {
  DesktopSkillMarketEntry,
  DesktopSkillMarketOpenFolderResult,
  DesktopSkillMarketResult,
  DesktopSkillTarget,
} from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Electron from "electron";

import { DesktopEnvironment } from "../../app/DesktopEnvironment.ts";
import { installSkill, listSkills } from "../../skills/SkillMarket.ts";
import { resolveInstalledSkillFolder } from "../../skills/SkillMarketInstallations.ts";
import { makeIpcMethod } from "../DesktopIpc.ts";
import {
  INSTALL_MARKET_SKILL_CHANNEL,
  LIST_MARKET_SKILLS_CHANNEL,
  OPEN_MARKET_SKILL_FOLDER_CHANNEL,
} from "../channels.ts";

let catalogForFolderOpening: readonly Pick<DesktopSkillMarketEntry, "slug" | "name">[] = [];
let latestCatalogRequest = 0;

class SkillCatalogUnavailable extends Schema.TaggedError<SkillCatalogUnavailable>()(
  "SkillCatalogUnavailable",
  {},
) {}

export const listMarketSkills = makeIpcMethod({
  channel: LIST_MARKET_SKILLS_CHANNEL,
  payload: Schema.Literals(["en", "tr"]),
  result: Schema.Array(DesktopSkillMarketEntry),
  handler: Effect.fn("desktop.skillMarket.list")(function* (locale) {
    const request = ++latestCatalogRequest;
    const { homeDirectory } = yield* DesktopEnvironment;
    const items = yield* Effect.tryPromise({
      try: () => listSkills(locale, homeDirectory),
      catch: () => new SkillCatalogUnavailable(),
    });
    if (request === latestCatalogRequest) {
      catalogForFolderOpening = items.map(({ slug, name }) => ({ slug, name }));
    }
    return items;
  }),
});

export const installMarketSkill = makeIpcMethod({
  channel: INSTALL_MARKET_SKILL_CHANNEL,
  payload: Schema.Struct({ slug: Schema.String, target: DesktopSkillTarget }),
  result: DesktopSkillMarketResult,
  handler: Effect.fn("desktop.skillMarket.install")(function* ({ slug, target }) {
    const { homeDirectory } = yield* DesktopEnvironment;
    return yield* Effect.promise(() => installSkill(homeDirectory, slug, target));
  }),
});

export const openMarketSkillFolder = makeIpcMethod({
  channel: OPEN_MARKET_SKILL_FOLDER_CHANNEL,
  payload: Schema.Struct({ slug: Schema.String, target: DesktopSkillTarget }),
  result: DesktopSkillMarketOpenFolderResult,
  handler: Effect.fn("desktop.skillMarket.openFolder")(function* ({ slug, target }) {
    const { homeDirectory } = yield* DesktopEnvironment;
    return yield* Effect.promise(async () => {
      const install = await resolveInstalledSkillFolder(
        homeDirectory,
        target,
        catalogForFolderOpening,
        slug,
      );
      if (install.status !== "verified") return install.status;
      const error = await Electron.shell.openPath(install.path).catch(() => "open failed");
      return error === "" ? ("opened" as const) : ("failed" as const);
    });
  }),
});
