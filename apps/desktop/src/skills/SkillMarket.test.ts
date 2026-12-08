// @effect-diagnostics-next-line nodeBuiltinImport:off - Build isolated on-disk skill fixtures.
import * as NodeFSP from "node:fs/promises";
import * as NodeOS from "node:os";
// @effect-diagnostics-next-line nodeBuiltinImport:off - Build native paths inside the fixture.
import * as NodePath from "node:path";
import * as NodePathService from "@effect/platform-node/NodePath";
import { it as effectIt } from "@effect/vitest";
import * as HostProcess from "@t3tools/shared/HostProcess";
import { TextReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import { expect, it, vi } from "vite-plus/test";
import * as DesktopConfig from "../app/DesktopConfig.ts";
import * as DesktopEnvironment from "../app/DesktopEnvironment.ts";
import { listMarketSkills, openMarketSkillFolder } from "../ipc/methods/skillMarket.ts";
import { installSkill, listSkills } from "./SkillMarket.ts";
import { skillMarketMarker } from "./SkillMarketInstallations.ts";

const openPath = vi.hoisted(() => vi.fn<(path: string) => Promise<string>>());
vi.mock("electron", () => ({ shell: { openPath } }));

const liveCatalogSkill = {
  slug: "anthropics--academy-guide-cc621",
  title: "Academy Guide",
  name: "academy-guide",
  publisher: "Anthropic",
  logo: null,
};

it.each([
  ["en", "Development"],
  ["tr", "Geliştirme"],
] as const)("backfills production catalog categories in %s", async (locale, category) => {
  using _fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      items: [liveCatalogSkill, { ...liveCatalogSkill, slug: "new-uncategorized-skill" }],
    }),
  );

  const matched = await listSkills(locale);
  expect(matched.map((skill) => skill.category)).toEqual([category, null]);
});

it("prefers a category supplied by the catalog, including an explicit null", async () => {
  using _fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      items: [
        { ...liveCatalogSkill, category: " Agent learning " },
        { ...liveCatalogSkill, slug: "anthropics--frontend-design-e7890", category: null },
      ],
    }),
  );

  const matched = await listSkills("en");
  expect(matched.map((skill) => skill.category)).toEqual(["Agent learning", null]);
});

const reviewSkill = { ...liveCatalogSkill, name: "review", slug: "publisher-one--review" };
const matchingPublisher = { ...reviewSkill, publisher: "Other", slug: "publisher-two--review" };

const manifest = (name: string) =>
  `---\nname: ${name}\ndescription: Example skill\n---\nUse this skill.\n`;

async function createFile(root: string, name: string, text: string) {
  const path = NodePath.join(root, name);
  await NodeFSP.mkdir(NodePath.dirname(path), { recursive: true });
  await NodeFSP.writeFile(path, text, "utf8");
}

async function archive(folder: string, extraPath?: string): Promise<Response> {
  const zip = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  await zip.add(`${folder}/SKILL.md`, new TextReader(manifest(folder)));
  if (extraPath) await zip.add(`${folder}/${extraPath}`, new TextReader("reserved"));
  return new Response(new Uint8Array(await zip.close()).buffer);
}

it("verifies only matching legacy skill manifests in the selected provider roots", async () => {
  await using home = await NodeFSP.mkdtempDisposable(
    NodePath.join(NodeOS.tmpdir(), "shazeus-market-"),
  );
  using _fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      items: [
        { ...liveCatalogSkill, localInstalls: { claude: "untrusted" } },
        reviewSkill,
        matchingPublisher,
        { ...liveCatalogSkill, name: "linked", slug: "publisher-one--linked" },
        { ...liveCatalogSkill, name: "linked-manifest", slug: "publisher-one--linked-manifest" },
      ],
    }),
  );
  await createFile(home.path, ".agents/skills/academy-guide/SKILL.md", manifest("academy-guide"));
  await createFile(home.path, ".claude/skills/academy-guide/SKILL.md", manifest("another-skill"));
  await createFile(home.path, ".agents/skills/review/SKILL.md", manifest("review"));
  await createFile(home.path, "separate/linked/SKILL.md", manifest("linked"));
  await NodeFSP.symlink(
    NodePath.join(home.path, "separate/linked"),
    NodePath.join(home.path, ".agents/skills/linked"),
    "junction",
  );
  if (HostProcess.Platform.defaultValue() !== "win32") {
    await createFile(home.path, "separate/linked-manifest/SKILL.md", manifest("linked-manifest"));
    await NodeFSP.mkdir(NodePath.join(home.path, ".agents/skills/linked-manifest"));
    await NodeFSP.symlink(
      NodePath.join(home.path, "separate/linked-manifest/SKILL.md"),
      NodePath.join(home.path, ".agents/skills/linked-manifest/SKILL.md"),
    );
  }

  expect((await listSkills("en", home.path)).map((entry) => entry.localInstalls)).toEqual([
    { codex: "academy-guide", claude: null },
    { codex: null, claude: null },
    { codex: null, claude: null },
    { codex: null, claude: null },
    { codex: null, claude: null },
  ]);
});

