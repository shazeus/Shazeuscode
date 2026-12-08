import { createFileRoute } from "@tanstack/react-router";
import { BUILT_IN_THEME_IDS } from "@t3tools/shared/themePalettes";

import { AppearanceSettingsPanel } from "../components/settings/AppearanceSettingsPanel";

function SettingsAppearanceRoute() {
  const { themeQuery } = Route.useSearch();
  return <AppearanceSettingsPanel initialThemeQuery={themeQuery ?? ""} />;
}

export const Route = createFileRoute("/_chat/settings/appearance")({
  validateSearch: (raw: Record<string, unknown>): { themeQuery?: string | undefined } => ({
    themeQuery: BUILT_IN_THEME_IDS.find((themeId) => themeId === raw.themeQuery),
  }),
  component: SettingsAppearanceRoute,
});
