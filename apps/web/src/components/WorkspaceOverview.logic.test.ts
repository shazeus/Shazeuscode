import { previewThreads } from "@t3tools/client-runtime/thread-row-preview-threads";
import { EnvironmentId, ProviderInstanceId, ThreadId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { deriveWorkspaceOverview } from "./WorkspaceOverview.logic";

const localId = EnvironmentId.make("local");
const remoteId = EnvironmentId.make("remote");
const example = previewThreads({
  environmentId: localId,
  providerInstanceId: ProviderInstanceId.make("codex"),
  now: Date.parse("2026-12-08T12:00:00Z"),
  random: null,
})[0]!;

const localProject = { ...example.project, title: "Çalışma Alanı" };
const remoteProject = { ...example.project, environmentId: remoteId, title: "Uzaktaki Proje" };
const remoteThread = {
  ...example.thread,
  environmentId: remoteId,
  id: ThreadId.make("waiting-for-input"),
  title: "Yayın kontrolü",
  hasPendingUserInput: true,
};
const archivedThread = {
  ...remoteThread,
  id: ThreadId.make("archived"),
  archivedAt: remoteThread.updatedAt,
};
const inputs = {
  projects: [localProject, remoteProject],
  threads: [example.thread, remoteThread, archivedThread],
  delegatedUnderParent: new Set<string>(),
  environmentLabels: new Map([
    [localId, "Mac"],
    [remoteId, "Sunucu"],
  ]),
};

describe("workspace overview", () => {
  it("matches Turkish project names and scopes identical project IDs by machine", () => {
    const local = deriveWorkspaceOverview({
      ...inputs,
      query: "mac calisma",
    });
    expect(local.matchingProjects).toEqual([localProject]);
    expect(local.threadRows.map((row) => row.project)).toEqual([localProject]);

    const remote = deriveWorkspaceOverview({
      ...inputs,
      query: "sunucu yayin",
    });
    expect(remote.threadRows.map((row) => row.thread.id)).toEqual([remoteThread.id]);
    expect(remote.threadRows[0]?.project).toBe(remoteProject);
  });

  it("lists chats waiting on the user in the attention view and excludes archives", () => {
    const { threadRows } = deriveWorkspaceOverview({ ...inputs, query: "", filter: "attention" });
    expect(threadRows.map(({ thread, status }) => [thread.id, status])).toEqual([
      [remoteThread.id, "input"],
    ]);
  });

  it("counts each status within the selected machine and matching search results", () => {
    const local = deriveWorkspaceOverview({
      ...inputs,
      environmentId: localId,
      query: "calisma",
      filter: "running",
    });
    expect(local.matchingProjects).toEqual([localProject]);
    expect(local.matchesByStatus).toEqual({ all: 1, running: 1, attention: 0 });
    expect(local.threadRows.map(({ thread }) => thread.id)).toEqual([example.thread.id]);

    const remote = deriveWorkspaceOverview({
      ...inputs,
      environmentId: remoteId,
      query: "yayin",
      filter: "running",
    });
    expect(remote.matchesByStatus).toEqual({ all: 1, running: 0, attention: 1 });
    expect(remote.threadRows).toEqual([]);
  });
});
