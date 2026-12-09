import type { ExecutionEnvironmentPlatformOs, McpServerTransport } from "@t3tools/contracts";

export const ROBLOX_PROJECT_FILES = [
  "default.project.json",
  "rokit.toml",
  "aftman.toml",
  "wally.toml",
  "selene.toml",
  "stylua.toml",
] as const;

type RobloxProjectFile = (typeof ROBLOX_PROJECT_FILES)[number];
export type RobloxTask = "build" | "polish" | "playtest" | "share";
export type RobloxWorkflow = "auto" | "studio" | "rojo";

export const ROBLOX_STUDIO_MCP_NAME = "roblox-studio";
export const ROBLOX_STUDIO_NAME = "Roblox Studio";
export const ROBLOX_STUDIO_MCP_URL = "https://create.roblox.com/docs/studio/mcp";

export function detectedRobloxProjectFiles(
  entries: ReadonlyArray<{ readonly kind: string } | null>,
): readonly RobloxProjectFile[] {
  return ROBLOX_PROJECT_FILES.filter((_, index) => entries[index]?.kind === "file");
}

export function robloxStudioMcpTransport(
  os: ExecutionEnvironmentPlatformOs | undefined,
): Extract<McpServerTransport, { readonly type: "stdio" }> | null {
  switch (os) {
    case "windows":
      return {
        type: "stdio",
        command: "cmd.exe",
        // Delayed expansion keeps spaces and metacharacters in the profile path in one token.
        args: ["/d", "/v:on", "/c", "!LOCALAPPDATA!\\Roblox\\mcp.bat"],
        env: [],
      };
    case "darwin":
      return {
        type: "stdio",
        command: "/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP",
        args: [],
        env: [],
      };
    default:
      return null;
  }
}

const taskDirections: Record<RobloxTask, string> = {
  build:
    "Build an original Roblox experience around a complete first session. Teach the goal at spawn, bring players into the core loop quickly, and implement success, failure, reward, and replay. Establish one visual direction and use clear feedback so players know what their actions did. Test the first session before adding more content.",
  polish:
    "Improve the existing experience. Play or inspect the current player journey first. Pick the highest-impact problems in onboarding, controls, feedback, UI, and performance. Make small, coherent passes and verify the affected gameplay after each pass.",
  playtest:
    "Perform a read-only QA pass. Limit work to inspection and temporary Studio Play sessions using development data. Stop the session after checking spawn, the core loop, failure and retry, respawn, and multiplayer state. Report findings with severity, expected and observed behavior, and steps a creator can follow to reproduce them.",
  share:
    "Prepare the experience for a private test share. Exercise the complete first-session loop from a fresh spawn, including failure, recovery, replay, and reconnection. Fix blockers in the selected source of truth and retest the exact build you hand over.",
};

const sourceDirections: Record<RobloxWorkflow, string> = {
  auto: "Inspect the workspace and the selected place to establish the source of truth. Prefer the existing Rojo or Studio Sync configuration when present. Use the Studio DataModel for Studio-owned content.",
  studio:
    "Use the selected Studio place as the source of truth for Studio-owned content. Identify which scripts and instances are managed by project files.",
  rojo: "Use the selected Rojo project as the source of truth for synced content. Read its project manifest and confirm which Studio place it maps to.",
};

export function buildRobloxStudioPrompt(input: {
  readonly task: RobloxTask;
  readonly workflow: RobloxWorkflow;
  readonly files: readonly RobloxProjectFile[];
  readonly brief: string;
  readonly locale: string;
}): string {
  const brief = input.brief.trim();
  const lines = [
    "# " + ROBLOX_STUDIO_NAME,
    taskDirections[input.task],
    sourceDirections[input.workflow],
    ...(input.files.length === 0
      ? []
      : ["Files detected at the project root: " + input.files.join(", ") + "."]),
    "Start by checking which tools are available. With Studio MCP, use list_roblox_studios and get_studio_state to confirm the intended place, then use search_game_tree and script_read to inspect it. Ask me to pick the place if the target is ambiguous. If Studio is unavailable, continue with the project files where possible and identify the Studio steps I need to run.",
    ...(input.task === "playtest"
      ? [
          "Use read-only verification commands where available. Check server authority for gameplay and rewards, then review UI readability, safe areas, input support, and consistent feedback across the target devices.",
        ]
      : [
          "Edit Rojo-managed content on disk, then sync through the project's existing Rojo workflow. Use Studio tools such as multi_edit for Studio-owned scripts. Use the project's pinned tools and run its existing tests. Run StyLua for formatting and Selene for linting when configured.",
          "Keep gameplay state and rewards server-authoritative. Validate remote requests on the server and keep client code focused on input, presentation, and feedback. Match the existing module conventions and use typed Luau where it improves correctness. Check readable UI, safe areas, and inputs across the target devices. Use original or licensed assets with consistent lighting, sound, and motion.",
        ]),
    "Use Creator Hub or Studio MCP documentation to check Roblox API behavior.",
    "Verify the player journey in Studio Play and use Server & Clients for multiplayer changes. Use start_stop_play and get_console_output when available. Check client and server Output and exercise touch input in Device Emulator when applicable. Profile measured bottlenecks with MicroProfiler. Record the checks you ran, observations, and remaining issues. Mark blocked checks as unverified. Keep playtesting in the intended development place.",
    ...(input.task === "share"
      ? [
          "Test a fresh join, a complete round, and a repeat round in Studio Play. For multiplayer, also run two clients in Server & Clients and check join-in-progress, respawn, and shared state. Verify the small-screen HUD and touch targets in Device Emulator for mobile support. Test save and rejoin on development data when progression is saved.",
          "Hand over one playable .rbxl or .rbxlx file with the required scripts, map, and UI together. Use Studio Save to File for a Studio-owned place or the existing Rojo build for a file-managed project. Reopen that file and record where it is saved. Check asset ownership and permissions for the target experience. Include a short title, player-facing description, supported devices, and the checks and results in your handoff.",
          "Report blockers with evidence and withhold the ready-to-share verdict if the exported place or a required player path is unverified. Leave publishing and visibility changes to me.",
        ]
      : []),
    ...(input.locale.toLowerCase().split(/[-_]/u)[0] === "tr" ? ["Respond in Turkish."] : []),
    ...(brief ? ["## My brief\n" + brief] : []),
  ];
  return lines.join("\n\n");
}
