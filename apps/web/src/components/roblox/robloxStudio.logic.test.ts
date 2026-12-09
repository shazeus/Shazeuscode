import { describe, expect, it } from "vite-plus/test";

import {
  buildRobloxStudioPrompt,
  detectedRobloxProjectFiles,
  ROBLOX_PROJECT_FILES,
  robloxStudioMcpTransport,
} from "./robloxStudio.logic";

describe("Roblox Studio workflow", () => {
  it("uses file metadata as evidence and ignores missing files or same-named directories", () => {
    const entries = ROBLOX_PROJECT_FILES.map((file) =>
      file === "default.project.json"
        ? { kind: "file" as const }
        : file === "rokit.toml"
          ? { kind: "directory" as const }
          : null,
    );

    expect(detectedRobloxProjectFiles(entries)).toEqual(["default.project.json"]);
  });

  it("keeps Rojo-managed edits on disk and gives the agent the original brief", () => {
    const prompt = buildRobloxStudioPrompt({
      task: "build",
      workflow: "auto",
      files: ["default.project.json", "rokit.toml"],
      brief: "  Denizin altında geçen bir keşif oyunu.  ",
      locale: "tr-TR",
    });

    expect(prompt).toContain("default.project.json, rokit.toml");
    expect(prompt).toContain("Edit Rojo-managed content on disk");
    expect(prompt).toContain("Denizin altında geçen bir keşif oyunu.");
    expect(prompt).toContain("Respond in Turkish.");
  });

  it("requires actual Studio evidence for a playtest and keeps findings separate from edits", () => {
    const prompt = buildRobloxStudioPrompt({
      task: "playtest",
      workflow: "studio",
      files: [],
      brief: "",
      locale: "en",
    });

    expect(prompt).toContain("Perform a read-only QA pass");
    expect(prompt).toContain("temporary Studio Play sessions using development data");
    expect(prompt).toContain("list_roblox_studios");
    expect(prompt).toContain("client and server Output");
    expect(prompt).toContain("Mark blocked checks as unverified");
    expect(prompt).not.toContain("multi_edit");
  });

  it("prepares one playable place for review and keeps publication with the creator", () => {
    const prompt = buildRobloxStudioPrompt({
      task: "share",
      workflow: "studio",
      files: [],
      brief: "A two-player checkpoint race.",
      locale: "en",
    });

    expect(prompt).toContain("one playable .rbxl or .rbxlx file");
    expect(prompt).toContain("Server & Clients");
    expect(prompt).toContain("withhold the ready-to-share verdict");
    expect(prompt).toContain("Leave publishing and visibility changes to me");
    expect(prompt).toContain("A two-player checkpoint race.");
  });

  it("provides a native Studio transport only on supported hosts", () => {
    expect(robloxStudioMcpTransport("windows")).toMatchObject({
      type: "stdio",
      command: "cmd.exe",
      args: ["/d", "/v:on", "/c", "!LOCALAPPDATA!\\Roblox\\mcp.bat"],
    });
    expect(robloxStudioMcpTransport("darwin")).toMatchObject({
      type: "stdio",
      command: "/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP",
    });
    expect(robloxStudioMcpTransport("linux")).toBeNull();
    expect(robloxStudioMcpTransport(undefined)).toBeNull();
  });
});
