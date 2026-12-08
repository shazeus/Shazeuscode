// @effect-diagnostics-next-line nodeBuiltinImport:off - Open local skill manifests without following links.
import * as NodeFS from "node:fs";
// @effect-diagnostics-next-line nodeBuiltinImport:off - Check directory entries and file handles independently.
import * as NodeFSP from "node:fs/promises";
// @effect-diagnostics-next-line nodeBuiltinImport:off - Resolve the actual native provider directories.
import * as NodePath from "node:path";
import type { DesktopSkillMarketEntry, DesktopSkillTarget } from "@t3tools/contracts";
import { fromYaml } from "@t3tools/shared/schemaYaml";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const slugPattern = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;
const folderPattern = /^[a-z0-9][a-z0-9_-]*$/i;
const reservedFilename = /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/iu;
const frontmatter = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u;
const readSkillName = Schema.decodeUnknownOption(fromYaml(Schema.Struct({ name: Schema.String })));
const readMarketMarker = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Struct({ slug: Schema.String })),
);
const batchSize = 24;

export const skillManifestFile = "SKILL.md";
export const skillMarketMarker = ".shazeuscode-skill.json";
export const maxSkillFileBytes = 2 * 1024 * 1024;

export function isSkillSlug(value: string): boolean {
  return value.length <= 180 && slugPattern.test(value);
}

export function isSafeSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    segment.length <= 255 &&
    !/[<>:"/\\|?*\u0000-\u001f\u007f]/u.test(segment) &&
    !/[. ]$/.test(segment) &&
    !reservedFilename.test(segment)
  );
}

export function isSkillFolder(name: string): boolean {
  return isSafeSegment(name) && folderPattern.test(name);
}

