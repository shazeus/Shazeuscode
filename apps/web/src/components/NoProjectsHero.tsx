import { workspaceAreaProps } from "../lib/workspaceFocus";
import { Link } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { Gamepad2Icon, MessageSquareDashedIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { openCommandPalette } from "../commandPaletteBus";
import { isElectron } from "../env";
import { useScratchProject } from "../hooks/useScratchProject";
import { usePrimaryEnvironmentId } from "../state/environments";
import { Button } from "./ui/button";
import { SidebarInset } from "./ui/sidebar";
import { Spinner } from "./ui/spinner";
import { stackedThreadToast, toastManager } from "./ui/toast";
import { WorkspacePageHeader } from "./WorkspacePageHeader";

export function NoProjectsHero() {
  const gt = useGT();
  const contentArea = workspaceAreaProps("home", 1, gt`Home`);
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const { scratchEnvironmentId, startScratchThread } = useScratchProject();
  const scratchTargetEnvironmentId = scratchEnvironmentId(primaryEnvironmentId);
  const [startingScratch, setStartingScratch] = useState(false);

  const openScratch = async () => {
    if (scratchTargetEnvironmentId === null || startingScratch) return;
    setStartingScratch(true);
    await startScratchThread(scratchTargetEnvironmentId).catch(() => {
      toastManager.add(
        stackedThreadToast({ type: "error", title: gt`Could not start without a project` }),
      );
    });
    setStartingScratch(false);
  };

  return (
    <SidebarInset
      {...contentArea}
      role="main"
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background"
        data-scode-wallpaper="draft"
      >
        {/* The desktop window only moves where CSS opts in, so keep a titlebar strip. */}
        {isElectron ? <WorkspacePageHeader electron data-scode-home-header="" /> : null}
        <div className="scrollbar-gutter-both flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto my-auto w-full max-w-xl rounded-2xl border border-border/70 bg-card px-5 py-7 text-card-foreground shadow-sm sm:p-9">
            <img
              src="/shazeus-black.svg"
              alt=""
              width={36}
              height={36}
              className="mb-5 size-9 dark:invert"
            />
            <h1 className="font-brand text-2xl font-semibold tracking-tight sm:text-3xl">
              <T>What should we work on?</T>
            </h1>
            <p className="mt-2 max-w-prose text-sm text-muted-foreground">
              {scratchTargetEnvironmentId === null
                ? gt`Add a project to start your first thread.`
                : gt`Add a project, or start without one.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button size="sm-touch" onClick={() => openCommandPalette({ open: "add-project" })}>
                <PlusIcon />
                <T>Add project</T>
              </Button>
              <Button
                size="sm-touch"
                variant="outline"
                render={<Link to="/workspace" search={{ starter: "roblox" }} />}
              >
                <Gamepad2Icon aria-hidden />
                <T>Roblox workflow</T>
              </Button>
              {scratchTargetEnvironmentId === null ? null : (
                <Button
                  size="sm-touch"
                  variant="outline"
                  disabled={startingScratch}
                  onClick={() => void openScratch()}
                >
                  {startingScratch ? <Spinner aria-hidden /> : <MessageSquareDashedIcon />}
                  <T>Start without a project</T>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </SidebarInset>
  );
}
