import { scopeProjectRef, scopedProjectKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import type { EnvironmentId } from "@t3tools/contracts";
import { Link } from "@tanstack/react-router";
import { useLocale, useMessages } from "gt-react";
import { ArrowUpRightIcon, DownloadIcon, Gamepad2Icon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";

import { openCommandPalette } from "../../commandPaletteBus";
import { useNewThreadHandler } from "../../hooks/useHandleNewThread";
import { filesystemEnvironment, useFilesystemReadAccess } from "../../state/filesystem";
import { useEnvironmentQuery } from "../../state/query";
import { joinHostPath } from "../files/filePath";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Spinner } from "../ui/spinner";
import { Textarea } from "../ui/textarea";
import crystalCircuitUrl from "./crystal-circuit.rbxlx?url";
import {
  buildRobloxStudioPrompt,
  detectedRobloxProjectFiles,
  ROBLOX_PROJECT_FILES,
  ROBLOX_STUDIO_MCP_URL,
  type RobloxTask,
  type RobloxWorkflow,
} from "./robloxStudio.logic";
import { robloxStudioCopy } from "./robloxStudioCopy";

const taskOptions = ["build", "polish", "playtest", "share"] as const;
const workflowOptions = ["auto", "studio", "rojo"] as const;

export function RobloxStudioDialog({
  projects,
  environmentLabels,
  onClose,
}: {
  readonly projects: readonly EnvironmentProject[];
  readonly environmentLabels: ReadonlyMap<EnvironmentId, string>;
  readonly onClose: () => void;
}) {
  const locale = useLocale();
  const copy = robloxStudioCopy(useMessages());
  const startThread = useNewThreadHandler();
  const formId = useId();
  const [projectKey, setProjectKey] = useState<string | null>(null);
  const [task, setTask] = useState<RobloxTask>("build");
  const [workflow, setWorkflow] = useState<RobloxWorkflow>("auto");
  const [brief, setBrief] = useState("");
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);

  const choices = projects
    .filter((project) => !project.isScratch && project.archivedAt == null)
    .map((project) => {
      const ref = scopeProjectRef(project.environmentId, project.id);
      const machine = environmentLabels.get(project.environmentId);
      return {
        project,
        ref,
        key: scopedProjectKey(ref),
        label: machine === undefined ? project.title : project.title + " · " + machine,
      };
    });
  const selected =
    choices.find((choice) => choice.key === projectKey) ??
    (projectKey === null && choices.length === 1 ? choices[0] : undefined);
  const access = useFilesystemReadAccess(selected?.project.environmentId ?? null);
  const metadata = useEnvironmentQuery(
    selected === undefined || !access.canReadFiles
      ? null
      : filesystemEnvironment.getMetadata({
          environmentId: selected.project.environmentId,
          input: {
            paths: ROBLOX_PROJECT_FILES.map((file) =>
              joinHostPath(selected.project.workspaceRoot, file),
            ),
          },
        }),
  );
  const files = metadata.isSuccess ? detectedRobloxProjectFiles(metadata.data?.entries ?? []) : [];
  const canStart = selected !== undefined && !starting && (task !== "build" || brief.trim() !== "");

  const openDraft = async () => {
    if (!canStart || selected === undefined) return;
    setStarting(true);
    setFailed(false);
    const prompt = buildRobloxStudioPrompt({ task, workflow, files, brief, locale });
    try {
      const opened = await startThread(selected.ref, { prompt, replace: true });
      if (opened === null) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setStarting(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !starting) onClose();
      }}
    >
      <DialogPopup className="max-w-xl" showCloseButton={!starting}>
        <DialogHeader>
          <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Gamepad2Icon aria-hidden className="size-5" />
          </div>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="grid gap-3 rounded-xl border border-border bg-muted/35 p-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className="text-sm font-medium">{copy.starter}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{copy.starterInfo}</p>
            </div>
            <div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                render={<a href={crystalCircuitUrl} download="Crystal Circuit.rbxlx" />}
              >
                <DownloadIcon aria-hidden />
                {copy.starterAction}
              </Button>
            </div>
          </div>
          {choices.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.noProjects}</p>
          ) : (
            <form
              id={formId}
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void openDraft();
              }}
            >
              <div className="grid gap-1.5">
                <Label id={formId + "-project"}>{copy.project}</Label>
                <Select
                  value={selected?.key ?? null}
                  onValueChange={setProjectKey}
                  disabled={starting}
                >
                  <SelectTrigger size="lg" aria-labelledby={formId + "-project"}>
                    <SelectValue placeholder={copy.chooseProject}>
                      {selected?.label ?? copy.chooseProject}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectPopup alignItemWithTrigger={false}>
                    {choices.map((choice) => (
                      <SelectItem key={choice.key} value={choice.key} label={choice.label}>
                        <span className="truncate">{choice.label}</span>
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
              </div>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-1.5">
                  <Label id={formId + "-task"}>{copy.task}</Label>
                  <Select
                    value={task}
                    onValueChange={(value) => {
                      if (value) setTask(value);
                    }}
                    disabled={starting}
                  >
                    <SelectTrigger size="lg" aria-labelledby={formId + "-task"}>
                      <SelectValue>{copy.tasks[task]}</SelectValue>
                    </SelectTrigger>
                    <SelectPopup alignItemWithTrigger={false}>
                      {taskOptions.map((option) => (
                        <SelectItem key={option} value={option} label={copy.tasks[option]}>
                          {copy.tasks[option]}
                        </SelectItem>
                      ))}
                    </SelectPopup>
                  </Select>
                </div>
                <div className="grid min-w-0 gap-1.5">
                  <Label id={formId + "-workflow"}>{copy.workflow}</Label>
                  <Select
                    value={workflow}
                    onValueChange={(value) => {
                      if (value) setWorkflow(value);
                    }}
                    disabled={starting}
                  >
                    <SelectTrigger size="lg" aria-labelledby={formId + "-workflow"}>
                      <SelectValue>{copy.workflows[workflow]}</SelectValue>
                    </SelectTrigger>
                    <SelectPopup alignItemWithTrigger={false}>
                      {workflowOptions.map((option) => (
                        <SelectItem key={option} value={option} label={copy.workflows[option]}>
                          {copy.workflows[option]}
                        </SelectItem>
                      ))}
                    </SelectPopup>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={formId + "-brief"}>{copy.brief}</Label>
                <Textarea
                  id={formId + "-brief"}
                  rows={3}
                  placeholder={copy.briefs[task]}
                  required={task === "build"}
                  value={brief}
                  disabled={starting}
                  onChange={(event) => setBrief(event.currentTarget.value)}
                />
              </div>
              <div className="grid gap-2 rounded-xl border border-border bg-muted/35 p-3 text-sm">
                <div role="status" className="min-w-0 text-muted-foreground">
                  {files.length > 0 ? (
                    <>
                      <p className="font-medium text-foreground">{copy.detected}</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {files.map((file) => (
                          <li
                            key={file}
                            className="rounded-md bg-background px-2 py-0.5 font-mono text-xs"
                          >
                            {file}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p>
                      {selected !== undefined && (access.isPending || metadata.isPending)
                        ? copy.scanning
                        : copy.inspect}
                    </p>
                  )}
                </div>
                <p className="text-muted-foreground">{copy.studioSetup}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {selected === undefined ? null : (
                    <Link
                      to="/settings/tools"
                      search={{ machine: selected.project.environmentId }}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {copy.studioSettings}
                    </Link>
                  )}
                  <a
                    href={ROBLOX_STUDIO_MCP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
                  >
                    {copy.docs}
                    <ArrowUpRightIcon aria-hidden className="size-3.5" />
                  </a>
                </div>
              </div>
              {failed ? (
                <p role="alert" className="text-sm text-destructive">
                  {copy.failed}
                </p>
              ) : null}
            </form>
          )}
        </DialogPanel>
        <DialogFooter>
          <Button variant="outline" disabled={starting} onClick={onClose}>
            {copy.cancel}
          </Button>
          {choices.length === 0 ? (
            <Button
              onClick={() => {
                onClose();
                openCommandPalette({ open: "add-project" });
              }}
            >
              <PlusIcon aria-hidden />
              {copy.addProject}
            </Button>
          ) : (
            <Button type="submit" form={formId} disabled={!canStart}>
              {starting ? <Spinner size="sm" aria-hidden /> : null}
              {copy.create}
            </Button>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