export function fileErrorCode(error: unknown) {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

function skillsDirectory(home: string, target: DesktopSkillTarget): string {
  return NodePath.join(home, target === "codex" ? ".agents" : ".claude", "skills");
}

export async function prepareSkillsDirectory(home: string, target: DesktopSkillTarget) {
  const directory = skillsDirectory(home, target);
  await NodeFSP.mkdir(directory, { recursive: true });
  const root = await NodeFSP.realpath(directory);
  if (!(await NodeFSP.lstat(root)).isDirectory()) {
    throw new Error("The skill installation path is not a directory.");
  }
  return root;
}

function isMissing(error: unknown): boolean {
  return fileErrorCode(error) === "ENOENT";
}

async function readRegularFilePrefix(path: string, sizeLimit: number, readLimit = sizeLimit) {
  try {
    const entry = await NodeFSP.lstat(path);
    if (!entry.isFile() || entry.size === 0 || entry.size > sizeLimit) return "invalid" as const;

    await using file = await NodeFSP.open(
      path,
      NodeFS.constants.O_RDONLY |
        (NodeFS.constants.O_NOFOLLOW ?? 0) |
        (NodeFS.constants.O_NONBLOCK ?? 0),
    );
    const opened = await file.stat();
    if (!opened.isFile() || opened.dev !== entry.dev || opened.ino !== entry.ino) {
      return "unavailable" as const;
    }
    const { buffer, bytesRead } = await file.read({
      buffer: Buffer.alloc(Math.min(entry.size, readLimit)),
      position: 0,
    });
    return bytesRead > 0 ? { text: buffer.toString("utf8", 0, bytesRead) } : ("invalid" as const);
  } catch (error) {
    return isMissing(error) ? ("missing" as const) : ("unavailable" as const);
  }
}

interface CatalogFolder {
  readonly name: string;
  readonly skills: Map<string, string>;
}

function candidateFolders(entries: readonly Pick<DesktopSkillMarketEntry, "slug" | "name">[]) {
  const candidates = new Map<string, CatalogFolder>();
  for (const { name, slug } of entries) {
    if (!isSkillSlug(slug)) continue;
    const preferred = isSkillFolder(name) ? name : slug;
    // A ZIP downloaded with several same-named skills uses their slugs for duplicates.
    for (const folder of new Set([preferred, slug])) {
      const key = folder.toLowerCase();
      const candidate = candidates.get(key) ?? { name: folder, skills: new Map() };
      candidate.skills.set(slug, name);
      candidates.set(key, candidate);
    }
  }
  return Array.from(candidates.values());
}

async function matchingSkill(
  root: string,
  candidate: CatalogFolder,
): Promise<string | null | undefined> {
  const directory = NodePath.join(root, candidate.name);
  try {
    const initial = await NodeFSP.lstat(directory);
    if (!initial.isDirectory()) return null;
    const manifest = await readRegularFilePrefix(
      NodePath.join(directory, skillManifestFile),
      maxSkillFileBytes,
      16 * 1024,
    );
    if (typeof manifest === "string") return manifest === "unavailable" ? undefined : null;
    if (manifest.text.trim().length === 0) return null;
    const marker = await readRegularFilePrefix(NodePath.join(directory, skillMarketMarker), 1024);
    const final = await NodeFSP.lstat(directory);
    if (!final.isDirectory() || initial.dev !== final.dev || initial.ino !== final.ino)
      return undefined;

    if (marker === "unavailable") return undefined;
    if (typeof marker !== "string") {
      const slug = Option.getOrUndefined(readMarketMarker(marker.text))?.slug;
      return slug && candidate.skills.has(slug) ? slug : null;
    }
    if (marker !== "missing" || candidate.skills.size !== 1) return null;

    const header = frontmatter.exec(manifest.text)?.[1];
    const declared = header ? Option.getOrUndefined(readSkillName(header))?.name.trim() : undefined;
    const only = candidate.skills.entries().next().value;
    return only && declared?.toLowerCase() === only[1].trim().toLowerCase() ? only[0] : null;
  } catch (error) {
    return isMissing(error) ? null : undefined;
  }
}

async function installedForProvider(
  home: string,
  target: DesktopSkillTarget,
  candidates: readonly CatalogFolder[],
) {
  const directory = await resolveSkillsDirectory(home, target);
  if (directory == null) return () => directory;

  const installed = new Map<string, string>();
  const unreadable = new Set<string>();
  for (let offset = 0; offset < candidates.length; offset += batchSize) {
    const batch = candidates.slice(offset, offset + batchSize);
    const results = await Promise.all(
      batch.map(
        async (candidate) => [candidate, await matchingSkill(directory, candidate)] as const,
      ),
    );
    for (const [candidate, slug] of results) {
      if (slug) {
        if (!installed.has(slug)) installed.set(slug, candidate.name);
      } else if (slug === undefined) {
        for (const candidateSlug of candidate.skills.keys()) unreadable.add(candidateSlug);
      }
    }
  }
  return (slug: string) => installed.get(slug) ?? (unreadable.has(slug) ? undefined : null);
}

async function resolveSkillsDirectory(home: string, target: DesktopSkillTarget) {
  try {
    // The provider's fixed path may itself be a user-managed dotfiles link.
    const directory = await NodeFSP.realpath(skillsDirectory(home, target));
    return (await NodeFSP.lstat(directory)).isDirectory() ? directory : undefined;
  } catch (error) {
    return isMissing(error) ? null : undefined;
  }
}

export async function resolveInstalledSkillFolder(
  home: string,
  target: DesktopSkillTarget,
  catalog: readonly Pick<DesktopSkillMarketEntry, "slug" | "name">[],
  slug: string,
) {
  if (!isSkillSlug(slug)) return { status: "notFound" } as const;
  const candidates = candidateFolders(catalog).filter((candidate) => candidate.skills.has(slug));
  if (candidates.length === 0) return { status: "notFound" } as const;

  const directory = await resolveSkillsDirectory(home, target);
  if (directory === undefined) return { status: "unavailable" } as const;
  if (directory === null) return { status: "notFound" } as const;

  const matches = await Promise.all(
    candidates.map(async (candidate) => ({
      name: candidate.name,
      owner: await matchingSkill(directory, candidate),
    })),
  );
  if (matches.some(({ owner }) => owner === undefined)) return { status: "unavailable" } as const;

  const exactMatches = matches.filter(({ owner }) => owner === slug);
  if (exactMatches.length > 1) return { status: "ambiguous" } as const;
  const exact = exactMatches[0];
  return exact
    ? ({ status: "verified", path: NodePath.join(directory, exact.name) } as const)
    : ({ status: "notFound" } as const);
}

export async function withLocalSkillInstalls(
  home: string,
  entries: readonly DesktopSkillMarketEntry[],
): Promise<DesktopSkillMarketEntry[]> {
  const candidates = candidateFolders(entries);
  const [codex, claude] = await Promise.all([
    installedForProvider(home, "codex", candidates),
    installedForProvider(home, "claude", candidates),
  ]);
  return entries.map((entry) => {
    const codexFolder = codex(entry.slug);
    const claudeFolder = claude(entry.slug);
    return {
      ...entry,
      localInstalls: {
        ...(codexFolder === undefined ? {} : { codex: codexFolder }),
        ...(claudeFolder === undefined ? {} : { claude: claudeFolder }),
      },
    };
  });
}
