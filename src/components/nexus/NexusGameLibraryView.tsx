import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileJson,
  FolderPlus,
  Gamepad2,
  Globe,
  Info,
  LayoutGrid,
  List,
  Play,
  PlusCircle,
  RefreshCw,
  Search,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import type { NexusArtKey } from '../../data/nexusMockData';
import type { CatalogItem, ItemCategory, PackageFormat, SaveProgressSlot } from '../../types/ps3';
import { parseBulkCatalogText } from '../../utils/bulkCatalog';
import { formatStorageMb } from '../../utils/libraryEngine';
import { NexusPosterArt } from './NexusArtwork';

interface NexusGameLibraryViewProps {
  items: CatalogItem[];
  favoriteIds: string[];
  saveSlots: Record<string, SaveProgressSlot>;
  mountedItemId: string | null;
  selectedSystemId: string;
  onMountInstantPlay: (item: CatalogItem, format: PackageFormat) => void;
  onQueueDownload: (item: CatalogItem, format: PackageFormat) => void;
  onToggleFavorite: (itemId: string) => void;
  onOpenInModder: (item: CatalogItem) => void;
  onQuickAddGame: (item: CatalogItem, autoPlay: boolean) => void;
  onImportCustomRepo: (name: string, url: string, imported: CatalogItem[]) => void;
  onSyncMegaGithub?: () => Promise<{ count: number; ok: boolean; message: string }>;
  megaSyncLoading?: boolean;
  onSyncGlobalCatalog?: (force?: boolean) => Promise<{ count: number; ok: boolean; message: string }>;
  globalSyncLoading?: boolean;
}

const ART_CYCLE: NexusArtKey[] = [
  'galaxy',
  'gtav',
  'gow3',
  'tlou',
  'rdr',
  'uncharted3',
  'bo2',
  'nfsmw',
  'spiderman',
];

function inferCategoryTab(item: CatalogItem): string {
  if (item.id.startsWith('gh-') || item.downloadUrl) return 'Direct .PKG / GitHub';
  if (item.systemLabel === 'PS3 Official') return 'PS3 Official';
  if (item.category === 'homebrew-games') return 'PS3 Homebrew';
  if (item.category === 'classics') {
    const lbl = item.systemLabel.toUpperCase();
    if (lbl.includes('PS2')) return 'PS2 Classics';
    if (lbl.includes('PS1')) return 'PS1 Classics';
    if (lbl.includes('PSP')) return 'PSP Classics';
    return 'PS1 / PS2 / PSP';
  }
  if (item.category === 'retro') return 'Retro & Arcade';
  if (item.category === 'apps') return 'Tools & Apps';
  if (item.category === 'themes') return 'Themes';
  return 'Other';
}

