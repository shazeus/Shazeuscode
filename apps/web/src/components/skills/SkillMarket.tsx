import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useAtomSet } from "@effect/atom-react";
import * as Schema from "effect/Schema";
import { useLocale } from "gt-react";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  DownloadIcon,
  FolderIcon,
  FolderOpenIcon,
  FoldersIcon,
  Layers3Icon,
  RefreshCwIcon,
  SearchIcon,
  StarIcon,
  UsersRoundIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type Ref } from "react";
import {
  type DesktopSkillMarket,
  type DesktopSkillMarketEntry,
  type DesktopSkillMarketOpenFolderResult,
  type DesktopSkillMarketResult,
  DesktopSkillTarget,
} from "@t3tools/contracts";
import {
  readLocalStorageValue,
  useLocalStorage,
  writeLocalStorageValue,
} from "../../hooks/useLocalStorage";
import { localSkillInstallRevisionsAtom } from "../../state/localSkillInstalls";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";
import { Spinner } from "../ui/spinner";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import { skillMarketCopy, type SkillMarketCopy, type SkillMarketLocale } from "./skillMarketCopy";
import {
  retainSkillInstallResults,
  skillInstallResult,
  type SkillInstallResults,
} from "./skillMarketInventory";
import {
  allSkills,
  retainSkillCategory,
  searchSkills,
  skillCategoryKey,
  skillCategorySearchAliases,
  skillPublisherKey,
  uncategorizedSkill,
} from "./skillMarketSearch";

const pageSize = 24;
const emptyCatalog: readonly DesktopSkillMarketEntry[] = [];
const favoriteSkillsKey = "shazeuscode.skillMarket.favorites";
const skillTargetKey = "shazeuscode.skillMarket.target";
const defaultSkillTarget: DesktopSkillTarget = "codex";
const FavoriteSkillSlugs = Schema.Array(Schema.String);
const emptyFavoriteSkillSlugs: typeof FavoriteSkillSlugs.Type = [];
const skillMarketTriggerId = "shazeuscode-skill-market-trigger";
const skillMarketDialog = DialogPrimitive.createHandle();
const providers = {
  codex: { name: "Codex", directory: "~/.agents/skills" },
  claude: { name: "Claude Code", directory: "~/.claude/skills" },
} satisfies Record<DesktopSkillTarget, { name: string; directory: string }>;

export function openSkillMarket() {
  if (
    typeof window === "undefined" ||
    !window.desktopBridge?.skillMarket ||
    skillMarketDialog.isOpen
  )
    return;
  const trigger = document.getElementById(skillMarketTriggerId);
  if (trigger) {
    skillMarketDialog.open(trigger.closest("[inert],[hidden]") ? null : skillMarketTriggerId);
  }
}

