import {
  DesktopSkillMarketEntry,
  DesktopSkillMarketResult,
  DesktopSkillTarget,
} from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import { DesktopEnvironment } from "../../app/DesktopEnvironment.ts";
import { installSkill, listSkills } from "../../skills/SkillMarket.ts";
import { makeIpcMethod } from "../DesktopIpc.ts";
import { INSTALL_MARKET_SKILL_CHANNEL, LIST_MARKET_SKILLS_CHANNEL } from "../channels.ts";

class SkillCatalogUnavailable extends Schema.TaggedError<SkillCatalogUnavailable>()(
  "SkillCatalogUnavailable",
  {},
) {}

export const listMarketSkills = makeIpcMethod({
  channel: LIST_MARKET_SKILLS_CHANNEL,
  payload: Schema.Literals(["en", "tr"]),
  result: Schema.Array(DesktopSkillMarketEntry),
  handler: Effect.fn("desktop.skillMarket.list")(function* (locale) {
    const { homeDirectory } = yield* DesktopEnvironment;
    return yield* Effect.tryPromise({
      try: () => listSkills(locale, homeDirectory),
      catch: () => new SkillCatalogUnavailable(),
    });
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
