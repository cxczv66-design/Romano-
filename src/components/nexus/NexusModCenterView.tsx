import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Gamepad2,
  Play,
  Search,
  Sliders,
  Star,
  Wrench,
} from 'lucide-react';
import { MEGA_MODS_LIBRARY, type MegaModEntry } from '../../data/megaLibraries';
import type { NexusArtKey } from '../../data/nexusMockData';
import type { CatalogItem, ModPatch, PackageFormat } from '../../types/ps3';
import { ModderStudioView } from '../ModderStudioView';
import { NexusPosterArt } from './NexusArtwork';

interface NexusModCenterViewProps {
  items: CatalogItem[];
  selectedItemId: string;
  customMods: Record<string, ModPatch[]>;
  accentBtnClass: string;
  onSelectItem: (itemId: string) => void;
  onToggleMod: (itemId: string, modId: string) => void;
  onAddCustomMod: (itemId: string, mod: ModPatch) => void;
  onMountInstantPlay: (item: CatalogItem, format: PackageFormat) => void;
  onQueueDownload: (item: CatalogItem, format: PackageFormat) => void;
}

const MOD_TABS = [
  'All Mods',
  'Graphics',
  'Cars',
  'Characters',
  'Maps',
  'Top Rated',
  'PARAM.SFO & PKG Studio',
] as const;

type DisplayMod = {
  id: string;
  title: string;
  titleId: string;
  rating: number;
  category: string;
  sizeLabel: string;
  version: string;
  versions: string[];
  modType: string;
  description: string;
  artKey: NexusArtKey;
};

