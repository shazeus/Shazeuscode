import { createFileRoute } from "@tanstack/react-router";
import { BUILT_IN_THEMES } from "@t3tools/shared/themePalettes";

import { AppearanceSettingsPanel } from "../components/settings/AppearanceSettingsPanel";

function SettingsAppearanceRoute() {
  const { themeQuery } = Route.useSearch();
  const initialThemeQuery = BUILT_IN_THEMES.find(({ id }) => id === themeQuery)?.label;
  return <AppearanceSettingsPanel initialThemeQuery={initialThemeQuery ?? ""} />;
}

export const Route = createFileRoute("/_chat/settings/appearance")({
  validateSearch: (raw: Record<string, unknown>): { themeQuery?: string | undefined } => ({
    themeQuery: BUILT_IN_THEMES.find(({ id }) => id === raw.themeQuery)?.id,
  }),
  component: SettingsAppearanceRoute,
});
