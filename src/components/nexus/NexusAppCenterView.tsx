import { useMemo, useState } from 'react';
import {
  Download,
  Gamepad2,
  Info,
  LayoutGrid,
  List,
  Play,
  RefreshCw,
  Search,
  Star,
  Wrench,
} from 'lucide-react';
import {
  MEGA_APPS_AND_TOOLS_LIBRARY,
  type MegaAppToolEntry,
} from '../../data/megaLibraries';
import {
  NEXUS_EMULATORS_ZONE,
  NEXUS_SYSTEM_TOOLS_LIST,
  type NexusSectionId,
} from '../../data/nexusMockData';
import type { CatalogItem, PackageFormat } from '../../types/ps3';
import { NexusAppIcon } from './NexusArtwork';

interface NexusAppCenterViewProps {
  projectApps: CatalogItem[];
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onQueueDownload: (item: CatalogItem, format: PackageFormat) => void;
  onMountInstantPlay: (item: CatalogItem, format: PackageFormat) => void;
  onNavigateSection: (section: NexusSectionId) => void;
  onSyncMegaGithub?: () => Promise<{ count: number; ok: boolean; message: string }>;
  megaSyncLoading?: boolean;
}

const APP_TABS = ['All Tools & Apps', 'Emulators', 'Tools', 'Multimedia', 'Utilities', 'GitHub Live Releases'] as const;