export function NexusModCenterView({
  items,
  selectedItemId,
  customMods,
  accentBtnClass,
  onSelectItem,
  onToggleMod,
  onAddCustomMod,
  onMountInstantPlay,
  onQueueDownload,
}: NexusModCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof MOD_TABS)[number]>('All Mods');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModId, setSelectedModId] = useState<string>(MEGA_MODS_LIBRARY[0].id);
  const [selectedVersions, setSelectedVersions] = useState<Record<string, string>>({});
  const [modsEnabled, setModsEnabled] = useState(true);
  const [modStatus, setModStatus] = useState<string | null>(null);

  const allDisplayMods = useMemo<DisplayMod[]>(() => {
    const mega: DisplayMod[] = MEGA_MODS_LIBRARY.map((m: MegaModEntry) => ({
      id: m.id,
      title: m.title,
      titleId: m.titleId,
      rating: m.rating,
      category: m.category,
      sizeLabel: m.sizeLabel,
      version: m.versions[0],
      versions: m.versions,
      modType: m.modType,
      description: m.description,
      artKey: m.artKey,
    }));

    const catalogPatches: DisplayMod[] = [];
    for (const item of items) {
      const patches = customMods[item.id] ?? item.defaultMods ?? [];
      for (const p of patches) {
        catalogPatches.push({
          id: `cat-${item.id}-${p.id}`,
          title: `${item.title} — ${p.label}`,
          titleId: item.titleId,
          rating: 4.8,
          category: p.type === 'CONFIG' ? 'Graphics' : 'Characters',
          sizeLabel: `${Math.max(1, Math.round(item.sizeMb / 10))} MB`,
          version: item.version || '01.00',
          versions: [item.version || '01.00'],
          modType: p.type,
          description: p.description,
          artKey: 'galaxy',
        });
      }
    }

    return [...mega, ...catalogPatches];
  }, [items, customMods]);

  const filteredMods = useMemo<DisplayMod[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allDisplayMods.filter((m) => {
      if (['Cars', 'Characters', 'Maps', 'Graphics'].includes(activeTab) && m.category !== activeTab) {
        return false;
      }
      if (q) {
        return (
          m.title.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.titleId.toLowerCase().includes(q) ||
          m.modType.toLowerCase().includes(q) ||
          m.versions.some((v) => v.toLowerCase().includes(q))
        );
      }
      return true;
    });

    if (activeTab === 'Top Rated') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [activeTab, searchQuery, allDisplayMods]);

  const selectedMod: DisplayMod =
    allDisplayMods.find((m) => m.id === selectedModId) ?? filteredMods[0] ?? allDisplayMods[0];
  const activeVersion = selectedVersions[selectedMod.id] ?? selectedMod.versions[0] ?? selectedMod.version;

  const totalCustomPatchCount = useMemo(
    () => Object.values(customMods).reduce((sum, list) => sum + list.length, 0),
    [customMods]
  );

  const enabledPatchCount = useMemo(() => {
    let enabled = 0;
    for (const item of items) {
      const patches = customMods[item.id] ?? item.defaultMods ?? [];
      enabled += patches.filter((p) => p.enabled).length;
    }
    return enabled;
  }, [items, customMods]);

  const modToCatalogItem = (mod: DisplayMod, ver: string): CatalogItem => ({
    id: mod.id,
    title: `${mod.title} (${ver})`,
    titleAr: mod.title,
    titleId: mod.titleId,
    category: 'homebrew-games',
    systemLabel: `PS3 MOD · ${mod.category}`,
    region: 'ALL',
    formats: ['PKG', 'ISO'],
    firmware: 'CFW & HEN',
    sizeMb: Math.round(parseFloat(mod.sizeLabel) * (mod.sizeLabel.includes('GB') ? 1024 : 1)) || 32,
    version: ver,
    streamable: true,
    coverAccent: '#a855f7',
    summaryAr: mod.description,
    sourceNote: `/dev_hdd0/game/${mod.titleId}/USRDIR/`,
    defaultMods: [
      { id: `${mod.id}-${ver}`, label: `${mod.title} (${ver})`, description: mod.description, type: 'SPRX', enabled: true },
    ],
  });

  const featuredMod = allDisplayMods[0];

  return (
    <div className="space-y-3">
      {/* Top Tabs + Search Mods */}
      <div className="nexus-panel flex flex-wrap items-center justify-between gap-2 rounded-xl p-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {MOD_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
                }`}
              >
                {tab === 'PARAM.SFO & PKG Studio' && <Sliders className="h-3.5 w-3.5 text-amber-300" />}
                <span>{tab}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-52">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-300" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Mods / Title ID..."
            className="w-full rounded-lg border border-cyan-500/35 bg-[#030b1f] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {modStatus && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {modStatus}
        </div>
      )}

      {activeTab === 'PARAM.SFO & PKG Studio' ? (
        <div className="nexus-panel rounded-xl p-4" dir="rtl">
          <ModderStudioView
            items={items}
            selectedItemId={selectedItemId}
            customMods={customMods}
            accentBtnClass={accentBtnClass}
            onSelectItem={onSelectItem}
            onToggleMod={onToggleMod}
            onAddCustomMod={onAddCustomMod}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            {/* MOD Grid */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:col-span-9 content-start">
              {filteredMods.map((mod) => {
                const isSel = selectedMod.id === mod.id;
                return (
                  <div
                    key={mod.id}
                    onClick={() => setSelectedModId(mod.id)}
                    className={`nexus-card cursor-pointer rounded-xl p-1.5 flex flex-col justify-between ${
                      isSel ? 'nexus-card-selected ring-2 ring-cyan-400/70' : ''
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-cyan-500/30">
                      <NexusPosterArt
                        artKey={mod.artKey}
                        showPs3Bar={false}
                        fallbackTitle={mod.title}
                        className="h-full w-full"
                      />
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-2 py-0.5 text-[9px] font-extrabold text-white shadow">
                        {mod.modType}
                      </span>
                      {mod.versions.length > 1 && (
                        <span className="absolute left-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono-tabular text-[9px] font-bold text-cyan-200 border border-cyan-400/40">
                          {mod.versions.length} Versions
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5 text-[11px]">
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-300 font-mono-tabular shrink-0">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {mod.rating}
                      </span>
                      <span className="truncate font-bold text-white">{mod.title}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Sidebar: Selected MOD Details + Version Selector */}
            <aside className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-3 space-y-2.5">
              <div className="space-y-2.5">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-cyan-400/50">
                  <NexusPosterArt
                    artKey={selectedMod.artKey}
                    showPs3Bar={false}
                    fallbackTitle={selectedMod.title}
                    className="h-full w-full"
                  />
                </div>

                <div>
                  <h3 className="font-display text-base font-extrabold text-white">{selectedMod.title}</h3>
                  <div className="mt-0.5 flex items-center justify-between text-xs">
                    <span className="font-mono-tabular text-[11px] text-amber-300 font-bold">
                      ★ {selectedMod.rating}/5
                    </span>
                    <span className="font-mono-tabular text-[11px] text-cyan-300">{selectedMod.titleId}</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{selectedMod.description}</p>

                <div className="space-y-1.5 rounded-lg border border-cyan-500/25 bg-[#030b22]/80 p-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Category</span>
                    <span className="font-semibold text-white">: {selectedMod.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Size</span>
                    <span className="font-mono-tabular font-semibold text-white">: {selectedMod.sizeLabel}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Version</span>
                    {selectedMod.versions.length > 1 ? (
                      <select
                        value={activeVersion}
                        onChange={(e) =>
                          setSelectedVersions((prev) => ({ ...prev, [selectedMod.id]: e.target.value }))
                        }
                        className="rounded border border-cyan-500/45 bg-[#061840] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-cyan-200 focus:outline-none"
                      >
                        {selectedMod.versions.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-mono-tabular font-semibold text-white">: {activeVersion}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Format</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                      : <CheckCircle2 className="h-3.5 w-3.5" /> PS3 ({selectedMod.modType})
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onQueueDownload(modToCatalogItem(selectedMod, activeVersion), 'PKG');
                      setModStatus(`Built real PKG mod package for ${selectedMod.title} (${activeVersion}).`);
                    }}
                    className="nexus-btn-blue inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PKG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModsEnabled(true);
                      onQueueDownload(modToCatalogItem(selectedMod, activeVersion), 'ISO');
                      setModStatus(`Packaged ZIP manifest for ${selectedMod.title} (${activeVersion})!`);
                    }}
                    className="nexus-btn-green inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold text-white"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Export ZIP</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onMountInstantPlay(modToCatalogItem(selectedMod, activeVersion), 'ISO')}
                  className="nexus-btn-purple flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Test &amp; Launch Stage</span>
                </button>
              </div>
            </aside>
          </div>

          {/* Bottom 4-Panel Strip with Real Computed Stats */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            <div className="nexus-panel rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Gamepad2 className="h-4 w-4 text-violet-400" />
                <span>Mod Categories</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-200">
                {[
                  { label: 'Graphics Mods', tab: 'Graphics' as const },
                  { label: 'All Mod Packs', tab: 'All Mods' as const },
                  { label: 'Car Mods', tab: 'Cars' as const },
                  { label: 'Top Rated', tab: 'Top Rated' as const },
                  { label: 'Character Mods', tab: 'Characters' as const },
                  { label: 'Map Mods', tab: 'Maps' as const },
                ].map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      setActiveTab(c.tab);
                      setModStatus(`Showing ${c.label}`);
                    }}
                    className="text-left hover:text-cyan-300 truncate"
                  >
                    ▸ {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="nexus-panel rounded-xl p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Wrench className="h-4 w-4 text-cyan-300" />
                <span>Mod Tools</span>
              </div>
              <div className="space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setModsEnabled(true);
                    setModStatus('SPRX & EBOOT patches marked active in workspace.');
                  }}
                  className={`flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left ${modsEnabled ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}
                >
                  <span>✔</span>
                  <span>Enable Patches</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModsEnabled(false);
                    setModStatus('Patches temporarily bypassed in workspace.');
                  }}
                  className="flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left text-rose-300 hover:bg-white/5"
                >
                  <span>✖</span>
                  <span>Disable Patches</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('PARAM.SFO & PKG Studio')}
                  className="flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left text-cyan-300 hover:bg-white/5 font-semibold"
                >
                  <span>⚙</span>
                  <span>PARAM.SFO Binary Editor &amp; PKG Inspector</span>
                </button>
              </div>
            </div>

            <div className="nexus-panel rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Star className="h-4 w-4 text-cyan-400" />
                <span>Real Mod Index Stats</span>
              </div>
              <div className="space-y-1 text-xs font-mono-tabular">
                <div className="flex justify-between">
                  <span className="text-slate-300">Indexed Mods</span>
                  <span className="font-bold text-white">: {allDisplayMods.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Enabled Patches</span>
                  <span className="font-bold text-cyan-300">: {enabledPatchCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Custom User Mods</span>
                  <span className="font-bold text-emerald-300">: {totalCustomPatchCount}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('PARAM.SFO & PKG Studio')}
                className="nexus-btn-blue w-full rounded-lg py-1 text-xs font-bold text-white"
              >
                Open PARAM.SFO Studio »
              </button>
            </div>

            {featuredMod && (
              <div className="nexus-panel-bright rounded-xl p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-14 w-16 overflow-hidden rounded-lg border border-cyan-400/40 shrink-0">
                    <NexusPosterArt artKey={featuredMod.artKey} showPs3Bar={false} fallbackTitle={featuredMod.title} className="h-full w-full" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-amber-300 uppercase">★ Top Indexed Mod</div>
                    <div className="truncate text-xs font-extrabold text-white">{featuredMod.title}</div>
                    <div className="text-[11px] font-bold text-amber-300">★ {featuredMod.rating}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onQueueDownload(modToCatalogItem(featuredMod, featuredMod.version), 'PKG');
                    setModStatus(`Queued ${featuredMod.title} (.PKG)!`);
                  }}
                  className="nexus-btn-purple rounded-lg px-3 py-1.5 text-xs font-bold text-white shrink-0"
                >
                  ▶ Build
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
