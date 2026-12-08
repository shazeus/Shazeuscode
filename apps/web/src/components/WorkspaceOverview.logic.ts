import { scopeProjectRef, scopedProjectKey } from "@t3tools/client-runtime/environment";
import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { filterVisibleThreadListThreads } from "@t3tools/client-runtime/state/thread-list";
import { sortThreads } from "@t3tools/client-runtime/state/thread-sort";
import { resolveThreadListRowStatus } from "@t3tools/client-runtime/state/thread-status";
import type { EnvironmentId } from "@t3tools/contracts";

import { normalizeSearchText } from "../lib/utils";

const normalize = (value: string) => normalizeSearchText(value).replaceAll("ı", "i");

export const workspaceThreadFilters = ["all", "running", "attention"] as const;
export type WorkspaceThreadFilter = (typeof workspaceThreadFilters)[number];

export function deriveWorkspaceOverview({
  projects,
  threads,
  delegatedUnderParent,
  environmentLabels,
  environmentId = null,
  query,
  filter = "all",
}: {
  projects: ReadonlyArray<EnvironmentProject>;
  threads: ReadonlyArray<EnvironmentThreadShell>;
  delegatedUnderParent: ReadonlySet<string>;
  environmentLabels: ReadonlyMap<EnvironmentId, string>;
  environmentId?: EnvironmentId | null;
  query: string;
  filter?: WorkspaceThreadFilter;
}) {
  const terms = normalize(query).split(" ").filter(Boolean);
  const matches = (...parts: string[]) => {
    const text = normalize(parts.join(" "));
    return terms.every((term) => text.includes(term));
  };
  const activeProjects = projects.filter(
    (project) =>
      project.archivedAt == null &&
      (environmentId === null || project.environmentId === environmentId),
  );
  const projectByKey = new Map(
    activeProjects.map((project) => [
      scopedProjectKey(scopeProjectRef(project.environmentId, project.id)),
      project,
    ]),
  );
  const matchingProjects = activeProjects
    .filter(
      (project) =>
        !project.isScratch &&
        matches(project.title, environmentLabels.get(project.environmentId) ?? ""),
    )
    .toSorted((left, right) => left.title.localeCompare(right.title));
  const matchesByStatus = { all: 0, running: 0, attention: 0 };
  const threadRows = sortThreads(
    filterVisibleThreadListThreads(threads, { delegatedUnderParent, environmentId }),
    "updated_at",
  ).flatMap((thread) => {
    const project = projectByKey.get(
      scopedProjectKey(scopeProjectRef(thread.environmentId, thread.projectId)),
    );
    const environmentLabel = environmentLabels.get(thread.environmentId) ?? "";
    if (!project || !matches(thread.title, project.title, environmentLabel)) return [];
    const status = resolveThreadListRowStatus(thread);
    const needsAttention =
      status === "approval" ||
      status === "input" ||
      status === "request" ||
      status === "failed" ||
      status === "limited";
    const isRunning = status === "working" || status === "preparing";
    matchesByStatus.all++;
    if (needsAttention) matchesByStatus.attention++;
    if (isRunning) matchesByStatus.running++;
    if ((filter === "attention" && !needsAttention) || (filter === "running" && !isRunning))
      return [];
    return [{ thread, project, status, environmentLabel, needsAttention, isRunning }];
  });

  return { matchingProjects, threadRows, matchesByStatus, searching: terms.length > 0 };
}