export function NexusAppCenterView({
  projectApps,
  favoriteIds,
  onToggleFavorite,
  onQueueDownload,
  onMountInstantPlay,
  onNavigateSection,
  onSyncMegaGithub,
  megaSyncLoading = false,
}: NexusAppCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof APP_TABS)[number]>('All Tools & Apps');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'popularity' | 'name' | 'size'>('popularity');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedToolId, setSelectedToolId] = useState<string>(MEGA_APPS_AND_TOOLS_LIBRARY[0].id);
  const [selectedVersions, setSelectedVersions] = useState<Record<string, string>>({});
  const [installedIds, setInstalledIds] = useState<Record<string, boolean>>({});
  const [appStatusMsg, setAppStatusMsg] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const filteredTools = useMemo<MegaAppToolEntry[]>(() => {
    const q = search.trim().toLowerCase();
    const list = MEGA_APPS_AND_TOOLS_LIBRARY.filter((tool) => {
      if (
        activeTab !== 'All Tools & Apps' &&
        activeTab !== 'GitHub Live Releases' &&
        tool.category !== activeTab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.repoSlug.toLowerCase().includes(q) ||
        tool.versions.some((v) => v.toLowerCase().includes(q))
      );
    });
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'size') return [...list].sort((a, b) => b.sizeMb - a.sizeMb);
    return list;
  }, [activeTab, search, sortBy]);

  const selectedTool =
    MEGA_APPS_AND_TOOLS_LIBRARY.find((t) => t.id === selectedToolId) ??
    filteredTools[0] ??
    MEGA_APPS_AND_TOOLS_LIBRARY[0];
  const activeVersion = selectedVersions[selectedTool.id] ?? selectedTool.versions[0];

  const matchingGithubRelease = (repoSlug: string): CatalogItem | undefined =>
    projectApps.find((it) => (it.sourceNote || '').includes(repoSlug) || (it.downloadUrl || '').includes(repoSlug));

  const toCatalogItem = (tool: MegaAppToolEntry, chosenVersion: string): CatalogItem => {
    const liveMatch = matchingGithubRelease(tool.repoSlug);
    return {
      id: tool.id,
      title: `${tool.name} (${chosenVersion})`,
      titleAr: tool.name,
      titleId: tool.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 9).padEnd(9, '0'),
      category: tool.category === 'Emulators' ? 'retro' : 'apps',
      systemLabel: `${tool.category} · ${tool.repoSlug}`,
      region: 'ALL',
      formats: ['PKG'],
      firmware: 'CFW & HEN',
      sizeMb: liveMatch?.sizeMb || tool.sizeMb,
      version: chosenVersion,
      streamable: tool.category === 'Emulators',
      coverAccent: '#00a8ff',
      summaryAr: `${tool.description} (${tool.repoSlug})`,
      sourceNote: liveMatch?.downloadUrl || `https://github.com/${tool.repoSlug}/releases`,
      downloadUrl: liveMatch?.downloadUrl,
      arcadeGameId: 'breaker',
      defaultMods: [],
    };
  };

  const handleInstallTool = (tool: MegaAppToolEntry, chosenVersion?: string) => {
    const ver = chosenVersion ?? selectedVersions[tool.id] ?? tool.versions[0];
    setInstalledIds((prev) => ({ ...prev, [`${tool.id}-${ver}`]: true }));
    const item = toCatalogItem(tool, ver);
    onQueueDownload(item, 'PKG');
    setAppStatusMsg(
      item.downloadUrl
        ? `Streaming official GitHub release for ${tool.name} (${ver}) via Resumable Download Engine!`
        : `Building & packaging ${tool.name} (${ver}) (.PKG) into Download Manager!`
    );
  };

  const handleRunTool = (tool: MegaAppToolEntry) => {
    if (tool.id.includes('filemgr') || tool.id.includes('multiman') || tool.id.includes('irisman')) {
      onNavigateSection('files');
      return;
    }
    if (tool.id.includes('webman') || tool.id.includes('evilnat') || tool.id.includes('ps3hen')) {
      onNavigateSection('system');
      return;
    }
    if (tool.id.includes('apollo')) {
      onNavigateSection('saves');
      return;
    }
    if (tool.id.includes('artemis')) {
      onNavigateSection('mods');
      return;
    }
    if (tool.id.includes('pkgi')) {
      onNavigateSection('pkg');
      return;
    }
    onMountInstantPlay(toCatalogItem(tool, selectedVersions[tool.id] ?? tool.versions[0]), 'PKG');
  };

  const handleSyncGithub = async () => {
    if (!onSyncMegaGithub) return;
    setAppStatusMsg('Syncing live GitHub releases (webMAN MOD, Apollo, IRISMAN, PKGi, RetroArch)...');
    const res = await onSyncMegaGithub();
    setAppStatusMsg(res.message);
    if (res.ok && res.count > 0) {
      setActiveTab('GitHub Live Releases');
    }
  };

  const filteredLiveReleases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projectApps.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.titleId.toLowerCase().includes(q) ||
        item.summaryAr.toLowerCase().includes(q)
      );
    });
  }, [projectApps, search]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-2.5 xl:col-span-9">
          {/* Top Tabs */}
          <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
            {APP_TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? 'nexus-nav-active'
                      : 'text-slate-200 hover:bg-cyan-500/15 hover:text-white'
                  }`}
                >
                  {tab === 'All Tools & Apps' && <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />}
                  <span>{tab}</span>
                  {tab === 'GitHub Live Releases' && (
                    <span className="rounded-full bg-cyan-500/25 px-1.5 text-[10px] font-mono-tabular text-cyan-200">
                      {projectApps.length}
                    </span>
                  )}
                </button>
              );
            })}

            {onSyncMegaGithub && (
              <button
                type="button"
                disabled={megaSyncLoading}
                onClick={handleSyncGithub}
                className="ml-auto nexus-btn-purple inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${megaSyncLoading ? 'animate-spin' : ''}`} />
                <span>{megaSyncLoading ? 'Syncing GitHub...' : 'Sync Live GitHub'}</span>
              </button>
            )}
          </div>

          {/* Search & Sort Bar */}
          <div className="nexus-panel flex flex-wrap items-center gap-2 rounded-xl px-3 py-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PS3 apps, emulators, tools, or GitHub repos..."
                className="w-full rounded-lg border border-cyan-500/35 bg-[#030b1f] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
            </select>
            <div className="flex items-center rounded-lg border border-cyan-500/40 bg-[#041232] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded p-1.5 ${viewMode === 'grid' ? 'bg-cyan-500/30 text-white' : 'text-slate-400'}`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded p-1.5 ${viewMode === 'list' ? 'bg-cyan-500/30 text-white' : 'text-slate-400'}`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {appStatusMsg && (
            <div className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              {appStatusMsg}
            </div>
          )}

          {activeTab === 'GitHub Live Releases' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {filteredLiveReleases.map((item) => (
                <div key={item.id} className="nexus-card rounded-xl p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white truncate">{item.title}</span>
                      <span className="font-mono-tabular text-[10px] text-cyan-300 shrink-0">{item.titleId}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300 line-clamp-2">{item.summaryAr}</p>
                    {item.downloadUrl && (
                      <div className="mt-1 truncate font-mono-tabular text-[10px] text-emerald-300">
                        Direct Asset Ready
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-cyan-500/20">
                    <span className="text-[11px] font-mono-tabular text-slate-300">
                      {item.sizeMb} MB · v{item.version}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQueueDownload(item, item.formats[0] ?? 'PKG')}
                      className="nexus-btn-blue rounded-md px-3 py-1 text-[11px] font-bold text-white"
                    >
                      + Download {item.formats[0] ?? 'PKG'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {filteredTools.map((tool) => {
                const chosenVer = selectedVersions[tool.id] ?? tool.versions[0];
                const isSel = selectedTool.id === tool.id;
                const isInst = installedIds[`${tool.id}-${chosenVer}`];
                const liveAsset = matchingGithubRelease(tool.repoSlug);
                return (
                  <div
                    key={tool.id}
                    onClick={() => setSelectedToolId(tool.id)}
                    className={`nexus-card cursor-pointer rounded-xl p-3 flex flex-col justify-between gap-2 ${
                      isSel ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#020817]/85 border border-cyan-500/25">
                        <div className="scale-75"><NexusAppIcon iconKey={tool.iconKey} /></div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">{tool.name}</div>
                        <div className="text-[10px] font-mono-tabular text-cyan-300 truncate">{tool.repoSlug}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-300">
                          <span className="text-amber-300 font-bold">★ {tool.rating}</span>
                          <span>{tool.category}</span>
                          <span className="font-mono-tabular">{liveAsset ? `${liveAsset.sizeMb} MB` : `${tool.sizeMb} MB`}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-300 line-clamp-2">{tool.description}</p>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-cyan-500/20">
                      <select
                        value={chosenVer}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setSelectedVersions((prev) => ({ ...prev, [tool.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 rounded border border-cyan-500/40 bg-[#030b1f] px-2 py-1 text-[10px] font-mono-tabular text-white focus:outline-none"
                      >
                        {tool.versions.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedToolId(tool.id);
                          handleInstallTool(tool, chosenVer);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[10px] font-bold text-white shrink-0 ${
                          isInst ? 'nexus-btn-green' : 'nexus-btn-blue'
                        }`}
                      >
                        {isInst ? '✓ Queued' : liveAsset ? '+ Download' : '+ Build PKG'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="nexus-panel divide-y divide-cyan-500/20 rounded-xl">
              {filteredTools.map((tool) => {
                const chosenVer = selectedVersions[tool.id] ?? tool.versions[0];
                return (
                  <div
                    key={tool.id}
                    onClick={() => setSelectedToolId(tool.id)}
                    className="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer hover:bg-cyan-500/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="scale-75 shrink-0"><NexusAppIcon iconKey={tool.iconKey} /></div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{tool.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {tool.repoSlug} · {chosenVer} · {tool.sizeMb} MB
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInstallTool(tool, chosenVer);
                      }}
                      className="nexus-btn-blue rounded-md px-3 py-1 text-xs font-bold text-white shrink-0"
                    >
                      + Download
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: Emulators Zone + System Tools */}
        <aside className="space-y-3 xl:col-span-3">
          <div className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Gamepad2 className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Emulators Zone</h3>
            </div>
            <div className="space-y-1">
              {NEXUS_EMULATORS_ZONE.map((emu) => (
                <button
                  key={emu}
                  type="button"
                  onClick={() => setActiveTab('Emulators')}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs text-slate-200 hover:bg-cyan-500/15 hover:text-white"
                >
                  <span>{emu}</span>
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                </button>
              ))}
            </div>
          </div>

          <div className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Wrench className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">System Tools</h3>
            </div>
            <div className="space-y-1">
              {NEXUS_SYSTEM_TOOLS_LIST.map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  onClick={() => onNavigateSection(tool.target)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs text-slate-200 hover:bg-cyan-500/15 hover:text-white"
                >
                  <span>{tool.label}</span>
                  <span className="text-[10px] text-cyan-300">Open ›</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM APP INFO + 4 ACTION BUTTONS BAR */}
      <div className="nexus-panel-bright flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-[240px] flex-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 shrink-0">
            <Info className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-300">
              {selectedTool.name} ({activeVersion}) · {selectedTool.repoSlug}
            </div>
            <div className="truncate text-xs text-slate-200">{selectedTool.description}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleInstallTool(selectedTool, activeVersion)}
            className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download / Build PKG</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(selectedTool.id)}
            className="nexus-btn-blue inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Star className={`h-3.5 w-3.5 ${favoriteSet.has(selectedTool.id) ? 'fill-amber-300 text-amber-300' : ''}`} />
            <span>{favoriteSet.has(selectedTool.id) ? 'Favorited' : 'Add to Favorites'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setAppStatusMsg(
                `${selectedTool.name} (${activeVersion}) · Repo: ${selectedTool.repoSlug} · Size: ${selectedTool.sizeMb} MB · Rating ★ ${selectedTool.rating}`
              )
            }
            className="nexus-btn-purple inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Info className="h-3.5 w-3.5" />
            <span>Details</span>
          </button>

          <button
            type="button"
            onClick={() => handleRunTool(selectedTool)}
            className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Run</span>
          </button>
        </div>
      </div>
    </div>
  );
}