export function NexusGameLibraryView({
  items,
  favoriteIds,
  saveSlots,
  mountedItemId,
  selectedSystemId,
  onMountInstantPlay,
  onQueueDownload,
  onToggleFavorite,
  onOpenInModder,
  onQuickAddGame,
  onImportCustomRepo,
  onSyncMegaGithub,
  megaSyncLoading = false,
  onSyncGlobalCatalog,
  globalSyncLoading = false,
}: NexusGameLibraryViewProps) {
  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'name' | 'size'>('default');
  const [filterBy, setFilterBy] = useState<'all' | 'streamable' | 'favorites' | 'github'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>(() => items[0]?.id ?? '');
  const [chosenFormat, setChosenFormat] = useState<PackageFormat>('PKG');
  const [showToolsDrawer, setShowToolsDrawer] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  // Quick Add + Import states
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTitleId, setQuickTitleId] = useState('USER00001');
  const [quickCategory, setQuickCategory] = useState<ItemCategory>('homebrew-games');
  const [quickFormat, setQuickFormat] = useState<PackageFormat>('ISO');
  const [feedText, setFeedText] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [feedMsg, setFeedMsg] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  useEffect(() => {
    setPage(1);
  }, [selectedSystemId]);

  const categoryTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const cat = inferCategoryTab(item);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return ['All', ...Array.from(counts.keys())];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (filterBy === 'streamable' && !item.streamable) return false;
      if (filterBy === 'favorites' && !favoriteSet.has(item.id)) return false;
      if (filterBy === 'github' && !item.id.startsWith('gh-') && !item.downloadUrl) return false;

      if (selectedSystemId === 'ps3') {
        if (item.category !== 'homebrew-games') return false;
      } else if (selectedSystemId === 'ps2') {
        if (item.category !== 'classics' || (item.systemLabel.toUpperCase().includes('PS1') || item.systemLabel.toUpperCase().includes('PSP'))) return false;
      } else if (selectedSystemId === 'ps1') {
        if (item.category !== 'classics' || (!item.systemLabel.toUpperCase().includes('PS1') && (item.systemLabel.toUpperCase().includes('PS2') || item.systemLabel.toUpperCase().includes('PSP')))) return false;
      } else if (selectedSystemId === 'psp') {
        if (item.category !== 'classics' || (!item.systemLabel.toUpperCase().includes('PSP') && (item.systemLabel.toUpperCase().includes('PS2') || item.systemLabel.toUpperCase().includes('PS1')))) return false;
      } else if (selectedSystemId === 'retro') {
        if (item.category !== 'retro') return false;
      } else if (selectedSystemId === 'apps') {
        if (item.category !== 'apps') return false;
      } else if (selectedSystemId === 'themes') {
        if (item.category !== 'themes') return false;
      } else if (selectedSystemId === 'github') {
        if (!item.id.startsWith('gh-') && !item.downloadUrl) return false;
      }

      if (activeTab !== 'All' && inferCategoryTab(item) !== activeTab) {
        return false;
      }

      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.titleId.toLowerCase().includes(q) ||
          item.systemLabel.toLowerCase().includes(q) ||
          item.titleAr.toLowerCase().includes(q) ||
          item.summaryAr.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'size') {
      return [...list].sort((a, b) => b.sizeMb - a.sizeMb);
    }
    return list;
  }, [items, filterBy, favoriteSet, selectedSystemId, activeTab, searchQuery, sortBy]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredItems, safePage]
  );

  const selectedEntry = useMemo(
    () => items.find((i) => i.id === selectedId) ?? paged[0] ?? filteredItems[0] ?? items[0],
    [items, selectedId, paged, filteredItems]
  );

  useEffect(() => {
    if (selectedEntry && selectedEntry.formats.length > 0) {
      setChosenFormat(selectedEntry.formats[0]);
    }
  }, [selectedEntry]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const newItem: CatalogItem = {
      id: `user-${Date.now()}`,
      title: quickTitle.trim(),
      titleAr: quickTitle.trim(),
      titleId: (quickTitleId.trim().toUpperCase() || 'USER00001').slice(0, 9),
      category: quickCategory,
      systemLabel: `PS3 ${quickCategory}`,
      region: 'ALL',
      formats: [quickFormat],
      firmware: 'CFW & HEN',
      sizeMb: 64,
      version: '01.00',
      streamable: true,
      coverAccent: '#00a8ff',
      summaryAr: `Custom title added by user (${quickFormat}).`,
      sourceNote: `/net0/PS3ISO/${quickTitle.trim().replace(/\s+/g, '_')}.iso`,
      defaultMods: [],
    };
    onQuickAddGame(newItem, false);
    setSelectedId(newItem.id);
    setQuickTitle('');
    setFeedMsg(`Added "${newItem.title}" to IndexedDB library!`);
  };

  const handleImportFeed = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBulkCatalogText(feedText);
    if (!parsed.ok) {
      setFeedMsg(parsed.error);
      return;
    }
    onImportCustomRepo('NEXUS Custom Repo', feedUrl || 'local://feed', parsed.items);
    setFeedMsg(`Imported ${parsed.items.length} real entries into IndexedDB!`);
    setFeedText('');
    setPage(1);
  };

  const handleFetchRemote = async () => {
    if (!feedUrl.trim()) return;
    try {
      const res = await fetch('/api/library/fetch-feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: feedUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedMsg(data.error || 'Failed to fetch remote feed.');
        return;
      }
      const parsed = parseBulkCatalogText(data.content || '');
      if (!parsed.ok) {
        setFeedMsg(parsed.error);
        return;
      }
      onImportCustomRepo('Remote Feed', feedUrl.trim(), parsed.items);
      setFeedMsg(`Fetched & imported ${parsed.items.length} titles!`);
      setPage(1);
    } catch {
      setFeedMsg('Network error reaching /api/library/fetch-feed');
    }
  };

  const handleExportRepoCache = () => {
    const payload = {
      repoName: 'NEXUS PS3 Sync',
      generatedAt: new Date().toISOString(),
      totalItems: items.length,
      items: items.map((it) => ({
        title: it.title,
        titleId: it.titleId,
        category: it.category,
        region: it.region,
        sizeMb: it.sizeMb,
        path: it.sourceNote,
        downloadUrl: it.downloadUrl || '',
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repo_cache.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedMsg(`Exported repo_cache.json (${items.length} items)!`);
  };

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
      {/* CENTER: Category Tabs, Search Bar, Game Grid, Real Pagination */}
      <div className="space-y-2.5 xl:col-span-9">
        <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
          {categoryTabs.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15 hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {onSyncGlobalCatalog && (
              <button
                type="button"
                disabled={globalSyncLoading}
                onClick={async () => {
                  setFeedMsg('Syncing GameTDB PS3, Redump PS2/PS1/PSP, No-Intro Retro & Homebrew...');
                  const res = await onSyncGlobalCatalog(true);
                  setFeedMsg(res.message);
                  setPage(1);
                }}
                className="nexus-btn-blue inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${globalSyncLoading ? 'animate-spin' : ''}`} />
                <span>{globalSyncLoading ? 'Syncing Global DB...' : 'Sync Global DB'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowToolsDrawer((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                showToolsDrawer
                  ? 'nexus-btn-purple text-white'
                  : 'border border-cyan-500/40 bg-[#061840]/80 text-cyan-200 hover:border-cyan-400'
              }`}
            >
              <span>Import &amp; Sync Tools</span>
              <span>{showToolsDrawer ? '▲' : '▾'}</span>
            </button>
          </div>
        </div>

        {(globalSyncLoading || feedMsg) && !showToolsDrawer && (
          <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-100 flex items-center gap-2">
            {globalSyncLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin text-cyan-300 shrink-0" />}
            <span>
              {globalSyncLoading
                ? 'Syncing real global game databases (GameTDB PS3, Redump PS2/PS1/PSP, No-Intro NES/SNES/GBA/N64/Genesis, FBNeo Arcade, PS3 Homebrew)...'
                : feedMsg}
            </span>
          </div>
        )}

        {showToolsDrawer && (
          <div className="nexus-panel-bright rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/25 pb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                <FolderPlus className="h-4 w-4" />
                <span>Real Catalog Tools ({items.length.toLocaleString('en-US')} Indexed Titles)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onSyncGlobalCatalog && (
                  <button
                    type="button"
                    disabled={globalSyncLoading}
                    onClick={async () => {
                      setFeedMsg('Syncing full global multi-system catalog...');
                      const res = await onSyncGlobalCatalog(true);
                      setFeedMsg(res.message);
                      setPage(1);
                    }}
                    className="nexus-btn-blue inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${globalSyncLoading ? 'animate-spin' : ''}`} />
                    <span>{globalSyncLoading ? 'Syncing Global DB...' : 'Sync Global Databases'}</span>
                  </button>
                )}
                {onSyncMegaGithub && (
                  <button
                    type="button"
                    disabled={megaSyncLoading}
                    onClick={async () => {
                      setFeedMsg('Syncing live GitHub PS3/Retro/Homebrew releases...');
                      const res = await onSyncMegaGithub();
                      setFeedMsg(res.message);
                      if (res.ok && res.count > 0) {
                        setFilterBy('github');
                        setPage(1);
                      }
                    }}
                    className="nexus-btn-purple inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${megaSyncLoading ? 'animate-spin' : ''}`} />
                    <span>{megaSyncLoading ? 'Syncing GitHub...' : 'Sync Live GitHub Releases'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportRepoCache}
                  className="nexus-btn-green inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold text-white"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Export repo_cache.json</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <form onSubmit={handleQuickAddSubmit} className="space-y-2 rounded-lg border border-cyan-500/25 bg-slate-950/60 p-2.5">
                <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <PlusCircle className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Add Custom Game / ISO / PKG</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Title..."
                    className="rounded border border-cyan-500/35 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={quickTitleId}
                    onChange={(e) => setQuickTitleId(e.target.value.toUpperCase())}
                    placeholder="BLES00001"
                    className="rounded border border-cyan-500/35 bg-slate-900 px-2.5 py-1.5 text-xs font-mono-tabular text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value as ItemCategory)}
                    className="rounded border border-cyan-500/35 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="homebrew-games">PS3 / Homebrew</option>
                    <option value="classics">PS1 / PS2 / PSP</option>
                    <option value="retro">Retro ROM</option>
                    <option value="apps">Apps &amp; Tools</option>
                  </select>
                  <select
                    value={quickFormat}
                    onChange={(e) => setQuickFormat(e.target.value as PackageFormat)}
                    className="rounded border border-cyan-500/35 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="ISO">ISO</option>
                    <option value="PKG">PKG</option>
                    <option value="JB">JB Folder</option>
                    <option value="ROM">ROM</option>
                  </select>
                </div>
                <button type="submit" className="nexus-btn-blue w-full rounded-lg py-1.5 text-xs font-bold text-white">
                  Add to Library
                </button>
              </form>

              <form onSubmit={handleImportFeed} className="space-y-2 rounded-lg border border-cyan-500/25 bg-slate-950/60 p-2.5">
                <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Import GameTDB XML / JSON / CSV / TSV or URL</span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={feedUrl}
                    onChange={(e) => setFeedUrl(e.target.value)}
                    placeholder="https://.../repos.json or ps3tdb.xml"
                    className="flex-1 rounded border border-cyan-500/35 bg-slate-900 px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleFetchRemote}
                    className="nexus-btn-purple rounded px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Fetch URL
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={feedText}
                  onChange={(e) => setFeedText(e.target.value)}
                  placeholder="Paste GameTDB XML, JSON, CSV, or TSV rows..."
                  className="w-full rounded border border-cyan-500/35 bg-slate-900 px-2.5 py-1 text-[11px] font-mono-tabular text-white focus:outline-none"
                />
                <button type="submit" className="nexus-btn-green w-full rounded-lg py-1.5 text-xs font-bold text-white">
                  Import Catalog Data
                </button>
              </form>
            </div>
            {feedMsg && <div className="text-xs font-semibold text-emerald-300">{feedMsg}</div>}
          </div>
        )}

        {/* Search + Sort + Filter + View Toggle Bar */}
        <div className="nexus-panel flex flex-wrap items-center gap-2 rounded-xl px-3 py-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search titles, Title ID, or GitHub releases..."
              className="w-full rounded-lg border border-cyan-500/35 bg-[#030b1f] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
          >
            <option value="default">Sort: Catalog Order</option>
            <option value="name">Sort: Name A-Z</option>
            <option value="size">Sort: Size</option>
          </select>

          <select
            value={filterBy}
            onChange={(e) => {
              setFilterBy(e.target.value as typeof filterBy);
              setPage(1);
            }}
            className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
          >
            <option value="all">Filter: All ({filteredItems.length})</option>
            <option value="github">Direct GitHub Assets</option>
            <option value="streamable">ps3netsrv Streamable</option>
            <option value="favorites">Favorites ({favoriteIds.length})</option>
          </select>

          <div className="flex items-center rounded-lg border border-cyan-500/40 bg-[#041232] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid View"
              className={`rounded p-1.5 ${viewMode === 'grid' ? 'bg-cyan-500/30 text-white' : 'text-slate-400'}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List View"
              className={`rounded p-1.5 ${viewMode === 'list' ? 'bg-cyan-500/30 text-white' : 'text-slate-400'}`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Empty State or Real 5x2 Grid */}
        {paged.length === 0 ? (
          <div className="nexus-panel-bright rounded-xl p-8 text-center space-y-3">
            <Gamepad2 className="mx-auto h-10 w-10 text-cyan-300 opacity-80" />
            <div className="font-display text-base font-bold text-white">No Matching Titles in Current Filter</div>
            <p className="mx-auto max-w-md text-xs text-slate-300">
              Try resetting your search/filter, or sync live GitHub PS3/Retro/Homebrew repositories to populate real releases.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('All');
                  setFilterBy('all');
                }}
                className="nexus-btn-blue rounded-lg px-4 py-2 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
              {onSyncMegaGithub && (
                <button
                  type="button"
                  disabled={megaSyncLoading}
                  onClick={() => void onSyncMegaGithub()}
                  className="nexus-btn-purple rounded-lg px-4 py-2 text-xs font-bold text-white"
                >
                  Sync Live GitHub Releases
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {paged.map((item, idx) => {
              const isSelected = selectedEntry?.id === item.id;
              const isMounted = mountedItemId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`nexus-card group cursor-pointer overflow-hidden rounded-xl p-1.5 flex flex-col justify-between ${
                    isSelected ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                  }`}
                >
                  <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-lg border border-cyan-500/30">
                    <NexusPosterArt
                      artKey={ART_CYCLE[idx % ART_CYCLE.length]}
                      customImage={item.coverImage}
                      fallbackTitle={item.title}
                      titleId={item.titleId}
                      className="h-full w-full"
                    />
                    {isMounted && (
                      <span className="absolute right-1.5 top-5 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-black shadow">
                        MOUNTED
                      </span>
                    )}
                    {item.downloadUrl && (
                      <span className="absolute left-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 border border-emerald-400/40">
                        LIVE URL
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                    <span className="font-mono-tabular text-[10px] font-bold text-cyan-200 truncate">
                      {formatStorageMb(item.sizeMb)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(item.id);
                        onMountInstantPlay(item, item.formats[0] ?? 'ISO');
                      }}
                      className="nexus-btn-blue inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-bold text-white"
                    >
                      <span>Play</span>
                      <Play className="h-2.5 w-2.5 fill-current" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="nexus-panel divide-y divide-cyan-500/20 rounded-xl overflow-hidden">
            {paged.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`flex items-center justify-between gap-3 px-3 py-2 cursor-pointer transition-colors ${
                  selectedEntry?.id === item.id ? 'bg-cyan-500/20' : 'hover:bg-cyan-500/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular text-[11px] text-cyan-300">{item.titleId}</span>
                  <span className="truncate text-xs font-bold text-white">{item.title}</span>
                  <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">{item.systemLabel}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-xs text-slate-300">{formatStorageMb(item.sizeMb)}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMountInstantPlay(item, item.formats[0] ?? 'ISO');
                    }}
                    className="nexus-btn-blue rounded px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Play ▶
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Real Pagination Bar */}
        <div className="flex items-center justify-center pt-1">
          <div className="nexus-panel inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono-tabular">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={safePage <= 1}
              className="rounded p-1 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-35"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="rounded p-1 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-bold text-white">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="rounded p-1 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={safePage >= totalPages}
              className="rounded p-1 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-35"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR: Real Selected Title Details & Format Downloader */}
      <aside className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-3">
        {selectedEntry && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h2 className="font-display text-sm font-bold text-white">Title Details</h2>
            </div>

            <div className="mx-auto aspect-[4/4.2] w-full max-w-[210px] overflow-hidden rounded-xl border-2 border-cyan-400/60 shadow-[0_0_20px_rgba(0,174,255,0.3)]">
              <NexusPosterArt
                artKey="galaxy"
                customImage={selectedEntry.coverImage}
                fallbackTitle={selectedEntry.title}
                titleId={selectedEntry.titleId}
                className="h-full w-full"
              />
            </div>

            <div className="space-y-1 text-xs bg-[#030b22]/75 rounded-lg p-2.5 border border-cyan-500/25">
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Title</span>
                <span className="col-span-2 font-bold text-cyan-200 truncate">: {selectedEntry.title}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Title ID</span>
                <span className="col-span-2 font-mono-tabular font-semibold text-white">: {selectedEntry.titleId}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">System</span>
                <span className="col-span-2 text-white truncate">: {selectedEntry.systemLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Version</span>
                <span className="col-span-2 font-mono-tabular text-amber-300">: {selectedEntry.version}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Size</span>
                <span className="col-span-2 font-mono-tabular text-white">: {formatStorageMb(selectedEntry.sizeMb)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Region</span>
                <span className="col-span-2 text-white">: {selectedEntry.region}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Source</span>
                <span className="col-span-2 truncate text-emerald-300">
                  : {selectedEntry.downloadUrl ? 'Direct Asset URL' : selectedEntry.sourceNote}
                </span>
              </div>
              {saveSlots[selectedEntry.id] && (
                <div className="grid grid-cols-3 gap-1 pt-1 border-t border-cyan-500/20">
                  <span className="text-emerald-400">Save Slot</span>
                  <span className="col-span-2 font-mono-tabular text-emerald-300">
                    : {saveSlots[selectedEntry.id].progressPercent}% Saved
                  </span>
                </div>
              )}
            </div>

            {/* Format Picker + Action Buttons */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-300 font-semibold">Format:</span>
                <div className="flex flex-wrap gap-1">
                  {(['PKG', 'ISO', 'JB', 'ROM', 'PS2BIN'] as PackageFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setChosenFormat(fmt)}
                      className={`rounded px-2 py-0.5 font-mono-tabular text-[10px] font-bold ${
                        chosenFormat === fmt
                          ? 'bg-cyan-500 text-black'
                          : 'border border-cyan-500/35 bg-[#061840] text-cyan-200'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onMountInstantPlay(selectedEntry, chosenFormat)}
                className="nexus-btn-blue flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play / Mount Now</span>
              </button>

              <button
                type="button"
                onClick={() => onQueueDownload(selectedEntry, chosenFormat)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-[#071f4d] py-2 text-xs font-bold text-white hover:bg-[#0b2b69]"
              >
                <Download className="h-3.5 w-3.5 text-cyan-300" />
                <span>Download ({chosenFormat})</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(selectedEntry.id)}
                className="nexus-btn-purple flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    favoriteSet.has(selectedEntry.id) ? 'fill-amber-300 text-amber-300' : ''
                  }`}
                />
                <span>
                  {favoriteSet.has(selectedEntry.id) ? 'Favorited ★' : 'Add to Favorites'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowInfoModal(true)}
                className="nexus-btn-green flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Info className="h-3.5 w-3.5" />
                <span>Technical Info</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenInModder(selectedEntry)}
                className="nexus-btn-red flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>PARAM.SFO &amp; Mods</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Title Info Modal */}
      {showInfoModal && selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="nexus-panel-bright w-full max-w-lg rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-5 w-5 text-cyan-300" />
                <h3 className="font-display text-base font-bold text-white">{selectedEntry.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="rounded-lg border border-cyan-500/40 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-200">{selectedEntry.summaryAr}</p>
            <div className="rounded-lg border border-cyan-500/25 bg-slate-950/70 p-3 text-xs font-mono-tabular space-y-1">
              <div>Title ID: <span className="text-cyan-300">{selectedEntry.titleId}</span></div>
              <div>Path / Source: <span className="text-emerald-300 break-all">{selectedEntry.downloadUrl || selectedEntry.sourceNote}</span></div>
              <div>Formats: <span className="text-amber-300">{selectedEntry.formats.join(' · ')}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowInfoModal(false);
                  onMountInstantPlay(selectedEntry, chosenFormat);
                }}
                className="nexus-btn-blue rounded-lg px-4 py-2 text-xs font-bold text-white"
              >
                Launch Instant Play
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