export function SkillMarket() {
  const locale = useLocale().startsWith("tr") ? "tr" : "en";
  const copy = skillMarketCopy[locale];
  const base =
    locale === "tr" ? "https://www.shazeus.com/beceriler" : "https://www.shazeus.com/en/skills";
  const market = window.desktopBridge?.skillMarket;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {market ? (
          <SkillMarketDialog market={market} locale={locale} base={base} copy={copy} />
        ) : (
          <SidebarMenuButton
            render={<a href={base} target="_blank" rel="noreferrer" />}
            aria-label={copy.browseOnShazeus}
            tooltip={copy.browseOnShazeus}
          >
            <Layers3Icon aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{copy.title}</span>
            <ArrowUpRightIcon
              aria-hidden="true"
              className="size-3 group-data-[collapsible=icon]:hidden"
            />
          </SidebarMenuButton>
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function SkillMarketDialog({
  market,
  locale,
  base,
  copy,
}: {
  market: DesktopSkillMarket;
  locale: SkillMarketLocale;
  base: string;
  copy: SkillMarketCopy;
}) {
  const [catalog, setCatalog] = useState<{
    entries: readonly DesktopSkillMarketEntry[];
    locale: SkillMarketLocale;
    otherLocaleCategoryLabels: ReadonlyMap<string, string | null> | undefined;
  } | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [marketOpen, setMarketOpen] = useState(false);
  const [refreshRevision, setRefreshRevision] = useState(0);
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(() =>
    readLocalStorageValue(skillTargetKey, defaultSkillTarget, DesktopSkillTarget),
  );
  const recordLocalInstall = useAtomSet(localSkillInstallRevisionsAtom);
  const [filter, setFilter] = useState<"all" | "favorites" | "installed">("all");
  const [favoriteSlugs, setFavoriteSlugs] = useLocalStorage(
    favoriteSkillsKey,
    emptyFavoriteSkillSlugs,
    FavoriteSkillSlugs,
  );
  const [categoryFilter, setCategoryFilter] = useState(allSkills);
  const [publisherFilter, setPublisherFilter] = useState(allSkills);
  const [visible, setVisible] = useState(pageSize);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [results, setResults] = useState<SkillInstallResults>({});
  const searchInput = useRef<HTMLInputElement>(null);
  const categoryTrigger = useRef<HTMLButtonElement>(null);
  const restoreCategoryFocus = useRef(false);
  const favoritesFilter = useRef<HTMLButtonElement>(null);
  const listScroll = useRef<HTMLDivElement>(null);
  const revealFocusSlug = useRef<string | null>(null);
  const selectedTrigger = useRef<HTMLButtonElement | null>(null);
  const installInFlight = useRef(false);
  const refreshAfterInstall = useRef(false);

  const entries = catalog?.entries ?? emptyCatalog;
  const loading = catalogStatus === "loading";
  const favoriteIds = new Set(favoriteSlugs);
  const favorites = entries.filter((item) => favoriteIds.has(item.slug));
  const hasLocalInventory = entries.some((item) => item.localInstalls !== undefined);
  const inventoryIncomplete = entries.some(
    (item) => item.localInstalls !== undefined && item.localInstalls[target] === undefined,
  );
  const installedFor = (provider: DesktopSkillTarget) =>
    entries.filter(
      (item) =>
        skillInstallResult(item, provider, results[`${provider}:${item.slug}`])?.status ===
        "installed",
    );
  const installedByTarget = { codex: installedFor("codex"), claude: installedFor("claude") };
  const installed = installedByTarget[target];
  const source = { all: entries, favorites, installed }[filter];
  const emptySourceTitle = {
    all: copy.noCatalog,
    favorites: favoriteIds.size === 0 ? copy.noFavorites : copy.favoritesUnavailable,
    installed: inventoryIncomplete ? copy.installCheckUnavailable : copy.noInstalls,
  }[filter];
  const categoryLabels = new Map(
    entries.map((item) => [skillCategoryKey(item), item.category ?? copy.uncategorized]),
  );
  const publisherLabels = new Map(entries.map((item) => [skillPublisherKey(item), item.publisher]));
  const categories = [
    { value: allSkills, label: copy.allCategories },
    ...Array.from(categoryLabels, ([value, label]) => ({ value, label })).toSorted(
      (a, b) =>
        Number(a.value === uncategorizedSkill) - Number(b.value === uncategorizedSkill) ||
        a.label.localeCompare(b.label, locale),
    ),
  ];
  const publishers = [
    { value: allSkills, label: copy.allPublishers },
    ...Array.from(publisherLabels, ([value, label]) => ({ value, label })).toSorted((a, b) =>
      a.label.localeCompare(b.label, locale),
    ),
  ];
  const activeCategory = categoryLabels.has(categoryFilter) ? categoryFilter : allSkills;
  const activePublisher = publisherLabels.has(publisherFilter) ? publisherFilter : allSkills;
  const {
    matches: filtered,
    categoryCounts,
    publisherCounts,
  } = searchSkills(source, {
    query,
    locale,
    category: activeCategory,
    publisher: activePublisher,
    categoryAliases: catalog?.otherLocaleCategoryLabels
      ? skillCategorySearchAliases(entries, catalog.otherLocaleCategoryLabels)
      : undefined,
  });
  const number = new Intl.NumberFormat(locale);
  const selected = entries.find((item) => item.slug === selectedSlug);
  const selectedKey = selected ? `${target}:${selected.slug}` : null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Restore keyboard focus when the catalog is visible again.
  useLayoutEffect(() => {
    if (selected || !selectedTrigger.current) return;
    const trigger = selectedTrigger.current;
    selectedTrigger.current = null;
    if (trigger.isConnected) {
      trigger.focus({ preventScroll: true });
    } else {
      searchInput.current?.focus();
    }
  }, [selected]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Continue from the first newly rendered result after paging.
  useLayoutEffect(() => {
    const slug = revealFocusSlug.current;
    if (slug === null) return;
    revealFocusSlug.current = null;
    const card = listScroll.current?.querySelector<HTMLButtonElement>(
      `[data-skill-market-slug="${CSS.escape(slug)}"]`,
    );
    if (card) {
      card.focus();
    } else if (document.activeElement === document.body) {
      searchInput.current?.focus();
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A larger page mounts the next skill button.
  }, [visible]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Restore focus when a localized category menu replaces its previous options.
  useLayoutEffect(() => {
    if (restoreCategoryFocus.current) {
      restoreCategoryFocus.current = false;
      categoryTrigger.current?.focus({ preventScroll: true });
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The category trigger is replaced when the loaded catalog's locale changes.
  }, [catalog?.locale]);

  const acceptCatalog = useEffectEvent(
    (items: readonly DesktopSkillMarketEntry[] | null, requestedLocale: SkillMarketLocale) => {
      if (!marketOpen || locale !== requestedLocale) return;
      if (items === null) {
        setCatalogStatus("failed");
        return;
      }
      const localeChanged = catalog?.locale !== requestedLocale;
      if (localeChanged && categoryTrigger.current) {
        const focused = document.activeElement;
        const popupId = categoryTrigger.current.getAttribute("aria-controls");
        restoreCategoryFocus.current =
          focused === categoryTrigger.current ||
          !!(popupId && document.getElementById(popupId)?.contains(focused));
      }
      setResults((current) => retainSkillInstallResults(entries, items, current));
      setCategoryFilter((current) => retainSkillCategory(current, entries, items, localeChanged));
      setPublisherFilter((current) =>
        items.some((item) => skillPublisherKey(item) === current) ? current : allSkills,
      );
      setSelectedSlug((current) => (items.some((item) => item.slug === current) ? current : null));
      const otherLocaleCategoryLabels =
        localeChanged && catalog
          ? new Map(entries.map((item) => [item.slug, item.category ?? null]))
          : catalog?.otherLocaleCategoryLabels;
      setCatalog({ entries: items, locale: requestedLocale, otherLocaleCategoryLabels });
      setCatalogStatus("ready");
    },
  );

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Fetch the desktop catalog whenever the open market's locale or refresh request changes.
  useEffect(() => {
    if (!marketOpen) return;
    if (installInFlight.current) {
      refreshAfterInstall.current = true;
      return;
    }
    refreshAfterInstall.current = false;
    setCatalogStatus("loading");
    let retired = false;
    void market.list(locale).then(
      (items) => {
        if (!retired) acceptCatalog(items, locale);
      },
      () => {
        if (!retired) acceptCatalog(null, locale);
      },
    );
    return () => {
      retired = true;
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Each refresh click requests another catalog read.
  }, [market, marketOpen, locale, refreshRevision]);

  function refresh() {
    if (loading || installInFlight.current) return;
    setCatalogStatus("loading");
    setRefreshRevision((revision) => revision + 1);
  }

  function resetPage() {
    revealFocusSlug.current = null;
    setVisible(pageSize);
    listScroll.current?.scrollTo({ top: 0 });
  }

  function showMore() {
    const firstNew = filtered[visible];
    if (!firstNew) return;
    revealFocusSlug.current = firstNew.slug;
    setVisible(visible + pageSize);
  }

  function clearSearch() {
    setQuery("");
    resetPage();
    searchInput.current?.focus();
  }

  function selectCategory(nextCategory: string) {
    setCategoryFilter(nextCategory);
    resetPage();
  }

  function selectPublisher(nextPublisher: string) {
    setPublisherFilter(nextPublisher);
    resetPage();
  }

  function selectTarget(nextTarget: DesktopSkillTarget) {
    if (nextTarget === target) return;
    setTarget(nextTarget);
    writeLocalStorageValue(skillTargetKey, nextTarget, defaultSkillTarget, DesktopSkillTarget);
    if (filter === "installed") resetPage();
  }

  function toggleFavorite(slug: string) {
    setFavoriteSlugs((current) =>
      current.includes(slug) ? current.filter((saved) => saved !== slug) : [...current, slug],
    );
  }

  async function install(item: DesktopSkillMarketEntry) {
    if (installInFlight.current || loading) return;
    installInFlight.current = true;
    const key = `${target}:${item.slug}`;
    setPending(key);
    const result = await market
      .install(item.slug, target)
      .catch(() => ({ status: "failed" }) as const);
    if (result.status === "installed") {
      recordLocalInstall((revisions) => ({ ...revisions, [target]: revisions[target] + 1 }));
    }
    setResults((current) => ({ ...current, [key]: result }));
    installInFlight.current = false;
    setPending(null);
    if (refreshAfterInstall.current) refresh();
  }

  return (
    <Dialog
      handle={skillMarketDialog}
      onOpenChange={(open) => {
        setMarketOpen(open);
        if (open) {
          selectedTrigger.current = null;
          setSelectedSlug(null);
        }
      }}
    >
      <DialogTrigger
        id={skillMarketTriggerId}
        handle={skillMarketDialog}
        render={<SidebarMenuButton aria-label={copy.openMarket} tooltip={copy.title} />}
      >
        <Layers3Icon aria-hidden="true" />
        <span>{copy.title}</span>
      </DialogTrigger>
      <DialogPopup
        className="h-[min(46rem,calc(100dvh-3rem))] overflow-hidden sm:h-[min(46rem,85dvh)] sm:max-w-4xl"
        initialFocus={(openType) => (openType === "touch" ? true : (searchInput.current ?? true))}
        showCloseButton={false}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-border bg-linear-to-br from-primary/10 to-transparent px-4 py-4 sm:gap-4 sm:px-7 sm:py-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-background sm:size-12">
            <img src="/shazeus-black.svg" className="size-6 dark:invert" alt="" />
          </div>
          <div className="min-w-0">
            <DialogTitle>{copy.title}</DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-1 self-start">
            <Button
              variant="ghost"
              size="icon"
              aria-label={copy.refresh}
              aria-disabled={loading || pending !== null}
              onClick={refresh}
            >
              {loading ? <Spinner aria-hidden="true" /> : <RefreshCwIcon aria-hidden="true" />}
            </Button>
            <DialogClose aria-label={copy.close} render={<Button variant="ghost" size="icon" />}>
              <XIcon aria-hidden="true" />
            </DialogClose>
          </div>
        </header>

        {catalog && (
          <span role="status" className="sr-only">
            {loading && copy.refreshing}
          </span>
        )}
        {catalog && catalogStatus === "failed" && (
          <p
            role="status"
            className="shrink-0 border-b border-border px-4 py-2 text-xs text-muted-foreground sm:px-7"
          >
            {copy.refreshFailed}
          </p>
        )}

        <div hidden={Boolean(selected)} className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-col gap-3 border-b border-border bg-background/40 px-4 py-3 sm:px-7">
            <div className="grid items-center gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
              <div className="min-w-0">
                <InputGroup size="lg">
                  <InputGroupAddon>
                    <SearchIcon aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
                    ref={searchInput}
                    type="search"
                    aria-label={copy.search}
                    placeholder={copy.search}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      resetPage();
                    }}
                  />
                  {query.length > 0 && (
                    <InputGroupAddon align="inline-end">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={copy.clear}
                        onClick={clearSearch}
                      >
                        <XIcon aria-hidden="true" />
                      </Button>
                    </InputGroupAddon>
                  )}
                </InputGroup>
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-2">
                <CatalogFacet
                  key={catalog?.locale}
                  triggerRef={categoryTrigger}
                  label={copy.category}
                  icon={FoldersIcon}
                  options={categories}
                  counts={categoryCounts}
                  number={number}
                  value={activeCategory}
                  disabled={entries.length === 0}
                  onChange={selectCategory}
                />
                <CatalogFacet
                  label={copy.publisher}
                  icon={UsersRoundIcon}
                  options={publishers}
                  counts={publisherCounts}
                  number={number}
                  value={activePublisher}
                  disabled={entries.length === 0}
                  onChange={selectPublisher}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <ToggleGroup
                aria-label={copy.filters}
                className="max-w-full flex-wrap"
                size="sm"
                value={[filter]}
                onValueChange={(values) => {
                  const nextFilter = values[0];
                  if (
                    nextFilter !== "all" &&
                    nextFilter !== "favorites" &&
                    nextFilter !== "installed"
                  )
                    return;
                  setFilter(nextFilter);
                  resetPage();
                }}
              >
                <Toggle value="all">{copy.all}</Toggle>
                <Toggle value="favorites" ref={favoritesFilter}>
                  {copy.favorites}
                  {favorites.length > 0 && (
                    <Badge variant="secondary" size="sm">
                      {number.format(favorites.length)}
                    </Badge>
                  )}
                </Toggle>
                <Toggle value="installed">
                  {copy.installed}
                  {installed.length > 0 && (
                    <Badge variant="secondary" size="sm">
                      {number.format(installed.length)}
                    </Badge>
                  )}
                </Toggle>
              </ToggleGroup>
              <ProviderPicker
                copy={copy}
                target={target}
                onChange={selectTarget}
                installedCounts={{
                  codex: installedByTarget.codex.length,
                  claude: installedByTarget.claude.length,
                }}
              />
            </div>
          </div>

          <div
            ref={listScroll}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-7"
            aria-busy={!catalog && loading}
          >
            {!catalog && loading ? (
              <Empty size="compact" role="status">
                <Spinner aria-hidden="true" size="lg" tone="muted" />
                <EmptyDescription>{copy.loading}</EmptyDescription>
              </Empty>
            ) : !catalog ? (
              <Empty size="compact">
                <EmptyHeader role="alert">
                  <EmptyMedia variant="icon">
                    <Layers3Icon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>{copy.loadFailed}</EmptyTitle>
                </EmptyHeader>
                <Button
                  variant="outline"
                  onClick={() => {
                    searchInput.current?.focus();
                    refresh();
                  }}
                >
                  {copy.retry}
                </Button>
              </Empty>
            ) : filtered.length === 0 ? (
              <Empty size="compact">
                <EmptyHeader role="status">
                  <EmptyMedia variant="icon">
                    {filter === "favorites" && source.length === 0 ? (
                      <StarIcon aria-hidden="true" />
                    ) : (
                      <SearchIcon aria-hidden="true" />
                    )}
                  </EmptyMedia>
                  <EmptyTitle>{source.length > 0 ? copy.noResults : emptySourceTitle}</EmptyTitle>
                  {filter === "favorites" && favoriteIds.size === 0 && (
                    <EmptyDescription>{copy.favoritesHint}</EmptyDescription>
                  )}
                  {filter === "installed" && source.length === 0 && !hasLocalInventory && (
                    <EmptyDescription>{copy.installHistory}</EmptyDescription>
                  )}
                </EmptyHeader>
                <div className="flex flex-wrap justify-center gap-2">
                  {filter === "favorites" && source.length === 0 && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setFilter("all");
                        resetPage();
                        searchInput.current?.focus();
                      }}
                    >
                      {copy.all}
                    </Button>
                  )}
                  {query.length > 0 && (
                    <Button variant="outline" onClick={clearSearch}>
                      {copy.clear}
                    </Button>
                  )}
                  {activeCategory !== allSkills && source.length > 0 && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        selectCategory(allSkills);
                        searchInput.current?.focus();
                      }}
                    >
                      {copy.clearCategory}
                    </Button>
                  )}
                  {activePublisher !== allSkills && source.length > 0 && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        selectPublisher(allSkills);
                        searchInput.current?.focus();
                      }}
                    >
                      {copy.clearPublisher}
                    </Button>
                  )}
                </div>
              </Empty>
            ) : (
              <>
                {filter === "installed" && inventoryIncomplete && (
                  <p role="status" className="pt-3 text-xs text-muted-foreground">
                    {copy.installCheckPartial}
                  </p>
                )}
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3 py-4">
                  {filtered.slice(0, visible).map((item) => {
                    const key = `${target}:${item.slug}`;
                    return (
                      <SkillCard
                        key={item.slug}
                        item={item}
                        copy={copy}
                        pending={pending === key}
                        result={skillInstallResult(item, target, results[key])}
                        favorite={favoriteIds.has(item.slug)}
                        onToggleFavorite={() => {
                          if (filter === "favorites") {
                            favoritesFilter.current?.focus({ preventScroll: true });
                          }
                          toggleFavorite(item.slug);
                        }}
                        onSelect={(trigger) => {
                          selectedTrigger.current = trigger;
                          setSelectedSlug(item.slug);
                        }}
                      />
                    );
                  })}
                </ul>
                {filtered.length > visible && (
                  <div className="flex justify-center pb-5">
                    <Button variant="outline" onClick={showMore}>
                      {copy.more}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-3 text-xs sm:px-7">
            <span role="status" className="text-muted-foreground tabular-nums">
              {catalog &&
                copy.count(
                  number.format(Math.min(visible, filtered.length)),
                  number.format(filtered.length),
                )}
            </span>
            <SourceLink href={base}>{copy.browseOnShazeus}</SourceLink>
          </footer>
        </div>

        {selected && selectedKey && (
          <SkillDetail
            item={selected}
            copy={copy}
            target={target}
            sourceUrl={`${base}/${encodeURIComponent(selected.slug)}`}
            pending={pending === selectedKey}
            otherInstallPending={pending !== null && pending !== selectedKey}
            refreshing={loading}
            inventoryUnavailable={
              selected.localInstalls !== undefined && selected.localInstalls[target] === undefined
            }
            result={skillInstallResult(selected, target, results[selectedKey])}
            favorite={favoriteIds.has(selected.slug)}
            onToggleFavorite={() => toggleFavorite(selected.slug)}
            onBack={() => setSelectedSlug(null)}
            onTargetChange={selectTarget}
            onInstall={() => void install(selected)}
            openInstalledFolder={market.openInstalledFolder}
          />
        )}
      </DialogPopup>
    </Dialog>
  );
}

function CatalogFacet({
  triggerRef,
  label,
  icon: Icon,
  options,
  counts,
  number,
  value,
  disabled,
  onChange,
}: {
  triggerRef?: Ref<HTMLButtonElement>;
  label: string;
  icon: LucideIcon;
  options: Array<{ value: string; label: string }>;
  counts: ReadonlyMap<string, number>;
  number: Intl.NumberFormat;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(nextValue) => {
        if (nextValue !== null) onChange(nextValue);
      }}
    >
      <SelectTrigger ref={triggerRef} aria-label={label} size="lg" className="min-w-0">
        <span className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden="true" />
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectPopup align="end" alignItemWithTrigger={false}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} label={option.label}>
            <span className="flex items-center justify-between gap-4">
              <span className="wrap-anywhere">{option.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {number.format(counts.get(option.value) ?? 0)}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}

function ProviderPicker({
  copy,
  target,
  onChange,
  installedCounts,
}: {
  copy: SkillMarketCopy;
  target: DesktopSkillTarget;
  onChange: (target: DesktopSkillTarget) => void;
  installedCounts?: Readonly<Record<DesktopSkillTarget, number>>;
}) {
  const number = new Intl.NumberFormat(useLocale());
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span aria-hidden="true" className="text-xs font-medium text-muted-foreground">
        {copy.target}
      </span>
      <ToggleGroup
        aria-label={copy.target}
        size="sm"
        value={[target]}
        onValueChange={(values) => {
          const next = values[0];
          if (next === "codex" || next === "claude") onChange(next);
        }}
      >
        {(["codex", "claude"] as const).map((provider) => {
          const name = providers[provider].name;
          const count = installedCounts?.[provider];
          const formattedCount = count ? number.format(count) : null;
          return (
            <Toggle
              key={provider}
              value={provider}
              aria-label={formattedCount ? copy.providerInstalled(name, formattedCount) : name}
            >
              {name}
              {formattedCount && (
                <Badge variant="secondary" size="sm" aria-hidden="true">
                  <CheckIcon />
                  {formattedCount}
                </Badge>
              )}
            </Toggle>
          );
        })}
      </ToggleGroup>
    </div>
  );
}

