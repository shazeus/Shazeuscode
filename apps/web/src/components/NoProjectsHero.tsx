import { workspaceAreaProps } from "../lib/workspaceFocus";
import { Link } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import {
  ArrowRightIcon,
  FolderOpenIcon,
  Gamepad2Icon,
  MessageSquareDashedIcon,
} from "lucide-react";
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
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background bg-linear-to-b from-transparent via-background/70 via-54% to-transparent"
        data-scode-wallpaper="draft"
      >
        {/* The desktop window only moves where CSS opts in, so keep a titlebar strip. */}
        {isElectron ? <WorkspacePageHeader electron data-scode-home-header="" /> : null}
        <div className="scrollbar-gutter-both flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8 sm:px-8">
          <section className="mx-auto my-auto w-full max-w-xl py-8 text-center text-foreground sm:py-12">
            <div className="flex flex-col items-center">
              <img
                src="/shazeus-black.svg"
                alt=""
                width={44}
                height={44}
                className="size-11 dark:invert"
              />
              <h1 className="mt-5 font-brand text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
                <T>What are we working on?</T>
              </h1>
              <p className="mt-3 text-sm text-pretty text-muted-foreground sm:text-base">
                <T>Choose a folder or clone a Git repository.</T>
              </p>
            </div>
            <div className="mt-7">
              <Button size="xl" onClick={() => openCommandPalette({ open: "add-project" })}>
                <FolderOpenIcon aria-hidden />
                {gt`Open project`}
                <ArrowRightIcon aria-hidden className="size-4 opacity-70 rtl:rotate-180" />
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {scratchTargetEnvironmentId === null ? null : (
                <Button
                  size="sm-touch"
                  variant="ghost"
                  disabled={startingScratch}
                  onClick={() => void openScratch()}
                >
                  {startingScratch ? (
                    <Spinner aria-hidden />
                  ) : (
                    <MessageSquareDashedIcon aria-hidden />
                  )}
                  <T>Chat without a project</T>
                </Button>
              )}
              <Button
                size="sm-touch"
                variant="ghost"
                render={<Link to="/workspace" search={{ starter: "roblox" }} />}
              >
                <Gamepad2Icon aria-hidden />
                <T>Roblox workflow</T>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </SidebarInset>
  );
}
