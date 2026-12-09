import { connectionStatusText } from "@t3tools/client-runtime/connection";
import {
  scopeProjectRef,
  scopedProjectKey,
  scopeThreadRef,
  scopedThreadKey,
} from "@t3tools/client-runtime/environment";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import type { EnvironmentId } from "@t3tools/contracts";
import { getRouteApi, Link } from "@tanstack/react-router";
import { T, useGT, useLocale, useMessages } from "gt-react";
import {
  ArrowRightIcon,
  FolderIcon,
  Gamepad2Icon,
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
import { ConnectionStatusDot, connectionPhaseDotClassName } from "./ConnectionStatusDot";
import { Input } from "./ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "./ui/select";
import { SidebarInset } from "./ui/sidebar";
import { Spinner } from "./ui/spinner";
import { stackedThreadToast, toastManager } from "./ui/toast";
import { WorkspacePageHeader } from "./WorkspacePageHeader";
import { RobloxStudioDialog } from "./roblox/RobloxStudioDialog";
import {
  deriveWorkspaceOverview,
  workspaceThreadFilters,
  type WorkspaceThreadFilter,
} from "./WorkspaceOverview.logic";

const SCREEN_ROW =
  "group flex min-h-14 w-full min-w-0 items-center gap-3 rounded-lg px-2 py-2.5 text-start outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none";
const THREADS_PER_PAGE = 8;
const workspaceRoute = getRouteApi("/_chat/workspace");

export function WorkspaceOverview() {
  const gt = useGT();
  const resolve = useMessages();
  const locale = useLocale();
  const { starter } = workspaceRoute.useSearch();
  const navigate = workspaceRoute.useNavigate();
  const { environments } = useEnvironments();
  const projects = useProjects();
  const threads = useVisibleThreadShells();
  const delegatedUnderParent = useDelegatedUnderParent();
  const ready = useAllEnvironmentShellsBootstrapped();
  const startThread = useNewThreadHandler();
  const timestampFormat = useClientSettings((settings) => settings.timestampFormat);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<WorkspaceThreadFilter>("all");
  const [environmentId, setEnvironmentId] = useState<EnvironmentId | null>(null);
  const [startingProjectKey, setStartingProjectKey] = useState<string | null>(null);
  const [threadLimit, setThreadLimit] = useState(THREADS_PER_PAGE);
  const environment = environments.find((entry) => entry.environmentId === environmentId);
  const environmentLabels = new Map(
    environments.map(({ environmentId, label }) => [environmentId, label]),
  );
  const { matchingProjects, threadRows, matchesByStatus, searching } = deriveWorkspaceOverview({
    projects,
    threads,
    delegatedUnderParent,
    environmentLabels,
    environmentId: environment?.environmentId ?? null,
    query,
    filter,
  });
  const filterLabels = {
    all: gt`All chats`,
    running: gt({ context: "status of an active coding conversation" })`Running`,
    attention: gt`Needs attention`,
  };
  const number = new Intl.NumberFormat(locale);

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

  const displayedThreads = threadRows.slice(0, threadLimit);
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
                <Button
                  size="sm-touch"
                  variant="outline"
                  render={<Link to="/workspace" search={{ starter: "roblox" }} />}
                >
                  <Gamepad2Icon aria-hidden />
                  <T>Roblox workflow</T>
                </Button>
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
              <div className="flex w-full flex-col gap-2 sm:flex-row">
                <Input
                  className="sm:max-w-sm"
                  type="search"
                  size="lg"
                  aria-label={gt`Search projects and chats`}
                  placeholder={gt`Search projects and chats`}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.currentTarget.value);
                    setThreadLimit(THREADS_PER_PAGE);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && query) {
                      event.stopPropagation();
                      setQuery("");
                      setThreadLimit(THREADS_PER_PAGE);
                    }
                  }}
                />
                {environments.length > 1 ? (
                  <div className="min-w-0 sm:w-56">
                    <Select
                      value={environment?.environmentId ?? ""}
                      onValueChange={(value) => {
                        const selected = environments.find(
                          (entry) => entry.environmentId === value,
                        );
                        setEnvironmentId(selected?.environmentId ?? null);
                        setThreadLimit(THREADS_PER_PAGE);
                      }}
                    >
                      <SelectTrigger size="lg" aria-label={gt`Filter by machine`}>
                        <SelectValue>{environment?.label ?? gt`All machines`}</SelectValue>
                      </SelectTrigger>
                      <SelectPopup alignItemWithTrigger={false}>
                        <SelectItem value="">{gt`All machines`}</SelectItem>
                        {environments.map((entry) => (
                          <SelectItem
                            key={entry.environmentId}
                            value={entry.environmentId}
                            label={entry.label}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <ConnectionStatusDot
                                dotClassName={connectionPhaseDotClassName(entry.connection.phase)}
                              />
                              <span className="min-w-0">
                                <span className="block truncate">{entry.label}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {connectionStatusText(entry.connection, resolve)}
                                </span>
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectPopup>
                    </Select>
                  </div>
                ) : null}
              </div>
            </section>
            <div className="grid min-w-0 items-start gap-4 lg:grid-cols-5 sm:gap-5">
              <section
                aria-labelledby="workspace-threads"
                className="min-w-0 rounded-2xl border border-border/70 bg-card px-3 py-4 sm:px-4 lg:col-span-3"
              >
                <div className="mb-3 space-y-2 px-2">
                  <h2 id="workspace-threads" className="text-sm font-semibold">
                    <T>Recent chats</T>
                  </h2>
                  <div
                    className="flex flex-wrap gap-1"
                    role="group"
                    aria-label={gt`Filter chats by status`}
                  >
                    {workspaceThreadFilters.map((status) => (
                      <Button
                        key={status}
                        size="sm-touch"
                        variant={filter === status ? "secondary" : "ghost-muted"}
                        aria-pressed={filter === status}
                        onClick={() => {
                          setFilter(status);
                          setThreadLimit(THREADS_PER_PAGE);
                        }}
                      >
                        {filterLabels[status]}
                        <span className="tabular-nums">
                          {number.format(matchesByStatus[status])}
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>
                {displayedThreads.length > 0 ? (
                  <ul className="space-y-0.5">
                    {displayedThreads.map(
                      ({ thread, project, isRunning, needsAttention, environmentLabel }) => {
                        const ref = scopeThreadRef(thread.environmentId, thread.id);
                        const statusLabel = needsAttention
                          ? filterLabels.attention
                          : isRunning
                            ? filterLabels.running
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
                    ) : searching ? (
                      <T>No matching chats.</T>
                    ) : filter === "attention" ? (
                      <T>No chats need attention.</T>
                    ) : filter === "running" ? (
                      <T>No chats are running.</T>
                    ) : (
                      <T>No threads yet</T>
                    )}
                  </div>
                )}
                {threadRows.length > THREADS_PER_PAGE ? (
                  <div className="mt-3 flex flex-wrap justify-center gap-1 border-t border-border pt-3">
                    {threadRows.length > threadLimit ? (
                      <Button
                        size="sm-touch"
                        variant="ghost"
                        onClick={() => setThreadLimit((limit) => limit + THREADS_PER_PAGE)}
                      >
                        <T>Show more</T>
                      </Button>
                    ) : null}
                    {threadLimit > THREADS_PER_PAGE ? (
                      <Button
                        size="sm-touch"
                        variant="ghost-muted"
                        onClick={() => setThreadLimit(THREADS_PER_PAGE)}
                      >
                        <T>Show fewer</T>
                      </Button>
                    ) : null}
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
      {starter === "roblox" ? (
        <RobloxStudioDialog
          projects={projects}
          environmentLabels={environmentLabels}
          onClose={() => void navigate({ to: "/workspace", search: {}, replace: true })}
        />
      ) : null}
    </SidebarInset>
  );
}