it("recognizes an exact installed slug across fresh reads without overwriting an existing folder", async () => {
  await using home = await NodeFSP.mkdtempDisposable(
    NodePath.join(NodeOS.tmpdir(), "shazeus-market-"),
  );
  using _fetch = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (_url, init) =>
      init?.method === "POST"
        ? archive("review")
        : Response.json({ items: [reviewSkill, matchingPublisher] }),
    );

  expect(await installSkill(home.path, reviewSkill.slug, "claude")).toEqual({
    status: "installed",
    folder: "review",
  });
  expect(await installSkill(home.path, matchingPublisher.slug, "claude")).toEqual({
    status: "exists",
    folder: "review",
  });
  expect((await listSkills("tr", home.path)).map((entry) => entry.localInstalls)).toEqual([
    { codex: null, claude: "review" },
    { codex: null, claude: null },
  ]);

  await NodeFSP.rm(NodePath.join(home.path, ".claude/skills/review/SKILL.md"));
  expect((await listSkills("en", home.path))[0]?.localInstalls).toEqual({
    codex: null,
    claude: null,
  });
});

it("uses a user-linked provider directory and rejects local markers from archives", async () => {
  await using home = await NodeFSP.mkdtempDisposable(
    NodePath.join(NodeOS.tmpdir(), "shazeus-market-"),
  );
  using _fetch = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (_url, init) =>
      init?.method === "POST"
        ? typeof init.body === "string" && init.body.includes(liveCatalogSkill.slug)
          ? archive("academy-guide")
          : archive("review", skillMarketMarker)
        : Response.json({ items: [reviewSkill, liveCatalogSkill] }),
    );
  await createFile(home.path, "separate/skills/review/SKILL.md", manifest("review"));
  await NodeFSP.symlink(
    NodePath.join(home.path, "separate"),
    NodePath.join(home.path, ".agents"),
    "junction",
  );

  expect((await listSkills("en", home.path))[0]?.localInstalls).toEqual({
    codex: "review",
    claude: null,
  });
  expect(await installSkill(home.path, liveCatalogSkill.slug, "codex")).toEqual({
    status: "installed",
    folder: "academy-guide",
  });
  expect(
    await NodeFSP.readFile(
      NodePath.join(home.path, "separate/skills/academy-guide/SKILL.md"),
      "utf8",
    ),
  ).toBe(manifest("academy-guide"));
  expect(await installSkill(home.path, reviewSkill.slug, "claude")).toEqual({ status: "failed" });
  await expect(NodeFSP.lstat(NodePath.join(home.path, ".claude"))).rejects.toMatchObject({
    code: "ENOENT",
  });
});

function marketIpcProvider(homeDirectory: string) {
  const desktop = DesktopEnvironment.layer({
    dirname: homeDirectory,
    homeDirectory,
    platform: HostProcess.Platform.defaultValue(),
    processArch: "arm64",
    appVersion: "0.0.0",
    appPath: homeDirectory,
    isPackaged: false,
    resourcesPath: homeDirectory,
    runningUnderArm64Translation: false,
  }).pipe(Layer.provide(Layer.mergeAll(NodePathService.layer, DesktopConfig.layerTest({}))));
  return Effect.provide(desktop);
}

const openFolderFixtureHome = () =>
  Effect.acquireRelease(
    Effect.promise(() =>
      NodeFSP.mkdtempDisposable(NodePath.join(NodeOS.tmpdir(), "shazeus-market-")),
    ),
    (home) => Effect.promise(() => home.remove()),
  );

effectIt.effect(
  "keeps folder opening on the newer catalog when an earlier read finishes late",
  () =>
    Effect.gen(function* () {
      const home = yield* openFolderFixtureHome();
      const provideDesktop = marketIpcProvider(home.path);
      const started = Promise.withResolvers<void>();
      const slowResponse = Promise.withResolvers<Response>();
      using _fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (request) => {
        if (String(request).endsWith("locale=en")) {
          started.resolve();
          return slowResponse.promise;
        }
        return Response.json({ items: [liveCatalogSkill] });
      });
      openPath.mockReset();
      openPath.mockResolvedValue("");
      yield* Effect.promise(() =>
        createFile(home.path, ".agents/skills/academy-guide/SKILL.md", manifest("academy-guide")),
      );

      const first = yield* listMarketSkills.handler("en").pipe(provideDesktop, Effect.forkChild);
      yield* Effect.promise(() => started.promise);
      yield* listMarketSkills.handler("tr").pipe(provideDesktop);
      slowResponse.resolve(Response.json({ items: [] }));
      expect(yield* Fiber.join(first)).toEqual([]);
      expect(
        yield* openMarketSkillFolder
          .handler({ slug: liveCatalogSkill.slug, target: "codex" })
          .pipe(provideDesktop),
      ).toBe("opened");
      expect(openPath).toHaveBeenCalledTimes(1);
    }),
);

