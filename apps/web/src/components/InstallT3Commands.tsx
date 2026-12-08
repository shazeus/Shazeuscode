import { T } from "gt-react";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

export function InstallT3Commands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <a
        href="https://github.com/shazeus/Shazeuscode#run-from-source"
        className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
        target="_blank"
        rel="noreferrer noopener"
      >
        <T>Set up Shazeuscode from source</T>
      </a>
      <CommandBlock command={command} />
    </div>
  );
}
