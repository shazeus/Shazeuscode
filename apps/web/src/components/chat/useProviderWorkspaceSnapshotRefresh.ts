import { useAtomRefresh, useAtomValue } from "@effect/atom-react";
import {
  type EnvironmentId,
  type ProviderDriverKind,
  type ProviderInstanceId,
} from "@t3tools/contracts";
import {
  createProviderWorkspaceSnapshotRefreshAtomFamily,
  isProviderWorkspaceSnapshotScanning,
  type ProviderWorkspaceSnapshotRefreshState,
} from "@t3tools/client-runtime/providerSkills";
import { Atom } from "effect/reactivity";
import { useEffect, useEffectEvent, useRef } from "react";

import { localSkillInstallRevisionsAtom } from "../../state/localSkillInstalls";
import { localEnvironmentIdAtom } from "../../state/primaryEnvironment";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";

const providerWorkspaceSnapshotRefresh = createProviderWorkspaceSnapshotRefreshAtomFamily({
  providers: serverEnvironment.providersValueAtom,
  refreshProviders: serverEnvironment.refreshProviders,
});

const idleRefreshAtom: Atom.Atom<ProviderWorkspaceSnapshotRefreshState | undefined> = Atom.make<
  ProviderWorkspaceSnapshotRefreshState | undefined
>(undefined).pipe(Atom.withLabel("provider-workspace-snapshot-refresh:idle"));

/**
 * Keeps a provider's workspace snapshot fresh for the composer's cwd while
 * mounted. Local skill installs and the first use of the skill menu bypass the cache.
 */
export function useProviderWorkspaceSnapshotRefresh(input: {
  readonly environmentId: EnvironmentId | null;
  readonly gitCwd: string | null;
  readonly instanceId: ProviderInstanceId | undefined;
  readonly driverKind?: ProviderDriverKind;
}): {
  readonly refresh: () => void;
  readonly refreshSkillMenu: () => void;
  readonly scanning: boolean;
} {
  const { environmentId, gitCwd, instanceId, driverKind } = input;
  const atom =
    environmentId && gitCwd && instanceId
      ? providerWorkspaceSnapshotRefresh({ environmentId, instanceId, cwd: gitCwd })
      : idleRefreshAtom;
  const localEnvironmentId = useAtomValue(localEnvironmentIdAtom);
  const installRevisions = useAtomValue(localSkillInstallRevisionsAtom);
  const revision =
    driverKind === "codex"
      ? installRevisions.codex
      : driverKind === "claudeAgent"
        ? installRevisions.claude
        : null;
  const refreshProviders = useAtomCommand(serverEnvironment.refreshProviders, {
    reportFailure: false,
  });
  const requestedRevisions = useRef(new Map<string, number>());

  function refreshSkillMenu() {
    if (
      !environmentId ||
      environmentId !== localEnvironmentId ||
      !instanceId ||
      !gitCwd ||
      revision === null
    )
      return;
    const scope = JSON.stringify([environmentId, instanceId, gitCwd, driverKind]);
    if (requestedRevisions.current.get(scope) === revision) return;
    requestedRevisions.current.set(scope, revision);
    void refreshProviders({ environmentId, input: { instanceId, cwd: gitCwd, fresh: true } }).then(
      (result) => {
        if (result._tag === "Failure" && requestedRevisions.current.get(scope) === revision) {
          requestedRevisions.current.delete(scope);
        }
      },
    );
  }

  const refreshAfterInstall = useEffectEvent(refreshSkillMenu);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- A local installation can make an otherwise current server cache stale.
  useEffect(() => {
    if (revision) refreshAfterInstall();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A different workspace has its own provider cache.
  }, [environmentId, localEnvironmentId, instanceId, gitCwd, driverKind, revision]);

  return {
    refresh: useAtomRefresh(atom),
    refreshSkillMenu,
    scanning: isProviderWorkspaceSnapshotScanning(useAtomValue(atom)),
  };
}
