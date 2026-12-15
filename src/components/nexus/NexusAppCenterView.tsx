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
  NEXUS_APPS_MOCK,
  NEXUS_EMULATORS_ZONE,
  NEXUS_SYSTEM_TOOLS_LIST,
  type NexusAppMock,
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

const APP_TABS = ['All Apps', 'Emulators', 'Tools', 'Multimedia', 'Utilities', 'Tools & Versions', 'PS3 Apps'] as const;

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
  const [activeTab, setActiveTab] = useState<(typeof APP_TABS)[number]>('All Apps');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'popularity' | 'name' | 'size'>('popularity');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedApp, setSelectedApp] = useState<NexusAppMock>(NEXUS_APPS_MOCK[0]);
  const [selectedMegaVersions, setSelectedMegaVersions] = useState<Record<string, string>>({});
  const [installedIds, setInstalledIds] = useState<Record<string, boolean>>({});
  const [appStatusMsg, setAppStatusMsg] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const toCatalogItem = (app: NexusAppMock, chosenVersion = '01.00'): CatalogItem => ({
    id: app.id,
    title: chosenVersion !== '01.00' ? `${app.name} (${chosenVersion})` : app.name,
    titleAr: app.name,
    titleId: app.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 9).padEnd(9, '0'),
    category: app.category === 'Emulators' ? 'retro' : 'apps',
    systemLabel: app.category,
    region: 'ALL',
    formats: ['PKG'],
    firmware: 'CFW & HEN',
    sizeMb: app.sizeMb,
    version: chosenVersion,
    streamable: app.category === 'Emulators',
    coverAccent: '#00a8ff',
    summaryAr: app.description,
    sourceNote: `/packages/${app.name.replace(/\s+/g, '_')}_${chosenVersion.replace(/\s+/g, '')}.pkg`,
    arcadeGameId: 'breaker',
    defaultMods: [],
  });

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = NEXUS_APPS_MOCK.filter((app) => {
      if (
        activeTab !== 'All Apps' &&
        activeTab !== 'PS3 Apps' &&
        activeTab !== 'Tools & Versions' &&
        app.category !== activeTab
      ) {
        return false;
      }
      if (q && !app.name.toLowerCase().includes(q) && !app.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'size') return [...list].sort((a, b) => b.sizeMb - a.sizeMb);
    return list;
  }, [activeTab, search, sortBy]);

  const filteredMegaTools = useMemo<MegaAppToolEntry[]>(() => {
    const q = search.trim().toLowerCase();
    const list = MEGA_APPS_AND_TOOLS_LIBRARY.filter((tool) => {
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
  }, [search, sortBy]);

  const handleInstallApp = (app: NexusAppMock, chosenVersion?: string) => {
    setInstalledIds((prev) => ({ ...prev, [app.id]: true }));
    onQueueDownload(toCatalogItem(app, chosenVersion), 'PKG');
    setAppStatusMsg(
      `Building & installing ${app.name}${chosenVersion ? ` ${chosenVersion}` : ''} (.PKG) to Download Manager!`
    );
  };

  const handleRunApp = (app: NexusAppMock) => {
    if (app.targetSection) {
      onNavigateSection(app.targetSection);
      return;
    }
    onMountInstantPlay(toCatalogItem(app), 'PKG');
  };

  const handleSyncGithub = async () => {
    if (!onSyncMegaGithub) return;
    setAppStatusMsg('Syncing live GitHub releases (webMAN MOD, Apollo, IRISMAN, PKGi, RetroArch)...');
    const res = await onSyncMegaGithub();
    setAppStatusMsg(res.message);
    if (res.ok && res.count > 0) {
      setActiveTab('PS3 Apps');
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* MAIN APP CENTER AREA */}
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
                  {tab === 'All Apps' && <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />}
                  <span>{tab}</span>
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
                placeholder="Search for an app, tool, or version..."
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

          {/* Tools & All Versions Mega Library OR PS3 Live/Project Apps OR Exact 5x3 App Center Grid */}
          {activeTab === 'Tools & Versions' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {filteredMegaTools.map((tool) => {
                const chosenVer = selectedMegaVersions[tool.id] ?? tool.versions[0];
                const isSel = selectedApp.id === tool.id;
                const isInst = installedIds[`${tool.id}-${chosenVer}`];
                const toolAsMock: NexusAppMock = {
                  id: tool.id,
                  name: `${tool.name} (${chosenVer})`,
                  category: tool.category,
                  rating: tool.rating,
                  sizeMb: tool.sizeMb,
                  iconKey: tool.iconKey,
                  description: `${tool.description} [GitHub: ${tool.repoSlug}]`,
                };
                return (
                  <div
                    key={tool.id}
                    onClick={() => setSelectedApp(toolAsMock)}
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
                          <span className="font-mono-tabular">{tool.sizeMb} MB</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-300 line-clamp-2">{tool.description}</p>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-cyan-500/20">
                      <select
                        value={chosenVer}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setSelectedMegaVersions((prev) => ({ ...prev, [tool.id]: e.target.value }))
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
                          setSelectedApp(toolAsMock);
                          setInstalledIds((prev) => ({ ...prev, [`${tool.id}-${chosenVer}`]: true }));
                          handleInstallApp(toolAsMock, chosenVer);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[10px] font-bold text-white shrink-0 ${
                          isInst ? 'nexus-btn-green' : 'nexus-btn-blue'
                        }`}
                      >
                        {isInst ? '✓ Ready' : '+ Install'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeTab === 'PS3 Apps' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {projectApps
                .filter((item) => {
                  const q = search.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.title.toLowerCase().includes(q) ||
                    item.titleId.toLowerCase().includes(q) ||
                    item.summaryAr.toLowerCase().includes(q)
                  );
                })
                .map((item) => (
                  <div key={item.id} className="nexus-card rounded-xl p-3 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white truncate">{item.title}</span>
                        <span className="font-mono-tabular text-[10px] text-cyan-300">{item.titleId}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-2">{item.summaryAr}</p>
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
                        + Install PKG
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
              {filteredApps.map((app) => {
                const isSel = selectedApp.id === app.id;
                const isInst = installedIds[app.id];
                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className={`nexus-card cursor-pointer rounded-xl p-2 flex flex-col justify-between ${
                      isSel ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                    }`}
                  >
                    <div className="text-center text-xs font-bold text-white truncate mb-1">
                      {app.name}
                    </div>
                    <div className="flex h-16 items-center justify-center rounded-lg bg-[#020817]/75 border border-cyan-500/20">
                      <NexusAppIcon iconKey={app.iconKey} />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1 text-[10px]">
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-300 font-mono-tabular">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {app.rating}
                      </span>
                      <span className="text-slate-300 font-mono-tabular">{app.sizeMb} MB</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedApp(app);
                          handleInstallApp(app);
                        }}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold text-white ${
                          isInst ? 'nexus-btn-green' : 'nexus-btn-blue'
                        }`}
                      >
                        {isInst ? '✓ Ready' : '+ Install'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="nexus-panel divide-y divide-cyan-500/20 rounded-xl">
              {filteredApps.map((app) => (
                <div
                  key={app.id}
                  onClick={() => setSelectedApp(app)}
                  className="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer hover:bg-cyan-500/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="scale-75"><NexusAppIcon iconKey={app.iconKey} /></div>
                    <div>
                      <div className="text-xs font-bold text-white">{app.name}</div>
                      <div className="text-[11px] text-slate-400">{app.category} · {app.sizeMb} MB</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInstallApp(app);
                    }}
                    className="nexus-btn-blue rounded-md px-3 py-1 text-xs font-bold text-white"
                  >
                    + Install
                  </button>
                </div>
              ))}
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
                  onClick={() => onNavigateSection('library')}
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

      {/* BOTTOM APP INFO + 4 ACTION BUTTONS BAR matching Screenshot 1 */}
      <div className="nexus-panel-bright flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-[240px] flex-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 shrink-0">
            <Info className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-300">App Info:</div>
            <div className="truncate text-xs text-slate-200">{selectedApp.description}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleInstallApp(selectedApp)}
            className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(selectedApp.id)}
            className="nexus-btn-blue inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Star className={`h-3.5 w-3.5 ${favoriteSet.has(selectedApp.id) ? 'fill-amber-300 text-amber-300' : ''}`} />
            <span>{favoriteSet.has(selectedApp.id) ? 'Favorited' : 'Add to Favorites'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAppStatusMsg(`${selectedApp.name} · ${selectedApp.category} · ${selectedApp.sizeMb} MB · Rating ★ ${selectedApp.rating}`)}
            className="nexus-btn-purple inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Info className="h-3.5 w-3.5" />
            <span>Details</span>
          </button>

          <button
            type="button"
            onClick={() => handleRunApp(selectedApp)}
            className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Run</span>
          </button>
        </div>

        <div className="hidden items-center gap-2 border-l border-cyan-500/30 pl-3 2xl:flex">
          <div className="text-right">
            <div className="font-display text-sm font-black text-white">NEXUS</div>
            <div className="text-[10px] italic text-amber-300">Your Ultimate Console</div>
          </div>
        </div>
      </div>
    </div>
  );
}
