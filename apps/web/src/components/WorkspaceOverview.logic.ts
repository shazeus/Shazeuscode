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

export function deriveWorkspaceOverview({
  projects,
  threads,
  delegatedUnderParent,
  environmentLabels,
  query,
  attentionOnly,
}: {
  projects: ReadonlyArray<EnvironmentProject>;
  threads: ReadonlyArray<EnvironmentThreadShell>;
  delegatedUnderParent: ReadonlySet<string>;
  environmentLabels: ReadonlyMap<EnvironmentId, string>;
  query: string;
  attentionOnly: boolean;
}) {
  const terms = normalize(query).split(" ").filter(Boolean);
  const matches = (...parts: string[]) => {
    const text = normalize(parts.join(" "));
    return terms.every((term) => text.includes(term));
  };
  const activeProjects = projects.filter((project) => project.archivedAt == null);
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
  const threadRows = sortThreads(
    filterVisibleThreadListThreads(threads, { delegatedUnderParent }),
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
    return attentionOnly && !needsAttention
      ? []
      : [{ thread, project, status, environmentLabel, needsAttention }];
  });

  return { matchingProjects, threadRows, searching: terms.length > 0 };
}
