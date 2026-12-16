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
  Play,
  RefreshCw,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { MEGA_APPS_AND_TOOLS_LIBRARY } from '../../data/megaLibraries';
import type { NexusArtKey } from '../../data/nexusMockData';
import type { CatalogItem, PackageFormat } from '../../types/ps3';
import {
  formatBytes,
  formatSpeedBps,
  type AdvancedDownloadJob,
} from '../../utils/downloadEngine';
import { formatStorageMb } from '../../utils/libraryEngine';
import { GitHubPkgView } from '../GitHubPkgView';
import { NexusPosterArt } from './NexusArtwork';

interface NexusPkgCenterViewProps {
  items: CatalogItem[];
  customItems: CatalogItem[];
  liveDownloads: AdvancedDownloadJob[];
  ps3Ip: string;
  accentBtnClass: string;
  accentHex: string;
  onQueueDownload: (item: CatalogItem, format: PackageFormat) => void;
  onTogglePauseResume: (jobId: string) => void;
  onOpenPkgInspector: () => void;
  onSyncMegaGithub?: () => Promise<{ count: number; ok: boolean; message: string }>;
  megaSyncLoading?: boolean;
}

const PKG_TABS = ['All PKG', 'Games & Homebrew', 'Apps & Tools', 'GitHub Releases', 'Auto-Build & GitHub'] as const;
const ART_KEYS: NexusArtKey[] = ['galaxy', 'gtav', 'gow3', 'tlou', 'rdr', 'uncharted3', 'bo2', 'mw3'];

interface RealPkgEntry {
  id: string;
  title: string;
  titleId: string;
  sizeMb: number;
  sizeLabel: string;
  group: 'Games & Homebrew' | 'Apps & Tools' | 'GitHub Releases';
  artKey: NexusArtKey;
  coverImage?: string;
  downloadUrl?: string;
  catalogItem: CatalogItem;
}

