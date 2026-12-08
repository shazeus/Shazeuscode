import {
  scopeProjectRef,
  scopedProjectKey,
  scopeThreadRef,
  scopedThreadKey,
} from "@t3tools/client-runtime/environment";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import { Link } from "@tanstack/react-router";
import { T, useGT, useMessages } from "gt-react";
import {
  ArrowRightIcon,
  FolderIcon,
  LayoutGridIcon,
  MessageSquareIcon,
  MessageSquarePlusIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react";
import { useState } from "react";

import { openCommandPalette } from "../commandPaletteBus";
import { isElectron } from "../env";
import { useNewThreadHandler } from "../hooks/useHandleNewThread";
import { useClientSettings } from "../hooks/useSettings";
import {
  useAllEnvironmentShellsBootstrapped,
  useDelegatedUnderParent,
  useProjects,
  useVisibleThreadShells,
} from "../state/entities";
import { useEnvironments } from "../state/environments";
import { buildThreadRouteParams } from "../threadRoutes";
import { formatDayAwareTimestamp } from "../timestampFormat";
import { workspaceAreaProps } from "../lib/workspaceFocus";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { SidebarInset } from "./ui/sidebar";
import { Spinner } from "./ui/spinner";
import { stackedThreadToast, toastManager } from "./ui/toast";
import { WorkspacePageHeader } from "./WorkspacePageHeader";
import { deriveWorkspaceOverview } from "./WorkspaceOverview.logic";

const SCREEN_ROW =
  "group flex min-h-14 w-full min-w-0 items-center gap-3 rounded-lg px-2 py-2.5 text-start outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none";

export function WorkspaceOverview() {
  const gt = useGT();
  const resolve = useMessages();
  const { environments } = useEnvironments();
  const projects = useProjects();
  const threads = useVisibleThreadShells();
  const delegatedUnderParent = useDelegatedUnderParent();
  const ready = useAllEnvironmentShellsBootstrapped();
  const startThread = useNewThreadHandler();
  const timestampFormat = useClientSettings((settings) => settings.timestampFormat);
  const [query, setQuery] = useState("");
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [startingProjectKey, setStartingProjectKey] = useState<string | null>(null);
  const [showAllThreads, setShowAllThreads] = useState(false);
  const environmentLabels = new Map(
    environments.map(({ environmentId, label }) => [environmentId, label]),
  );
  const { matchingProjects, threadRows, searching } = deriveWorkspaceOverview({
    projects,
    threads,
    delegatedUnderParent,
    environmentLabels,
    query,
    attentionOnly,
  });

  const openProject = async (project: EnvironmentProject) => {
    const ref = scopeProjectRef(project.environmentId, project.id);
    setStartingProjectKey(scopedProjectKey(ref));
    try {
      if ((await startThread(ref)) === null) notifyCouldNotStart();
    } catch {
      notifyCouldNotStart();
    }
    setStartingProjectKey(null);
  };

  function notifyCouldNotStart() {
    toastManager.add(stackedThreadToast({ type: "error", title: gt`Couldn’t start a new thread` }));
  }

  const threadLimit = 8;
  const displayedThreads =
    showAllThreads || searching ? threadRows : threadRows.slice(0, threadLimit);
  const addProject = () => openCommandPalette({ open: "add-project" });

  return (
    <SidebarInset
      {...workspaceAreaProps("home", 1, gt`Workspace overview`)}
      role="main"
      className="h-dvh min-h-0 overflow-hidden"
    >
      <div
        data-scode-wallpaper="draft"
        className="flex min-h-0 min-w-0 flex-1 flex-col bg-background"
      >
        <WorkspacePageHeader electron={isElectron} data-scode-home-header="">
          <LayoutGridIcon aria-hidden className="size-4 text-muted-foreground" />
          <span className="truncate text-sm font-medium">
            <T>Workspace overview</T>
          </span>
        </WorkspacePageHeader>
        <div className="scrollbar-gutter-both min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-6 pb-12 sm:gap-5 sm:px-8 sm:pt-9">
            <section className="flex flex-wrap items-end justify-between gap-5 rounded-2xl border border-border/70 bg-card px-5 py-6 sm:px-7">
              <div>
                <h1 className="font-brand text-2xl font-semibold tracking-tight sm:text-3xl">
                  <T>Your workspace</T>
                </h1>
                <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
                  <T>Resume a recent chat or start one in any of your projects.</T>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm-touch" variant="outline" onClick={addProject}>
                  <PlusIcon />
                  <T>Add project</T>
                </Button>
                <Button
                  size="sm-touch"
                  onClick={() => openCommandPalette({ open: "new-thread-in" })}
                >
                  <MessageSquarePlusIcon />
                  <T>New thread</T>
                </Button>
              </div>
              <div className="w-full sm:max-w-sm">
                <Input
                  type="search"
                  size="lg"
                  aria-label={gt`Search projects and chats`}
                  placeholder={gt`Search projects and chats`}
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && query) {
                      event.stopPropagation();
                      setQuery("");
                    }
                  }}
                />
              </div>
            </section>
            <div className="grid min-w-0 items-start gap-4 lg:grid-cols-5 sm:gap-5">
              <section
                aria-labelledby="workspace-threads"
                className="min-w-0 rounded-2xl border border-border/70 bg-card px-3 py-4 sm:px-4 lg:col-span-3"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2">
                  <h2 id="workspace-threads" className="text-sm font-semibold">
                    <T>Recent chats</T>
                  </h2>
                  <Button
                    size="sm-touch"
                    variant={attentionOnly ? "secondary" : "ghost-muted"}
                    aria-pressed={attentionOnly}
                    onClick={() => setAttentionOnly(!attentionOnly)}
                  >
                    <T>Needs attention</T>
                  </Button>
                </div>
                {displayedThreads.length > 0 ? (
                  <ul className="space-y-0.5">
                    {displayedThreads.map(
                      ({ thread, project, status, needsAttention, environmentLabel }) => {
                        const ref = scopeThreadRef(thread.environmentId, thread.id);
                        const statusLabel = needsAttention
                          ? gt`Needs attention`
                          : status === "working" || status === "preparing"
                            ? gt({ context: "status of an active coding conversation" })`Running`
                            : null;
                        return (
                          <li key={scopedThreadKey(ref)}>
                            <Link
                              to="/$environmentId/$threadId"
                              params={buildThreadRouteParams(ref)}
                              className={SCREEN_ROW}
                            >
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                <MessageSquareIcon aria-hidden className="size-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">
                                  {thread.title}
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {environments.length > 1 && environmentLabel
                                    ? `${project.title} · ${environmentLabel}`
                                    : project.title}
                                </span>
                              </span>
                              <span className="shrink-0 text-end">
                                {statusLabel ? (
                                  <span
                                    className={
                                      needsAttention
                                        ? "block text-xs text-warning-foreground"
                                        : "block text-xs text-info"
                                    }
                                  >
                                    {statusLabel}
                                  </span>
                                ) : null}
                                <time
                                  dateTime={thread.updatedAt}
                                  className="text-xs tabular-nums text-muted-foreground"
                                >
                                  {formatDayAwareTimestamp(
                                    thread.updatedAt,
                                    timestampFormat,
                                    undefined,
                                    undefined,
                                    resolve,
                                  )}
                                </time>
                              </span>
                            </Link>
                          </li>
                        );
                      },
                    )}
                  </ul>
                ) : (
                  <div className="flex min-h-28 items-center justify-center gap-2 px-3 py-6 text-center text-sm text-muted-foreground">
                    {!ready && threads.length === 0 ? (
                      <Spinner size="sm" />
                    ) : attentionOnly ? (
                      <T>No chats need attention.</T>
                    ) : searching ? (
                      <T>No matching chats.</T>
                    ) : (
                      <T>No threads yet</T>
                    )}
                  </div>
                )}
                {threadRows.length > threadLimit && !searching ? (
                  <div className="mt-3 flex justify-center border-t border-border pt-3">
                    <Button
                      size="sm-touch"
                      variant="ghost"
                      onClick={() => setShowAllThreads(!showAllThreads)}
                    >
                      {showAllThreads ? <T>Show fewer</T> : <T>Show all recent chats</T>}
                    </Button>
                  </div>
                ) : null}
              </section>
              <section
                aria-labelledby="workspace-projects"
                className="min-w-0 rounded-2xl border border-border/70 bg-card px-3 py-4 sm:px-4 lg:col-span-2"
              >
                <div className="mb-2 flex items-center justify-between gap-2 px-2">
                  <h2 id="workspace-projects" className="text-sm font-semibold">
                    <T>Projects</T>
                  </h2>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={gt`Add project`}
                    onClick={addProject}
                  >
                    <PlusIcon />
                  </Button>
                </div>
                {matchingProjects.length > 0 ? (
                  <ul className="space-y-0.5">
                    {matchingProjects.map((project) => {
                      const key = scopedProjectKey(
                        scopeProjectRef(project.environmentId, project.id),
                      );
                      const environmentLabel = environmentLabels.get(project.environmentId);
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            aria-label={gt`Start a chat in ${{ project: project.title }}`}
                            aria-busy={startingProjectKey === key || undefined}
                            className={SCREEN_ROW}
                            disabled={startingProjectKey !== null}
                            onClick={() => void openProject(project)}
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                              <FolderIcon aria-hidden className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">
                                {project.title}
                              </span>
                              {environmentLabel ? (
                                <span className="block truncate text-xs text-muted-foreground">
                                  {environmentLabel}
                                </span>
                              ) : null}
                            </span>
                            {startingProjectKey === key ? (
                              <Spinner size="sm" />
                            ) : (
                              <ArrowRightIcon
                                aria-hidden
                                className="size-4 shrink-0 text-muted-foreground"
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex min-h-28 items-center justify-center gap-2 px-3 py-6 text-center text-sm text-muted-foreground">
                    {!ready && projects.length === 0 ? (
                      <Spinner size="sm" />
                    ) : searching ? (
                      <>
                        <SearchIcon aria-hidden className="size-4" />
                        <T>No matching projects.</T>
                      </>
                    ) : (
                      <T>No projects yet</T>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </SidebarInset>
  );
}
