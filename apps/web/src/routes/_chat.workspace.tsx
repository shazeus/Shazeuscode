import { createFileRoute } from "@tanstack/react-router";

import { WorkspaceOverview } from "../components/WorkspaceOverview";

export const Route = createFileRoute("/_chat/workspace")({
  validateSearch: (search: Record<string, unknown>): { starter?: "roblox" } =>
    search.starter === "roblox" ? { starter: "roblox" } : {},
  component: WorkspaceOverview,
});
