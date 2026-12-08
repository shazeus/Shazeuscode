import { T, useGT, useLocale } from "gt-react";
import { ArrowUpRightIcon, DownloadIcon, Layers3Icon, SearchIcon } from "lucide-react";
import { useState } from "react";
import type {
  DesktopSkillMarket,
  DesktopSkillMarketEntry,
  DesktopSkillMarketResult,
  DesktopSkillTarget,
} from "@t3tools/contracts";
import { Button } from "../ui/button";
import { Dialog, DialogDescription, DialogPopup, DialogTitle, DialogTrigger } from "../ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";

const pageSize = 30;
const emptyCatalog: readonly DesktopSkillMarketEntry[] = [];
const targets = ["codex", "claude"] as const satisfies readonly DesktopSkillTarget[];

export function SkillMarket() {
  const market = window.desktopBridge?.skillMarket;
  return market ? <SkillMarketDialog market={market} /> : null;
}

function SkillMarketDialog({ market }: { market: DesktopSkillMarket }) {
  const gt = useGT();
  const locale = useLocale().startsWith("tr") ? "tr" : "en";
  const [catalog, setCatalog] = useState<readonly DesktopSkillMarketEntry[] | "loading" | "failed">(
    emptyCatalog,
  );
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<DesktopSkillTarget>("codex");
  const [visible, setVisible] = useState(pageSize);
  const [pending, setPending] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, DesktopSkillMarketResult>>({});
  const terms = query.toLocaleLowerCase(locale).trim().split(/\s+/);
  const entries = typeof catalog === "string" ? emptyCatalog : catalog;
  const filtered = entries.filter((item) => {
    const searchable = `${item.name} ${item.title} ${item.publisher}`.toLocaleLowerCase(locale);
    return terms.every((term) => searchable.includes(term));
  });
  const base =
    locale === "tr" ? "https://www.shazeus.com/beceriler" : "https://www.shazeus.com/en/skills";

  function refresh() {
    setCatalog("loading");
    void market.list(locale).then(
      (items) =>
        setCatalog(
          items.every((item) => typeof item.name === "string" && typeof item.publisher === "string")
            ? items
            : "failed",
        ),
      () => setCatalog("failed"),
    );
  }

  async function install(slug: string) {
    const key = `${target}:${slug}`;
    setPending(key);
    const result = await market.install(slug, target).catch(() => ({ status: "failed" }) as const);
    setResults((current) => ({ ...current, [key]: result }));
    setPending(null);
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) refresh();
      }}
    >
      <SidebarMenu>
        <SidebarMenuItem>
          <DialogTrigger render={<SidebarMenuButton aria-label={gt`Open Skill Market`} />}>
            <Layers3Icon />
            <span>
              <T>Skill Market</T>
            </span>
          </DialogTrigger>
        </SidebarMenuItem>
      </SidebarMenu>
      <DialogPopup className="flex h-[min(44rem,85dvh)] w-full max-w-4xl flex-col overflow-hidden">
        <div className="border-b border-border bg-linear-to-br from-primary/12 to-transparent px-5 pt-5 pb-4 sm:px-7 sm:pt-7">
          <div className="flex items-center gap-3 pr-8">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary">
              <img src="/shazeus-mark.svg" className="size-8" alt="" />
            </div>
            <div className="min-w-0">
              <DialogTitle>
                <T>Skill Market</T>
              </DialogTitle>
              <DialogDescription>
                <T>Browse Shazeus skills and install them for your local coding agent.</T>
              </DialogDescription>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="relative min-w-44 grow">
              <InputGroup>
                <InputGroupAddon>
                  <SearchIcon aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  aria-label={gt`Search skills`}
                  placeholder={gt`Search skills`}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setVisible(pageSize);
                  }}
                />
              </InputGroup>
            </div>
            <div
              role="group"
              aria-label={gt`Install for`}
              className="flex gap-1 rounded-lg border border-border p-0.5"
            >
              {targets.map((item) => (
                <Button
                  key={item}
                  size="sm"
                  variant={item === target ? "secondary" : "ghost"}
                  aria-pressed={item === target}
                  onClick={() => setTarget(item)}
                >
                  {item === "codex" ? "Codex" : "Claude Code"}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-7"
          aria-busy={catalog === "loading"}
        >
          {catalog === "loading" ? (
            <p role="status" className="py-8 text-sm text-muted-foreground">
              <T>Loading skills…</T>
            </p>
          ) : catalog === "failed" ? (
            <div className="flex items-center justify-between gap-4 py-8">
              <p role="alert" className="text-sm">
                <T>Could not load the Shazeus catalog.</T>
              </p>
              <Button variant="outline" size="sm" onClick={refresh}>
                <T>Try again</T>
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <p role="status" className="py-8 text-sm text-muted-foreground">
              <T>No matching skills.</T>
            </p>
          ) : (
            <ul className="grid grid-flow-dense grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-3 py-4">
              {filtered.slice(0, visible).map((item) => {
                const key = `${target}:${item.slug}`;
                const result = results[key];
                return (
                  <li
                    key={item.slug}
                    className="group flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="min-w-0 space-y-2">
                      <a
                        href={`${base}/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex max-w-full items-start gap-1.5 font-medium hover:underline"
                      >
                        <span className="wrap-anywhere">{item.name}</span>
                        <ArrowUpRightIcon className="size-3 shrink-0 text-muted-foreground" />
                      </a>
                      <SkillPublisher key={item.logo ?? item.publisher} item={item} />
                    </div>
                    <div className="flex min-h-7 flex-wrap items-center gap-2">
                      {result?.status === "installed" ? (
                        <p role="status" className="text-xs font-medium text-success-foreground">
                          <T>Installed</T>
                        </p>
                      ) : result?.status === "exists" ? (
                        <p role="status" className="text-xs text-muted-foreground">
                          <T>Already exists</T>
                        </p>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending !== null}
                          onClick={() => void install(item.slug)}
                        >
                          <DownloadIcon />
                          {pending === key ? <T>Installing…</T> : <T>Install</T>}
                        </Button>
                      )}
                      {result?.status === "failed" ? (
                        <p role="alert" className="text-xs text-destructive">
                          <T>Installation failed</T>
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {filtered.length > visible ? (
            <div className="flex justify-center py-4">
              <Button variant="outline" onClick={() => setVisible((count) => count + pageSize)}>
                <T>Show more skills</T>
              </Button>
            </div>
          ) : null}
        </div>
        <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-7">
          <T>Open a skill’s source to review its files before installing.</T>
        </div>
      </DialogPopup>
    </Dialog>
  );
}

function SkillPublisher({ item }: { readonly item: DesktopSkillMarketEntry }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = item.publisher
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      {item.logo && !imageFailed ? (
        <img
          src={item.logo}
          alt=""
          width={20}
          height={20}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="size-5 shrink-0 rounded-md bg-muted object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
        />
      ) : (
        <span
          className="grid size-5 shrink-0 place-items-center rounded-md bg-muted text-2xs"
          aria-hidden="true"
        >
          {initials}
        </span>
      )}
      <span className="truncate">{item.publisher}</span>
    </div>
  );
}
