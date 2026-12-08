import type { ProviderDriverKind } from "@t3tools/contracts";
import { msg } from "gt-react";

export const NVIDIA_PRESET_ID = "nvidia-nim";
export const NVIDIA_NAME = "NVIDIA NIM";
export const NVIDIA_API_KEY = "NVIDIA_API_KEY";
export const NVIDIA_API_KEY_LABEL = msg`NVIDIA API key`;
export const NVIDIA_API_KEY_DESCRIPTION = msg`NVIDIA NIM uses the local OpenCode runtime. Leave this blank if OpenCode already has an NVIDIA key.`;

export function isNvidiaProviderPreset(
  driver: ProviderDriverKind,
  displayName: string,
  instanceId?: string,
): boolean {
  return (
    driver === "opencode" &&
    (displayName.trim().toLowerCase() === NVIDIA_NAME.toLowerCase() ||
      instanceId === NVIDIA_PRESET_ID ||
      instanceId?.startsWith(`${NVIDIA_PRESET_ID}_`) === true ||
      instanceId?.startsWith(`${NVIDIA_PRESET_ID}-`) === true)
  );
}
