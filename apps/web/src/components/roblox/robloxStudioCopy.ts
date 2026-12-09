import { msg } from "gt-react";
import type { MessageResolver } from "../../i18n/messages";

export function robloxStudioCopy(resolve: MessageResolver) {
  return {
    title: resolve(msg("Roblox Studio workflow")),
    description: resolve(msg("Build, test, and prepare a Roblox experience for sharing.")),
    starter: "Crystal Circuit",
    starterInfo: resolve(
      msg("A playable checkpoint race with its map, scripts, and UI in one Studio place."),
    ),
    starterAction: resolve(msg("Save playable place")),
    project: resolve(msg("Project")),
    chooseProject: resolve(msg("Choose a project")),
    noProjects: resolve(msg("Add the folder where you want to work on your Roblox experience.")),
    addProject: resolve(msg("Add project")),
    task: resolve(msg("What are you working on?")),
    tasks: {
      build: resolve(msg("Build an experience")),
      polish: resolve(msg("Polish an experience")),
      playtest: resolve(msg("Playtest and report")),
      share: resolve(msg("Prepare for sharing")),
    },
    workflow: resolve(msg("Source of truth")),
    workflows: {
      auto: resolve(msg("Detect from project")),
      studio: resolve(msg("Studio place")),
      rojo: resolve(msg("Rojo project files")),
    },
    brief: resolve(msg("Brief")),
    briefs: {
      build: resolve(msg("Describe the game, the player goal, or the feature you want to build.")),
      polish: resolve(
        msg("Describe what you want to improve, such as onboarding, UI, or performance."),
      ),
      playtest: resolve(
        msg("Describe a mechanic or player journey to check, or leave this blank."),
      ),
      share: resolve(
        msg("Describe the intended players, devices, or anything to check before sharing."),
      ),
    },
    scanning: resolve(msg("Checking project files…")),
    detected: resolve(msg("Detected project files")),
    inspect: resolve(msg("The agent will check the project’s tools before it starts.")),
    studioSetup: resolve(msg("Connect Studio on the machine running this project.")),
    studioSettings: resolve(msg("Studio connection settings")),
    docs: resolve(msg("Studio setup guide")),
    cancel: resolve(msg("Cancel")),
    create: resolve(msg("Open draft")),
    failed: resolve(msg("Couldn’t open the Roblox draft. Try again.")),
  };
}