function SkillCard({
  item,
  copy,
  pending,
  result,
  favorite,
  onToggleFavorite,
  onSelect,
}: {
  item: DesktopSkillMarketEntry;
  copy: SkillMarketCopy;
  pending: boolean;
  result: DesktopSkillMarketResult | undefined;
  favorite: boolean;
  onToggleFavorite: () => void;
  onSelect: (trigger: HTMLButtonElement) => void;
}) {
  const title = item.title.trim() || item.name;
  return (
    <li className="relative min-w-0">
      <button
        type="button"
        data-skill-market-slug={item.slug}
        className="group flex h-full min-h-24 w-full cursor-pointer flex-col items-start justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-start text-card-foreground outline-none hover:border-primary/55 hover:bg-accent/25 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onClick={(event) => onSelect(event.currentTarget)}
      >
        <span className="grid w-full min-w-0 gap-1 pe-8">
          <span className="wrap-anywhere text-sm font-semibold leading-snug">{title}</span>
          {item.name !== title && (
            <code className="wrap-anywhere text-xs text-muted-foreground">{item.name}</code>
          )}
          {item.category && (
            <span className="wrap-anywhere text-xs text-muted-foreground">{item.category}</span>
          )}
        </span>
        <span className="flex w-full flex-wrap items-center justify-between gap-2">
          <SkillPublisher key={item.logo ?? item.publisher} item={item} />
          {pending ? (
            <Badge variant="info" size="sm">
              <Spinner aria-hidden="true" />
              {copy.installing}
            </Badge>
          ) : result?.status === "installed" ? (
            <Badge variant="success" size="sm">
              <CheckIcon aria-hidden="true" />
              {copy.installComplete}
            </Badge>
          ) : result?.status === "exists" ? (
            <Badge variant="secondary" size="sm">
              <FolderIcon aria-hidden="true" />
              {copy.exists}
            </Badge>
          ) : null}
        </span>
      </button>
      <div className="absolute end-2 top-2">
        <FavoriteButton
          name={item.name}
          copy={copy}
          favorite={favorite}
          onToggle={onToggleFavorite}
          iconOnly
        />
      </div>
    </li>
  );
}

