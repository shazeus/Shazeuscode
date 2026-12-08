// @effect-diagnostics-next-line nodeBuiltinImport:off - Local archive commits require exclusive directory and file creation.
import * as NodeFSP from "node:fs/promises";
// @effect-diagnostics-next-line nodeBuiltinImport:off - Use native path semantics for the local install destination.
import * as NodePath from "node:path";

import { Uint8ArrayReader, ZipReader } from "@zip.js/zip.js";
import {
  DesktopSkillMarketEntry,
  type DesktopSkillMarketResult,
  type DesktopSkillTarget,
} from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import skillCategorySnapshot from "./skillCategorySnapshot.json" with { type: "json" };

const site = "https://www.shazeus.com";
const slugPattern = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;
const maxBundleBytes = 20 * 1024 * 1024;
const maxFileBytes = 2 * 1024 * 1024;
const reservedFilename = /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/iu;

function isSkillSlug(value: string): boolean {
  return value.length <= 180 && slugPattern.test(value);
}

async function readBytes(response: Response, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) {
    throw new Error("The Shazeus response could not be read.");
  }
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) throw new Error("The Shazeus response is too large.");
      parts.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  const data = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    data.set(part, offset);
    offset += part.length;
  }
  return data;
}

const decodeCatalog = Schema.decodeUnknownSync(
  Schema.Struct({ items: Schema.Array(DesktopSkillMarketEntry) }),
);

// Snapshot source: shazeus.com/beceriler and /en/skills (2026-12-08).
// To refresh it, group the public market's slug/category pairs by localized label and match them against /api/skills.
const categoryBySlug = new Map(
  skillCategorySnapshot.flatMap(({ slugs, en, tr }) =>
    slugs.map((slug) => [slug, { en, tr }] as const),
  ),
);

function publisherLogo(logo: string | null): string | null {
  if (!logo) return null;
  const url = URL.parse(logo, site);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;
  const localImage =
    url.origin === site && /^\/(?:publishers|brands|api\/media)\//.test(url.pathname);
  const githubAvatar = url.origin === "https://avatars.githubusercontent.com";
  return localImage || githubAvatar ? url.href : null;
}

export async function listSkills(locale: "en" | "tr"): Promise<DesktopSkillMarketEntry[]> {
  // @effect-diagnostics-next-line globalFetch:off - Process a size-limited Web stream shared by the catalog and the ZIP downloader.
  const response = await fetch(`${site}/api/skills?locale=${locale}`, {
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  const { items } = decodeCatalog(
    JSON.parse(new TextDecoder().decode(await readBytes(response, 2 * 1024 * 1024))),
  );
  return items
    .filter(({ slug }) => isSkillSlug(slug))
    .map((item) => ({
      ...item,
      logo: publisherLogo(item.logo),
      category:
        item.category === undefined
          ? (categoryBySlug.get(item.slug)?.[locale] ?? null)
          : item.category?.trim().normalize("NFC") || null,
    }));
}

function isSafeSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    segment.length <= 255 &&
    !/[<>:"/\\|?*\u0000-\u001f\u007f]/u.test(segment) &&
    !/[. ]$/.test(segment) &&
    !reservedFilename.test(segment)
  );
}

async function unpackSkill(bytes: Uint8Array<ArrayBuffer>) {
  const zip = new ZipReader(new Uint8ArrayReader(bytes));
  try {
    const files = [];
    const paths = new Set<string>();
    let folder = "";
    let total = 0;
    let count = 0;
    for await (const entry of zip.getEntriesGenerator()) {
      if (++count > 301) throw new Error("The skill archive contains too many files.");
      if (entry.filename === "sources.json" && !entry.directory) continue;
      const segments = entry.filename.split("/");
      if (
        entry.directory ||
        entry.encrypted ||
        segments.length < 2 ||
        !segments.every(isSafeSegment) ||
        !/^[a-z0-9][a-z0-9_-]*$/i.test(segments[0] ?? "") ||
        entry.uncompressedSize > maxFileBytes
      )
        throw new Error("The skill archive contains an unsupported entry.");

      const [root, ...relative] = segments as [string, ...string[]];
      if (folder && folder !== root) throw new Error("The skill archive contains multiple skills.");
      folder = root;
      const path = relative.join("/").normalize("NFC").toLowerCase();
      if (paths.has(path)) throw new Error("The skill archive contains duplicate paths.");
      paths.add(path);
      total += entry.uncompressedSize;
      if (total > maxBundleBytes) throw new Error("The skill archive is too large.");
      files.push({ entry, relative });
    }
    const manifest = files.find(
      ({ relative }) => relative.length === 1 && relative[0] === "SKILL.md",
    );
    if (!manifest) throw new Error("The skill archive is missing SKILL.md.");
    const unpacked = [];
    for (const { entry, relative } of [...files.filter((file) => file !== manifest), manifest]) {
      const chunks: Uint8Array[] = [];
      let size = 0;
      await entry.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            size += chunk.byteLength;
            if (size > entry.uncompressedSize) throw new Error("The skill file is too large.");
            chunks.push(chunk);
          },
        }),
        { checkSignature: true, useWebWorkers: false },
      );
      if (size !== entry.uncompressedSize) throw new Error("The skill file size is invalid.");
      unpacked.push({ relative, data: Buffer.concat(chunks) });
    }
    return { folder, files: unpacked };
  } finally {
    await zip.close();
  }
}

function skillsDirectory(home: string, target: DesktopSkillTarget): string {
  return NodePath.join(home, target === "codex" ? ".agents" : ".claude", "skills");
}

export async function installSkill(
  home: string,
  slug: string,
  target: DesktopSkillTarget,
): Promise<DesktopSkillMarketResult> {
  if (!isSkillSlug(slug)) return { status: "failed" };
  try {
    // @effect-diagnostics-next-line globalFetch:off - Keep cancellation active until the streamed ZIP is fully read.
    const response = await fetch(`${site}/api/skills/download`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: site },
      body: JSON.stringify({ slugs: [slug] }),
      redirect: "error",
      signal: AbortSignal.timeout(55_000),
    });
    const bundle = await unpackSkill(await readBytes(response, maxBundleBytes + 1024 * 1024));
    const root = skillsDirectory(home, target);
    const destination = NodePath.join(root, bundle.folder);
    await NodeFSP.mkdir(root, { recursive: true });
    try {
      await NodeFSP.mkdir(destination);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EEXIST") {
        return { status: "exists", folder: bundle.folder };
      }
      throw error;
    }
    try {
      for (const { data, relative } of bundle.files) {
        await NodeFSP.mkdir(NodePath.join(destination, ...relative.slice(0, -1)), {
          recursive: true,
        });
        await NodeFSP.writeFile(NodePath.join(destination, ...relative), data, { flag: "wx" });
      }
    } catch (error) {
      await NodeFSP.rm(destination, { recursive: true, force: true });
      throw error;
    }
    return { status: "installed", folder: bundle.folder };
  } catch {
    return { status: "failed" };
  }
}
