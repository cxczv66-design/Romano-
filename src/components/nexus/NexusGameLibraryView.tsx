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
import {
  mockGameToCatalogItem,
  NEXUS_MOCK_GAMES,
  type NexusMockGame,
} from '../../data/nexusMockData';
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
}

const GENRE_TABS = [
  'All Games',
  'Action',
  'Adventure',
  'Racing',
  'Fighting',
  'Sports',
  'RPG',
  'Shooter',
] as const;

type UnifiedEntry = {
  id: string;
  title: string;
  titleId: string;
  platform: string;
  genre: string;
  rating: number;
  sizeLabel: string;
  language: string;
  modes: string;
  artKey?: NexusMockGame['artKey'];
  coverImage?: string;
  catalogItem: CatalogItem;
  isFeaturedMock: boolean;
};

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
}: NexusGameLibraryViewProps) {
  const [activeGenre, setActiveGenre] = useState<string>('All Games');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popularity' | 'name' | 'size'>('popularity');
  const [filterBy, setFilterBy] = useState<'all' | 'streamable' | 'favorites' | 'project'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>(NEXUS_MOCK_GAMES[0].id);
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

  const unifiedEntries = useMemo<UnifiedEntry[]>(() => {
    const mocks: UnifiedEntry[] = NEXUS_MOCK_GAMES.map((g) => ({
      id: g.id,
      title: g.title,
      titleId: g.titleId,
      platform: g.platform,
      genre: g.genre,
      rating: g.rating,
      sizeLabel: g.sizeLabel,
      language: g.language,
      modes: g.modes,
      artKey: g.artKey,
      catalogItem: mockGameToCatalogItem(g),
      isFeaturedMock: true,
    }));

    const projectEntries: UnifiedEntry[] = items.map((it, idx) => {
      const artKeys: NexusMockGame['artKey'][] = [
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
      const labelParts = it.systemLabel.split('·').map((s) => s.trim());
      const parsedPlatform = labelParts[0] || (
        it.category === 'retro'
          ? 'Retro'
          : it.category === 'classics'
          ? 'PS2/PS1'
          : it.category === 'apps'
          ? 'Tool'
          : it.category === 'themes'
          ? 'Theme'
          : 'PS3'
      );
      const parsedGenre =
        labelParts[1] ||
        (it.category === 'retro'
          ? 'Retro'
          : it.category === 'classics'
          ? 'Action'
          : 'Adventure');

      return {
        id: it.id,
        title: it.title,
        titleId: it.titleId,
        platform: parsedPlatform,
        genre: parsedGenre,
        rating: Number((9.0 - (idx % 7) * 0.1).toFixed(1)),
        sizeLabel: formatStorageMb(it.sizeMb),
        language: 'EN / AR',
        modes: it.streamable ? 'ps3netsrv / PKG' : 'PKG Install',
        artKey: artKeys[idx % artKeys.length],
        coverImage: it.coverImage,
        catalogItem: it,
        isFeaturedMock: false,
      };
    });

    return [...mocks, ...projectEntries];
  }, [items]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = unifiedEntries.filter((e) => {
      if (filterBy === 'project' && e.isFeaturedMock) return false;
      if (filterBy === 'streamable' && !e.catalogItem.streamable) return false;
      if (filterBy === 'favorites' && !favoriteSet.has(e.id)) return false;

      const isMega = e.catalogItem.id.startsWith('mega-');
      const megaSys = isMega ? e.catalogItem.id.split('-')[1] : null;

      if (selectedSystemId === 'ps3') {
        if (isMega && megaSys !== 'ps3') return false;
      } else if (selectedSystemId === 'mod') {
        if (megaSys !== 'mod' && (!e.catalogItem.defaultMods || e.catalogItem.defaultMods.length === 0)) {
          return false;
        }
      } else {
        if (e.isFeaturedMock) return false;
        if (isMega) {
          if (megaSys !== selectedSystemId) return false;
        } else if (selectedSystemId === 'ps2' || selectedSystemId === 'ps1' || selectedSystemId === 'psp') {
          if (e.catalogItem.category !== 'classics') return false;
        } else if (
          selectedSystemId === 'retro' ||
          selectedSystemId === 'arcade' ||
          selectedSystemId === 'nintendo' ||
          selectedSystemId === 'sega'
        ) {
          if (e.catalogItem.category !== 'retro') return false;
        } else if (selectedSystemId === 'homebrew' || selectedSystemId === 'fan') {
          if (e.catalogItem.category !== 'homebrew-games') return false;
        }
      }

      if (activeGenre !== 'All Games') {
        if (e.genre.toLowerCase() !== activeGenre.toLowerCase()) return false;
      }

      if (q) {
        return (
          e.title.toLowerCase().includes(q) ||
          e.titleId.toLowerCase().includes(q) ||
          e.platform.toLowerCase().includes(q) ||
          e.catalogItem.titleAr.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'size') {
      return [...list].sort((a, b) => b.catalogItem.sizeMb - a.catalogItem.sizeMb);
    }
    return list;
  }, [unifiedEntries, filterBy, favoriteSet, selectedSystemId, activeGenre, searchQuery, sortBy]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filteredEntries.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredEntries, safePage]
  );

  const selectedEntry = useMemo(
    () =>
      unifiedEntries.find((e) => e.id === selectedId) ??
      paged[0] ??
      unifiedEntries[0],
    [unifiedEntries, selectedId, paged]
  );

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
      sizeMb: 640,
      version: '01.00',
      streamable: true,
      coverAccent: '#00a8ff',
      summaryAr: `Custom title added in NEXUS Game Library (${quickFormat}).`,
      sourceNote: `/net0/PS3ISO/${quickTitle.trim().replace(/\s+/g, '_')}.iso`,
      defaultMods: [],
    };
    onQuickAddGame(newItem, false);
    setSelectedId(newItem.id);
    setQuickTitle('');
    setFeedMsg(`Added "${newItem.title}" to your NEXUS Library!`);
  };

  const handleImportFeed = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBulkCatalogText(feedText);
    if (!parsed.ok) {
      setFeedMsg(parsed.error);
      return;
    }
    onImportCustomRepo('NEXUS Custom Repo', feedUrl || 'local://feed', parsed.items);
    setFeedMsg(`Imported ${parsed.items.length} items into IndexedDB & Library!`);
    setFeedText('');
    setFilterBy('project');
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
      onImportCustomRepo('Remote Repo', feedUrl.trim(), parsed.items);
      setFeedMsg(`Fetched & imported ${parsed.items.length} titles!`);
      setFilterBy('project');
      setPage(1);
    } catch {
      setFeedMsg('Network error reaching /api/library/fetch-feed');
    }
  };

  const handleExportRepoCache = () => {
    const payload = {
      repoName: 'NEXUS PS3 Sync',
      generatedAt: new Date().toISOString(),
      totalItems: Math.min(items.length, 16384),
      items: items.slice(0, 16384).map((it) => ({
        title: it.title,
        titleId: it.titleId,
        category: it.category,
        region: it.region,
        sizeMb: it.sizeMb,
        path: it.sourceNote,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repo_cache.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedMsg('Exported repo_cache.json for PS3 sync!');
  };

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
      {/* CENTER: Genre Tabs, Search Bar, 5x2 Game Grid, Pagination */}
      <div className="space-y-2.5 xl:col-span-9">
        {/* Top Genre Tabs Bar */}
        <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
          {GENRE_TABS.map((tab) => {
            const active = activeGenre === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveGenre(tab);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'nexus-nav-active'
                    : 'text-slate-200 hover:bg-cyan-500/15 hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowToolsDrawer((s) => !s)}
            className={`ml-auto inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              showToolsDrawer
                ? 'nexus-btn-purple text-white'
                : 'border border-cyan-500/40 bg-[#061840]/80 text-cyan-200 hover:border-cyan-400'
            }`}
          >
            <span>More &amp; Library Tools</span>
            <span>{showToolsDrawer ? '▲' : '▾'}</span>
          </button>
        </div>

        {/* Optional Integrated Library Tools Drawer (Quick Add + Import JSON/CSV/URL + Export repo_cache.json) */}
        {showToolsDrawer && (
          <div className="nexus-panel-bright rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/25 pb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                <FolderPlus className="h-4 w-4" />
                <span>Integrated Catalog Tools ({items.length.toLocaleString('en-US')} Indexed Titles)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onSyncMegaGithub && (
                  <button
                    type="button"
                    disabled={megaSyncLoading}
                    onClick={async () => {
                      setFeedMsg('Syncing live GitHub PS3/Retro/Homebrew repositories...');
                      const res = await onSyncMegaGithub();
                      setFeedMsg(res.message);
                      if (res.ok && res.count > 0) {
                        setFilterBy('project');
                        setPage(1);
                      }
                    }}
                    className="nexus-btn-purple inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${megaSyncLoading ? 'animate-spin' : ''}`} />
                    <span>{megaSyncLoading ? 'Syncing GitHub...' : 'Sync Live GitHub Libraries'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFilterBy((f) => (f === 'project' ? 'all' : 'project'));
                    setPage(1);
                  }}
                  className="nexus-btn-blue rounded-lg px-3 py-1 text-[11px] font-bold text-white"
                >
                  {filterBy === 'project' ? 'Show Featured NEXUS Grid' : `Browse Mega Catalog (${items.length.toLocaleString('en-US')})`}
                </button>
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
                  <span>Quick Add Custom Game / ISO / PKG</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Game Title..."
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
              placeholder="Search for a game..."
              className="w-full rounded-lg border border-cyan-500/35 bg-[#030b1f] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
          >
            <option value="popularity">Sort: Popularity</option>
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
            <option value="all">Filter: All ({filteredEntries.length.toLocaleString('en-US')})</option>
            <option value="streamable">ps3netsrv Ready</option>
            <option value="favorites">Favorites ({favoriteIds.length})</option>
            <option value="project">10K+ Project Index</option>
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

        {/* 5x2 Game Grid matching Screenshot 4 */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {paged.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id;
              const isMounted = mountedItemId === entry.id;
              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  className={`nexus-card group cursor-pointer overflow-hidden rounded-xl p-1.5 flex flex-col justify-between ${
                    isSelected ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                  }`}
                >
                  <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-lg border border-cyan-500/30">
                    <NexusPosterArt
                      artKey={entry.artKey}
                      customImage={entry.coverImage}
                      fallbackTitle={entry.title}
                      className="h-full w-full"
                    />
                    {isMounted && (
                      <span className="absolute right-1.5 top-5 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-black shadow">
                        MOUNTED
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-300 font-mono-tabular">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {entry.rating.toFixed(1)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(entry.id);
                        onMountInstantPlay(entry.catalogItem, entry.catalogItem.formats[0] ?? 'ISO');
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
            {paged.map((entry) => (
              <div
                key={entry.id}
                onClick={() => setSelectedId(entry.id)}
                className={`flex items-center justify-between gap-3 px-3 py-2 cursor-pointer transition-colors ${
                  selectedEntry?.id === entry.id ? 'bg-cyan-500/20' : 'hover:bg-cyan-500/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular text-[11px] text-cyan-300">{entry.titleId}</span>
                  <span className="truncate text-xs font-bold text-white">{entry.title}</span>
                  <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">{entry.platform}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-xs text-slate-300">{entry.sizeLabel}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMountInstantPlay(entry.catalogItem, entry.catalogItem.formats[0] ?? 'ISO');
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

        {/* Pagination Bar << 1 / 5420 >> */}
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
              {safePage} / {safePage === 1 && filterBy === 'all' && !searchQuery && selectedSystemId === 'ps3' && activeGenre === 'All Games' ? '5420' : totalPages}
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

      {/* RIGHT SIDEBAR: Game Details Panel matching Screenshot 4 */}
      <aside className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-3">
        {selectedEntry && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h2 className="font-display text-sm font-bold text-white">Game Details</h2>
            </div>

            <div className="mx-auto aspect-[4/4.2] w-full max-w-[210px] overflow-hidden rounded-xl border-2 border-cyan-400/60 shadow-[0_0_20px_rgba(0,174,255,0.3)]">
              <NexusPosterArt
                artKey={selectedEntry.artKey}
                customImage={selectedEntry.coverImage}
                fallbackTitle={selectedEntry.title}
                className="h-full w-full"
              />
            </div>

            <div className="space-y-1 text-xs bg-[#030b22]/75 rounded-lg p-2.5 border border-cyan-500/25">
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Title</span>
                <span className="col-span-2 font-bold text-cyan-200 truncate">: {selectedEntry.title}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Platform</span>
                <span className="col-span-2 font-semibold text-white">: {selectedEntry.platform}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Genre</span>
                <span className="col-span-2 text-white">: {selectedEntry.genre}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Rating</span>
                <span className="col-span-2 font-bold text-amber-300">: ★ {selectedEntry.rating.toFixed(1)} / 10</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Size</span>
                <span className="col-span-2 font-mono-tabular text-white">: {selectedEntry.sizeLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Language</span>
                <span className="col-span-2 text-white">: {selectedEntry.language}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-slate-400">Modes</span>
                <span className="col-span-2 text-white">: {selectedEntry.modes}</span>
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

            {/* 5 Stacked Neon Action Buttons matching Screenshot 4 */}
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onMountInstantPlay(
                    selectedEntry.catalogItem,
                    selectedEntry.catalogItem.formats[0] ?? 'ISO'
                  )
                }
                className="nexus-btn-blue flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play Now</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onQueueDownload(
                    selectedEntry.catalogItem,
                    selectedEntry.catalogItem.formats[0] ?? 'PKG'
                  )
                }
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-[#071f4d] py-2 text-xs font-bold text-white hover:bg-[#0b2b69]"
              >
                <Download className="h-3.5 w-3.5 text-cyan-300" />
                <span>Download</span>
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
                <span>Game Info</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenInModder(selectedEntry.catalogItem)}
                className="nexus-btn-red flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Mods &amp; Updates</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Game Info Modal */}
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
            <p className="text-xs leading-relaxed text-slate-200">{selectedEntry.catalogItem.summaryAr}</p>
            <div className="rounded-lg border border-cyan-500/25 bg-slate-950/70 p-3 text-xs font-mono-tabular space-y-1">
              <div>Title ID: <span className="text-cyan-300">{selectedEntry.titleId}</span></div>
              <div>ps3netsrv Path: <span className="text-emerald-300">{selectedEntry.catalogItem.sourceNote}</span></div>
              <div>Formats: <span className="text-amber-300">{selectedEntry.catalogItem.formats.join(' · ')}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowInfoModal(false);
                  onMountInstantPlay(selectedEntry.catalogItem, selectedEntry.catalogItem.formats[0] ?? 'ISO');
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