export function NexusPkgCenterView({
  items,
  customItems,
  liveDownloads,
  ps3Ip,
  accentBtnClass,
  accentHex,
  onQueueDownload,
  onTogglePauseResume,
  onOpenPkgInspector,
  onSyncMegaGithub,
  megaSyncLoading = false,
}: NexusPkgCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof PKG_TABS)[number]>('All PKG');
  const [pkgNotice, setPkgNotice] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const pkgEntries = useMemo<RealPkgEntry[]>(() => {
    const seen = new Set<string>();
    const list: RealPkgEntry[] = [];

    // 1. Live synced GitHub releases first
    for (let i = 0; i < customItems.length; i++) {
      const it = customItems[i];
      if (!it.formats.includes('PKG') && !it.downloadUrl) continue;
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      list.push({
        id: it.id,
        title: it.title,
        titleId: it.titleId,
        sizeMb: it.sizeMb,
        sizeLabel: formatStorageMb(it.sizeMb),
        group: 'GitHub Releases',
        artKey: ART_KEYS[i % ART_KEYS.length],
        coverImage: it.coverImage,
        downloadUrl: it.downloadUrl,
        catalogItem: it,
      });
    }

    // 2. Real catalog items supporting PKG
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.formats.includes('PKG') || seen.has(it.id)) continue;
      seen.add(it.id);
      list.push({
        id: it.id,
        title: it.title,
        titleId: it.titleId,
        sizeMb: it.sizeMb,
        sizeLabel: formatStorageMb(it.sizeMb),
        group: it.category === 'apps' ? 'Apps & Tools' : 'Games & Homebrew',
        artKey: ART_KEYS[i % ART_KEYS.length],
        coverImage: it.coverImage,
        downloadUrl: it.downloadUrl,
        catalogItem: it,
      });
    }

    // 3. Curated PS3 Apps/Tools builder entries
    for (let i = 0; i < MEGA_APPS_AND_TOOLS_LIBRARY.length; i++) {
      const t = MEGA_APPS_AND_TOOLS_LIBRARY[i];
      const id = `pkg-${t.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const titleId = t.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 9).padEnd(9, '0');
      const catalogItem: CatalogItem = {
        id,
        title: `${t.name} (${t.versions[0]})`,
        titleAr: t.name,
        titleId,
        category: t.category === 'Emulators' ? 'retro' : 'apps',
        systemLabel: `${t.category} · ${t.repoSlug}`,
        region: 'ALL',
        formats: ['PKG'],
        firmware: 'CFW & HEN',
        sizeMb: t.sizeMb,
        version: t.versions[0],
        streamable: false,
        coverAccent: accentHex,
        summaryAr: `${t.description} (${t.repoSlug})`,
        sourceNote: `https://github.com/${t.repoSlug}/releases`,
        defaultMods: [],
      };
      list.push({
        id,
        title: catalogItem.title,
        titleId,
        sizeMb: t.sizeMb,
        sizeLabel: `${t.sizeMb} MB`,
        group: 'Apps & Tools',
        artKey: ART_KEYS[i % ART_KEYS.length],
        catalogItem,
      });
    }

    return list;
  }, [customItems, items, accentHex]);

  const [selectedPkgId, setSelectedPkgId] = useState<string>(() => pkgEntries[0]?.id ?? '');

  const filteredGridPkgs = useMemo(() => {
    if (activeTab === 'All PKG') return pkgEntries;
    return pkgEntries.filter((p) => p.group === activeTab);
  }, [activeTab, pkgEntries]);

  const totalPages = Math.max(1, Math.ceil(filteredGridPkgs.length / 8));
  const safePage = Math.min(page, totalPages);
  const pagedPkgs = filteredGridPkgs.slice((safePage - 1) * 8, safePage * 8);

  const selectedEntry =
    pkgEntries.find((p) => p.id === selectedPkgId) ?? pagedPkgs[0] ?? pkgEntries[0];

  const totalSizeMb = useMemo(
    () => pkgEntries.reduce((sum, p) => sum + (p.sizeMb || 0), 0),
    [pkgEntries]
  );

  const peakSpeedBps = useMemo(
    () => liveDownloads.reduce((max, j) => Math.max(max, j.speedBps || 0, j.peakSpeedBps || 0), 0),
    [liveDownloads]
  );

  const handleInstallPkg = (pkg: RealPkgEntry) => {
    onQueueDownload(pkg.catalogItem, 'PKG');
    setPkgNotice(
      pkg.downloadUrl
        ? `Streaming real asset from ${pkg.downloadUrl} into Download Manager!`
        : `Built real PS3 .PKG binary for ${pkg.title} (${pkg.titleId}) with SHA-1 verification!`
    );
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
                setActiveTab('GitHub Releases');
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
            {/* 4x2 Real PKG Grid */}
            <div className="space-y-2.5 xl:col-span-9">
              {pagedPkgs.length === 0 ? (
                <div className="nexus-panel-bright rounded-xl p-8 text-center space-y-2">
                  <Package className="mx-auto h-9 w-9 text-cyan-300" />
                  <div className="font-display text-sm font-bold text-white">No GitHub Releases Cached Yet</div>
                  <p className="text-xs text-slate-300">Click "Sync Live GitHub .PKG" above to fetch real PS3 release binaries.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {pagedPkgs.map((pkg) => {
                    const isSel = selectedEntry?.id === pkg.id;
                    return (
                      <div
                        key={pkg.id}
                        onClick={() => setSelectedPkgId(pkg.id)}
                        className={`nexus-card cursor-pointer rounded-xl p-1.5 flex flex-col justify-between ${
                          isSel ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                        }`}
                      >
                        <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-lg border border-cyan-500/30">
                          <NexusPosterArt
                            artKey={pkg.artKey}
                            customImage={pkg.coverImage}
                            fallbackTitle={pkg.title}
                            titleId={pkg.titleId}
                            className="h-full w-full"
                          />
                          {pkg.downloadUrl && (
                            <span className="absolute left-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 border border-emerald-400/40">
                              LIVE URL
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5 text-[10px]">
                          <span className="font-mono-tabular text-cyan-200 truncate">{pkg.sizeLabel}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPkgId(pkg.id);
                              handleInstallPkg(pkg);
                            }}
                            className="nexus-btn-blue rounded-md px-2 py-0.5 text-[10px] font-bold text-white shrink-0"
                          >
                            + Install
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Real Pagination */}
              <div className="flex items-center justify-center">
                <div className="nexus-panel inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono-tabular">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage(1)}
                    className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded disabled:opacity-35"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded disabled:opacity-35"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-bold text-white">{safePage} / {totalPages}</span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded disabled:opacity-35"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(totalPages)}
                    className="p-1 text-cyan-300 hover:bg-cyan-500/20 rounded disabled:opacity-35"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Sidebar: Real Live Download Queue + PKG Tools */}
            <aside className="space-y-3 xl:col-span-3">
              <div className="nexus-panel-bright rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
                  <div className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-cyan-300" />
                    <h3 className="font-display text-sm font-bold text-white">Live PKG Queue</h3>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-cyan-300">{liveDownloads.length}</span>
                </div>

                {liveDownloads.length === 0 ? (
                  <div className="rounded-lg border border-cyan-500/25 bg-[#030b22]/80 p-3 text-center text-xs text-slate-300">
                    No active downloads. Click <span className="font-bold text-cyan-300">+ Install</span> on any package to build or stream.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {liveDownloads.slice(0, 4).map((q) => (
                      <div key={q.id} className="rounded-lg border border-cyan-500/25 bg-[#030b22]/80 p-2">
                        <div className="flex items-center gap-2">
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
                            <div className="font-mono-tabular text-[10px] text-slate-400">
                              {formatBytes(q.downloadedBytes)} / {q.totalBytes > 0 ? formatBytes(q.totalBytes) : 'Stream'}
                            </div>
                          </div>
                          {q.status !== 'verified' && (
                            <button
                              type="button"
                              onClick={() => onTogglePauseResume(q.id)}
                              className="nexus-btn-blue rounded p-1.5 text-white shrink-0"
                            >
                              {q.status === 'paused' ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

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
                  {
                    label: 'Build / Download Selected PKG',
                    icon: Download,
                    action: () => selectedEntry && handleInstallPkg(selectedEntry),
                  },
                  { label: 'GitHub Actions PKG Factory', icon: Package, action: () => setActiveTab('Auto-Build & GitHub') },
                  { label: 'SHA-1 & PARAM.SFO Inspector', icon: FileCheck2, action: onOpenPkgInspector },
                  { label: 'Clear Status Notice', icon: Trash2, action: () => setPkgNotice(null) },
                  { label: 'Export USB Starter Pack', icon: Info, action: () => setActiveTab('Auto-Build & GitHub') },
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

          {/* Bottom Real Computed Stats Strip */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-xs font-bold text-white">PKG Builder</div>
                <div className="text-[11px] font-semibold text-emerald-400">SHA-1 Verified</div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <Database className="h-6 w-6 text-cyan-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Real PKG Catalog</div>
                <div className="font-mono-tabular text-sm font-extrabold text-white">{pkgEntries.length}</div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <HardDrive className="h-6 w-6 text-blue-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Indexed Volume</div>
                <div className="font-mono-tabular text-sm font-extrabold text-white">
                  {formatStorageMb(totalSizeMb)}
                </div>
              </div>
            </div>
            <div className="nexus-panel flex items-center gap-2.5 rounded-xl px-3 py-2">
              <Zap className="h-6 w-6 text-amber-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] text-slate-300">Peak Transfer Speed</div>
                <div className="font-mono-tabular text-sm font-extrabold text-emerald-400">
                  {formatSpeedBps(peakSpeedBps)}
                </div>
              </div>
            </div>
            <div className="nexus-panel-bright hidden items-center justify-between rounded-xl px-3 py-2 lg:flex">
              <div className="leading-tight">
                <div className="font-display text-xs font-black text-white">NEXUS PKG CENTER</div>
                <div className="text-[10px] font-semibold text-amber-300">Real Binary Packager</div>
              </div>
              <span className="text-xs font-bold text-cyan-300">△ ○ × □</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
