import { createFileRoute } from "@tanstack/react-router";
import { BUILT_IN_THEMES, getThemeDisplayName } from "@t3tools/shared/themePalettes";
import { useMessages } from "gt-react";

import { AppearanceSettingsPanel } from "../components/settings/AppearanceSettingsPanel";

function SettingsAppearanceRoute() {
  const { themeQuery } = Route.useSearch();
  const resolve = useMessages();
  const theme = BUILT_IN_THEMES.find(({ id }) => id === themeQuery);
  return (
    <AppearanceSettingsPanel initialThemeQuery={theme ? getThemeDisplayName(theme, resolve) : ""} />
  );
}

export const Route = createFileRoute("/_chat/settings/appearance")({
  validateSearch: (raw: Record<string, unknown>): { themeQuery?: string | undefined } => ({
    themeQuery: BUILT_IN_THEMES.find(({ id }) => id === raw.themeQuery)?.id,
  }),
  component: SettingsAppearanceRoute,
});