function FavoriteButton({
  name,
  copy,
  favorite,
  onToggle,
  iconOnly = false,
}: {
  name: string;
  copy: SkillMarketCopy;
  favorite: boolean;
  onToggle: () => void;
  iconOnly?: boolean;
}) {
  const button = (
    <Button
      variant={favorite ? "secondary" : "ghost-muted"}
      size={iconOnly ? "icon-sm" : "sm"}
      aria-label={copy.favoriteSkill(name)}
      aria-pressed={favorite}
      onClick={onToggle}
    >
      <StarIcon
        aria-hidden="true"
        className={favorite ? "fill-current text-warning-foreground" : undefined}
      />
      {!iconOnly && copy.favorite}
    </Button>
  );
  return iconOnly ? (
    <SharedTooltipTrigger
      render={button}
      label={favorite ? copy.removeFavorite : copy.addFavorite}
    />
  ) : (
    button
  );
}

function focusHeading(element: HTMLHeadingElement | null) {
  element?.focus({ preventScroll: true });
}

function SkillDetail({
  item,
  target,
  copy,
  sourceUrl,
  pending,
  otherInstallPending,
  refreshing,
  inventoryUnavailable,
  result,
  favorite,
  onToggleFavorite,
  onBack,
  onTargetChange,
  onInstall,
  openInstalledFolder,
}: {
  item: DesktopSkillMarketEntry;
  target: DesktopSkillTarget;
  copy: SkillMarketCopy;
  sourceUrl: string;
  pending: boolean;
  otherInstallPending: boolean;
  refreshing: boolean;
  inventoryUnavailable: boolean;
  result: DesktopSkillMarketResult | undefined;
  favorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onTargetChange: (target: DesktopSkillTarget) => void;
  onInstall: () => void;
  openInstalledFolder: DesktopSkillMarket["openInstalledFolder"];
}) {
  const destination = providers[target].directory;
  const completed = result?.status === "installed" || result?.status === "exists";
  const title = item.title.trim() || item.name;
  const resultStatus = useRef<HTMLDivElement>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Keep focus on the result when the install button leaves the dialog.
  useLayoutEffect(() => {
    if (completed && document.activeElement === document.body) {
      resultStatus.current?.focus({ preventScroll: true });
    }
  }, [completed]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-both">
      <div className="mx-auto grid max-w-[42rem] gap-5 px-4 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeftIcon aria-hidden="true" />
            {copy.back}
          </Button>
          <FavoriteButton
            name={item.name}
            copy={copy}
            favorite={favorite}
            onToggle={onToggleFavorite}
          />
        </div>
        <div>
          <h3
            ref={focusHeading}
            tabIndex={-1}
            className="wrap-anywhere text-2xl font-semibold tracking-tight outline-none"
          >
            {title}
          </h3>
          {item.name !== title && (
            <code className="mt-1 block wrap-anywhere text-sm text-muted-foreground">
              {item.name}
            </code>
          )}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <dl className="flex min-w-0 flex-wrap items-end gap-x-6 gap-y-3">
            <div className="min-w-0">
              <dt className="mb-1.5 text-xs font-medium text-muted-foreground">{copy.publisher}</dt>
              <dd>
                <SkillPublisher key={item.logo ?? item.publisher} item={item} />
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="mb-1.5 text-xs font-medium text-muted-foreground">{copy.category}</dt>
              <dd className="flex min-h-6 items-center wrap-anywhere text-xs">
                {item.category ?? copy.uncategorized}
              </dd>
            </div>
          </dl>
          <SourceLink href={sourceUrl}>{copy.source}</SourceLink>
        </div>
        <div className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <ProviderPicker copy={copy} target={target} onChange={onTargetChange} />
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              {copy.installLocation}
            </p>
            <div className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-background/60 px-3 py-2">
              <FolderIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <code className="min-w-0 wrap-anywhere text-xs leading-5">
                {destination}
                {completed ? `/${result.folder}` : ""}
              </code>
            </div>
          </div>
          {inventoryUnavailable && (
            <p role="status" className="text-xs text-muted-foreground">
              {copy.installCheckPartial}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {completed ? (
              <>
                <div
                  ref={resultStatus}
                  tabIndex={-1}
                  role="status"
                  className="space-y-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Badge variant={result.status === "installed" ? "success" : "secondary"}>
                    {result.status === "installed" ? (
                      <CheckIcon aria-hidden="true" />
                    ) : (
                      <FolderIcon aria-hidden="true" />
                    )}
                    {result.status === "installed" ? copy.installComplete : copy.exists}
                  </Badge>
                  {result.status === "exists" && (
                    <p className="text-xs text-muted-foreground">{copy.existsExplanation}</p>
                  )}
                </div>
                {result.status === "installed" && openInstalledFolder && (
                  <InstalledFolderAction
                    key={`${target}:${item.slug}`}
                    copy={copy}
                    onOpen={() => openInstalledFolder(item.slug, target)}
                  />
                )}
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  aria-disabled={pending || otherInstallPending || refreshing}
                  aria-busy={pending}
                  onClick={onInstall}
                >
                  {pending ? <Spinner aria-hidden="true" /> : <DownloadIcon aria-hidden="true" />}
                  {pending ? copy.installing : copy.install}
                </Button>
                <span role="status" className="sr-only">
                  {pending ? copy.installing : ""}
                </span>
                {otherInstallPending && (
                  <span role="status" className="text-xs text-muted-foreground">
                    {copy.otherInstall}
                  </span>
                )}
                {!pending && result?.status === "failed" && (
                  <span role="alert" className="text-xs text-destructive-foreground">
                    {copy.installFailed}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InstalledFolderAction({
  copy,
  onOpen,
}: {
  copy: SkillMarketCopy;
  onOpen: () => Promise<DesktopSkillMarketOpenFolderResult>;
}) {
  const [status, setStatus] = useState<DesktopSkillMarketOpenFolderResult | "opening" | null>(null);
  const pending = status === "opening";
  const error =
    status && status !== "opened" && status !== "opening" ? copy.openFolderErrors[status] : null;

  async function open() {
    if (pending) return;
    setStatus("opening");
    setStatus(await onOpen().catch(() => "failed" as const));
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-disabled={pending}
        aria-busy={pending}
        onClick={open}
      >
        {pending ? <Spinner aria-hidden="true" /> : <FolderOpenIcon aria-hidden="true" />}
        {copy.openInstalledFolder}
      </Button>
      {error && (
        <p role="alert" className="basis-full text-xs text-destructive-foreground">
          {error}
        </p>
      )}
    </>
  );
}

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <ArrowUpRightIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
    </a>
  );
}

function SkillPublisher({ item }: { item: DesktopSkillMarketEntry }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = item.publisher
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      {item.logo && !imageFailed ? (
        <img
          src={item.logo}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="size-6 shrink-0 rounded-md border border-border bg-muted object-cover"
        />
      ) : (
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md border border-border bg-muted font-semibold text-3xs"
          aria-hidden="true"
        >
          {initials}
        </span>
      )}
      <span className="min-w-0 truncate">{item.publisher}</span>
    </span>
  );
}
