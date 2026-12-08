import type { DesktopSkillTarget } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";

export const localSkillInstallRevisionsAtom = Atom.make<
  Readonly<Record<DesktopSkillTarget, number>>
>({ codex: 0, claude: 0 }).pipe(Atom.keepAlive, Atom.withLabel("local-skill-install-revisions"));
