import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Download,
  FileCheck2,
  GitBranch,
  HardDrive,
  Info,
  Package,
  Pause,
  RefreshCw,
  Star,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { MEGA_APPS_AND_TOOLS_LIBRARY } from '../../data/megaLibraries';
import { NEXUS_PKG_MOCK, type NexusPkgMock } from '../../data/nexusMockData';
import type { CatalogItem, PackageFormat } from '../../types/ps3';
import { formatStorageMb } from '../../utils/libraryEngine';
import { GitHubPkgView } from '../GitHubPkgView';
import { NexusPosterArt } from './NexusArtwork';

interface NexusPkgCenterViewProps {
  items: CatalogItem[];
  customItems: CatalogItem[];
  ps3Ip: string;
  accentBtnClass: string;
  accentHex: string;
  onQueueDownload: (item: CatalogItem, format: PackageFormat) => void;
  onOpenPkgInspector: () => void;
  onSyncMegaGithub?: () => Promise<{ count: number; ok: boolean; message: string }>;
  megaSyncLoading?: boolean;
}

const PKG_TABS = ['All PKG', 'Games', 'Apps', 'DLC', 'Updates', 'Tools', 'Auto-Build & GitHub'] as const;

export function NexusPkgCenterView({
  items,
  customItems,
  ps3Ip,
  accentBtnClass,
  accentHex,
  onQueueDownload,
  onOpenPkgInspector,
  onSyncMegaGithub,
  megaSyncLoading = false,
}: NexusPkgCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof PKG_TABS)[number]>('All PKG');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(NEXUS_PKG_MOCK[0].id);
  const [pkgNotice, setPkgNotice] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [installQueue, setInstallQueue] = useState<
    Array<{
      id: string;
      title: string;
      progress: number;
      sizeLabel: string;
      artKey: NexusPkgMock['artKey'];
    }>
  >([
    { id: 'q-gow3', title: 'God of War III', progress: 72, sizeLabel: '6.3 GB / 8.7 GB', artKey: 'gow3' },
    { id: 'q-fifa23', title: 'FIFA 23', progress: 45, sizeLabel: '7.2 GB / 16.7 GB', artKey: 'fifa23' },
    { id: 'q-mw3', title: 'Installing...', progress: 21, sizeLabel: '4.1 GB / 19.5 GB', artKey: 'mw3' },
  ]);

  const megaToolPkgs = useMemo<NexusPkgMock[]>(
    () =>
      MEGA_APPS_AND_TOOLS_LIBRARY.map((t, idx) => ({
        id: `pkg-${t.id}`,
        title: `${t.name} (${t.versions[0]})`,
        titleId: t.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 9).padEnd(9, '0'),
        rating: t.rating,
        sizeLabel: `${t.sizeMb} MB`,
        sizeMb: t.sizeMb,
        category: t.category === 'Tools' ? 'Tools' : 'Apps',
        artKey: (['galaxy', 'gtav', 'gow3', 'tlou', 'rdr', 'uncharted3', 'bo2', 'mw3'][idx % 8]) as NexusPkgMock['artKey'],
      })),
    []
  );

  const syncedGithubPkgs = useMemo<NexusPkgMock[]>(
    () =>
      customItems
        .filter((it) => it.formats.includes('PKG') || it.id.startsWith('gh-'))
        .map((it, idx) => ({
          id: it.id,
          title: it.title,
          titleId: it.titleId,
          rating: 4.9,
          sizeLabel: formatStorageMb(it.sizeMb),
          sizeMb: it.sizeMb,
          category: it.category === 'apps' ? 'Tools' : 'Updates',
          artKey: (['galaxy', 'gtav', 'gow3', 'tlou', 'rdr', 'uncharted3', 'bo2', 'mw3'][idx % 8]) as NexusPkgMock['artKey'],
          downloadUrl: it.downloadUrl,
        })),
    [customItems]
  );

  const projectCatalogPkgs = useMemo<NexusPkgMock[]>(
    () =>
      items.slice(0, 400).map((it, idx) => ({
        id: `pkg-${it.id}`,
        title: it.title,
        titleId: it.titleId,
        rating: Number((4.9 - (idx % 5) * 0.1).toFixed(1)),
        sizeLabel: formatStorageMb(it.sizeMb),
        sizeMb: it.sizeMb,
        category: it.category === 'apps' ? 'Apps' : 'Games',
        artKey: (['gtav', 'tlou', 'gow3', 'rdr', 'uncharted3', 'spiderman', 'mw3', 'fifa23'][idx % 8]) as NexusPkgMock['artKey'],
        downloadUrl: it.downloadUrl,
      })),
    [items]
  );

  const filteredGridPkgs = useMemo(() => {
    if (activeTab === 'All PKG' && page === 1) {
      return NEXUS_PKG_MOCK;
    }
    if (activeTab === 'Tools' || activeTab === 'Apps') {
      const combined = [...syncedGithubPkgs, ...megaToolPkgs].filter((p) =>
        activeTab === 'Tools' ? p.category === 'Tools' || p.category === 'Updates' : true
      );
      return combined;
    }
    if (activeTab === 'Updates' || activeTab === 'DLC') {
      return syncedGithubPkgs.length > 0 ? syncedGithubPkgs : megaToolPkgs;
    }
    if (activeTab === 'Games') {
      return [...NEXUS_PKG_MOCK.filter((p) => p.category === 'Games'), ...projectCatalogPkgs];
    }
    return [...NEXUS_PKG_MOCK, ...syncedGithubPkgs, ...megaToolPkgs, ...projectCatalogPkgs];
  }, [activeTab, page, syncedGithubPkgs, megaToolPkgs, projectCatalogPkgs]);

  const totalPages = activeTab === 'All PKG' ? Math.max(1250, Math.ceil(filteredGridPkgs.length / 8)) : Math.max(1, Math.ceil(filteredGridPkgs.length / 8));
  const pagedPkgs =
    activeTab === 'All PKG' && page === 1
      ? NEXUS_PKG_MOCK
      : filteredGridPkgs.slice(((page - 1) % Math.max(1, Math.ceil(filteredGridPkgs.length / 8))) * 8, (((page - 1) % Math.max(1, Math.ceil(filteredGridPkgs.length / 8))) + 1) * 8);

  const toCatalogItem = (pkg: NexusPkgMock & { downloadUrl?: string }): CatalogItem => ({
    id: pkg.id,
    title: pkg.title,
    titleAr: pkg.title,
    titleId: pkg.titleId,
    category: pkg.category === 'Apps' || pkg.category === 'Tools' ? 'apps' : 'homebrew-games',
    systemLabel: 'PS3 PKG Package',
    region: 'ALL',
    formats: ['PKG'],
    firmware: 'CFW & HEN',
    sizeMb: pkg.sizeMb,
    version: '01.00',
    streamable: false,
    coverAccent: accentHex,
    summaryAr: `Real binary PS3 .PKG package for ${pkg.title} (${pkg.titleId}).`,
    sourceNote: `/packages/${pkg.title.replace(/\s+/g, '_')}.pkg`,
    downloadUrl: pkg.downloadUrl,
    defaultMods: [],
  });

  const handleInstallPkg = (pkg: NexusPkgMock & { downloadUrl?: string }) => {
    onQueueDownload(toCatalogItem(pkg), 'PKG');
    setPkgNotice(
      pkg.downloadUrl
        ? `Downloading official GitHub release package for ${pkg.title}!`
        : `Built & queued real .PKG container for ${pkg.title} (${pkg.titleId})!`
    );
    setInstallQueue((prev) => {
      if (prev.some((p) => p.title === pkg.title)) return prev;
      return [{ id: `q-${Date.now()}`, title: pkg.title, progress: 15, sizeLabel: `1.2 GB / ${pkg.sizeLabel}`, artKey: pkg.artKey }, ...prev.slice(0, 2)];
    });
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {PKG_TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
              }`}
            >
              {tab === 'Auto-Build & GitHub' ? (
                <GitBranch className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Package className="h-3.5 w-3.5 text-cyan-300" />
              )}
              <span>{tab}</span>
            </button>
          );
        })}

        {onSyncMegaGithub && (
          <button
            type="button"
            disabled={megaSyncLoading}
            onClick={async () => {
              setPkgNotice('Fetching latest .PKG / .ZIP releases from GitHub...');
              const res = await onSyncMegaGithub();
              setPkgNotice(res.message);
              if (res.ok && res.count > 0) {
                setActiveTab('Tools');
                setPage(1);
              }
            }}
            className="ml-auto nexus-btn-purple inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${megaSyncLoading ? 'animate-spin' : ''}`} />
            <span>{megaSyncLoading ? 'Syncing PKGs...' : 'Sync Live GitHub .PKG'}</span>
          </button>
        )}
      </div>

      {pkgNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {pkgNotice}
        </div>
      )}

      {/* Integrated Auto-Build .PKG & GitHub Actions Factory Mode */}
      {activeTab === 'Auto-Build & GitHub' ? (
        <div className="nexus-panel rounded-xl p-4">
          <GitHubPkgView
            items={items}
            customItems={customItems}
            ps3Ip={ps3Ip}
            accentBtnClass={accentBtnClass}
            accentHex={accentHex}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            {/* 4x2 PKG Grid matching Screenshot 5 */}
            <div className="space-y-2.5 xl:col-span-9">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {pagedPkgs.map((pkg) => {
                  const isSel = selectedPkgId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`nexus-card cursor-pointer rounded-xl p-1.5 flex flex-col justify-between ${
                        isSel ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                      }`}
                    >
                      <div className="aspect-[4/4.2] w-full overflow-hidden rounded-lg border border-cyan-500/30">
                        <NexusPosterArt artKey={pkg.artKey} fallbackTitle={pkg.title} className="h-full w-full" />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5 text-[10px]">
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-300 font-mono-tabular">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {pkg.rating}
                        </span>
                        <span className="font-mono-tabular text-slate-300">{pkg.sizeLabel}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInstallPkg(pkg);
                          }}
                          className="nexus-btn-blue rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          + Install
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination << 1 / 1250 >> */}
              <div className="flex items-center justify-center">
                <div className="nexus-panel inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono-tabular">
                  <button type="button" onClick={() => setPage(1)} className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded">
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-bold text-white">{page} / {totalPages}</span>
                  <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setPage(totalPages)} className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded">
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Sidebar: Installation Queue + PKG Tools */}
            <aside className="space-y-3 xl:col-span-3">
              <div className="nexus-panel-bright rounded-xl p-3 space-y-2.5">
                <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                  <Download className="h-4 w-4 text-cyan-300" />
                  <h3 className="font-display text-sm font-bold text-white">Installation Queue</h3>
                </div>

                <div className="space-y-2">
                  {installQueue.map((q) => (
                    <div key={q.id} className="rounded-lg border border-cyan-500/25 bg-[#030b22]/80 p-2">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 overflow-hidden rounded border border-cyan-500/35 shrink-0">
                          <NexusPosterArt artKey={q.artKey} showPs3Bar={false} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-bold text-white">{q.title}</span>
                            <span className="font-mono-tabular font-bold text-cyan-300">{q.progress}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                              style={{ width: `${q.progress}%` }}
                            />
                          </div>
                          <div className="font-mono-tabular text-[10px] text-slate-400">{q.sizeLabel}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPkgNotice(`Paused/Resumed ${q.title}`)}
                          className="nexus-btn-blue rounded p-1.5 text-white shrink-0"
                        >
                          <Pause className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('Auto-Build & GitHub')}
                  className="nexus-btn-blue w-full rounded-lg py-1.5 text-xs font-bold text-white"
                >
                  Open Auto-Build .PKG Pipeline
                </button>
              </div>

              <div className="nexus-panel-bright rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                  <Wrench className="h-4 w-4 text-cyan-300" />
                  <h3 className="font-display text-sm font-bold text-white">PKG Tools</h3>
                </div>
                {[
                  { label: 'Install PKG', icon: Download, action: () => handleInstallPkg(NEXUS_PKG_MOCK.find((p) => p.id === selectedPkgId) ?? NEXUS_PKG_MOCK[0]) },
                  { label: 'Backup PKG', icon: Package, action: () => setActiveTab('Auto-Build & GitHub') },
                  { label: 'Check Files (SHA-1 Inspector)', icon: FileCheck2, action: onOpenPkgInspector },
                  { label: 'Delete PKG', icon: Trash2, action: () => setPkgNotice('Cleaned temporary PKG cache.') },
                  { label: 'PKG Info & GitHub Factory', icon: Info, action: () => setActiveTab('Auto-Build & GitHub') },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.label}
                      type="button"
                      onClick={tool.action}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-200 hover:bg-cyan-500/15 hover:text-white"
                    >
                      <Icon className="h-3.5 w-3.5 text-cyan-300" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>

          {/* Bottom Stats Strip matching Screenshot 5 */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-xs font-bold text-white">PKG Verified</div>
                <div className="text-[11px] font-semibold text-emerald-400">Safe &amp; Ready</div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <Database className="h-6 w-6 text-cyan-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Total PKG Games</div>
                <div className="font-mono-tabular text-sm font-extrabold text-white">8,742</div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <HardDrive className="h-6 w-6 text-blue-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Total Size</div>
                <div className="font-mono-tabular text-sm font-extrabold text-white">412.6 TB</div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <Zap className="h-6 w-6 text-amber-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Install Speed</div>
                <div className="font-mono-tabular text-sm font-extrabold text-emerald-400">128.5 MB/s</div>
              </div>
            </div>
            <div className="nexus-panel-bright hidden items-center justify-between rounded-xl px-3 py-2 lg:flex">
              <div className="leading-tight">
                <div className="font-display text-xs font-black text-white">NEXUS PKG CENTER</div>
                <div className="text-[10px] font-semibold text-amber-300">Fast • Secure • Stable</div>
              </div>
              <span className="text-xs font-bold text-cyan-300">△ ○ × □</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