effectIt.effect(
  "opens only a uniquely verified folder from the latest catalog under its selected provider",
  () =>
    Effect.gen(function* () {
      const home = yield* openFolderFixtureHome();
      const provideDesktop = marketIpcProvider(home.path);
      using _fetch = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(Response.json({ items: [liveCatalogSkill] }));
      openPath.mockReset();
      openPath.mockResolvedValue("");

      const slug = liveCatalogSkill.slug;
      const claudeFolder = ".claude/skills/academy-guide";
      const codexFolder = `.agents/skills/${slug}`;
      yield* Effect.promise(async () => {
        await createFile(home.path, `${claudeFolder}/SKILL.md`, manifest("academy-guide"));
        await createFile(home.path, `${codexFolder}/SKILL.md`, manifest("academy-guide"));
      });
      yield* listMarketSkills.handler("en").pipe(provideDesktop);

      const payload = { slug, target: "claude", path: home.path };
      expect(yield* openMarketSkillFolder.handler(payload).pipe(provideDesktop)).toBe("opened");
      expect(
        yield* openMarketSkillFolder.handler({ ...payload, target: "codex" }).pipe(provideDesktop),
      ).toBe("opened");
      const expectedPaths = yield* Effect.promise(() =>
        Promise.all(
          [claudeFolder, codexFolder].map((folder) =>
            NodeFSP.realpath(NodePath.join(home.path, folder)),
          ),
        ),
      );
      expect(openPath.mock.calls).toEqual(expectedPaths.map((path) => [path]));

      yield* Effect.promise(() =>
        createFile(home.path, `.claude/skills/${slug}/SKILL.md`, manifest("academy-guide")),
      );
      expect(yield* openMarketSkillFolder.handler(payload).pipe(provideDesktop)).toBe("ambiguous");
      yield* Effect.promise(async () => {
        await NodeFSP.rm(NodePath.join(home.path, `${claudeFolder}/SKILL.md`));
        await NodeFSP.rm(NodePath.join(home.path, `.claude/skills/${slug}/SKILL.md`));
        await createFile(home.path, ".claude/skills/uncataloged/SKILL.md", manifest("uncataloged"));
      });
      expect(yield* openMarketSkillFolder.handler(payload).pipe(provideDesktop)).toBe("notFound");
      expect(
        yield* openMarketSkillFolder
          .handler({ ...payload, slug: "uncataloged" })
          .pipe(provideDesktop),
      ).toBe("notFound");
      expect(
        yield* openMarketSkillFolder
          .handler({ ...payload, slug: "../academy-guide" })
          .pipe(provideDesktop),
      ).toBe("notFound");
      expect(openPath).toHaveBeenCalledTimes(2);
    }),
);

effectIt.effect("does not open linked installations and surfaces folder-manager failures", () =>
  Effect.gen(function* () {
    const home = yield* openFolderFixtureHome();
    const provideDesktop = marketIpcProvider(home.path);
    using _fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ items: [liveCatalogSkill] }));
    openPath.mockReset();

    const payload = { slug: liveCatalogSkill.slug, target: "codex" };
    yield* Effect.promise(async () => {
      await createFile(home.path, "elsewhere/academy-guide/SKILL.md", manifest("academy-guide"));
      await NodeFSP.mkdir(NodePath.join(home.path, ".agents/skills"), { recursive: true });
      await NodeFSP.symlink(
        NodePath.join(home.path, "elsewhere/academy-guide"),
        NodePath.join(home.path, ".agents/skills/academy-guide"),
        "junction",
      );
    });

    yield* listMarketSkills.handler("en").pipe(provideDesktop);
    expect(yield* openMarketSkillFolder.handler(payload).pipe(provideDesktop)).toBe("notFound");
    expect(openPath).not.toHaveBeenCalled();

    yield* Effect.promise(async () => {
      await NodeFSP.rm(NodePath.join(home.path, ".agents/skills/academy-guide"), {
        recursive: true,
      });
      await createFile(
        home.path,
        ".agents/skills/academy-guide/SKILL.md",
        manifest("academy-guide"),
      );
      await createFile(home.path, ".claude/skills", "not a directory");
    });
    openPath.mockResolvedValueOnce("Permission denied");
    expect(yield* openMarketSkillFolder.handler(payload).pipe(provideDesktop)).toBe("failed");
    expect(
      yield* openMarketSkillFolder.handler({ ...payload, target: "claude" }).pipe(provideDesktop),
    ).toBe("unavailable");
    expect(openPath).toHaveBeenCalledTimes(1);
  }),
);
