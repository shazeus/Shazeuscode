import { createFileRoute } from "@tanstack/react-router";

import { WorkspaceOverview } from "../components/WorkspaceOverview";

export const Route = createFileRoute("/_chat/workspace")({
  component: WorkspaceOverview,
});
