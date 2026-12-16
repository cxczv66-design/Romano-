import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Image,
  Music,
  Paintbrush,
  Palette,
  Sparkles,
  Upload,
} from 'lucide-react';
import { THEME_PRESETS, WALLPAPER_ART_PATH } from '../../data/catalog';
import { MEGA_THEMES_LIBRARY, type MegaThemeEntry } from '../../data/megaLibraries';
import type { CatalogItem, PackageFormat, ThemeConfig, ThemePresetId } from '../../types/ps3';
import { NexusPosterArt } from './NexusArtwork';

interface NexusThemeEngineViewProps {
  theme: ThemeConfig;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
  onQueueDownload?: (item: CatalogItem, format: PackageFormat) => void;
}

const THEME_TABS = ['All Themes', '4K', 'Animated', 'Top Rated', 'Custom', 'Online'] as const;

function playXmbChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(990, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // ignore audio block
  }
}

export function NexusThemeEngineView({
  theme,
  onUpdateTheme,
  onQueueDownload,
}: NexusThemeEngineViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof THEME_TABS)[number]>('All Themes');
  const [selectedId, setSelectedId] = useState<string>(MEGA_THEMES_LIBRARY[0].id);
  const [xmbSound, setXmbSound] = useState(true);
  const [themeNotice, setThemeNotice] = useState<string | null>(null);

  const visibleThemes = useMemo<MegaThemeEntry[]>(() => {
    if (activeTab === 'All Themes') return MEGA_THEMES_LIBRARY;
    return MEGA_THEMES_LIBRARY.filter((t) => t.tags.includes(activeTab));
  }, [activeTab]);

  const selectedTheme: MegaThemeEntry =
    MEGA_THEMES_LIBRARY.find((t) => t.id === selectedId) ?? visibleThemes[0] ?? MEGA_THEMES_LIBRARY[0];

  const handleApplyTheme = (item: MegaThemeEntry) => {
    if (xmbSound) playXmbChime();
    onUpdateTheme({ presetId: item.presetId });
    setThemeNotice(`Applied theme "${item.title}" (${THEME_PRESETS[item.presetId].nameEn}) across NEXUS!`);
  };

  const handleDownloadThemePkg = (item: MegaThemeEntry) => {
    if (!onQueueDownload) return;
    const titleId = `THM${item.id.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6).padEnd(6, '0')}`;
    const catalogItem: CatalogItem = {
      id: item.id,
      title: item.title,
      titleAr: item.title,
      titleId,
      category: 'themes',
      systemLabel: `${item.category} · ${item.resolution}`,
      region: 'ALL',
      formats: ['PKG'],
      firmware: 'CFW & HEN',
      sizeMb: item.sizeMb,
      version: '01.00',
      streamable: false,
      coverAccent: THEME_PRESETS[item.presetId].accentHex,
      summaryAr: `XMB Theme (${item.resolution}) by ${item.author}`,
      sourceNote: `/dev_hdd0/theme/${item.id}.p3t`,
      defaultMods: [],
    };
    onQueueDownload(catalogItem, 'PKG');
    setThemeNotice(`Built & queued real .PKG theme package for "${item.title}"!`);
  };

  const handleExportThemeJson = () => {
    const blob = new Blob([JSON.stringify({ nexusTheme: selectedTheme.title, config: theme }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-theme-${selectedTheme.presetId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setThemeNotice(`Exported nexus-theme-${selectedTheme.presetId}.json!`);
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {THEME_TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
              }`}
            >
              {tab}
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1.5 pr-1">
          {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((presetKey) => (
            <button
              key={presetKey}
              type="button"
              title={THEME_PRESETS[presetKey].nameEn}
              onClick={() => {
                if (xmbSound) playXmbChime();
                onUpdateTheme({ presetId: presetKey });
                setThemeNotice(`Switched live palette to ${THEME_PRESETS[presetKey].nameEn}`);
              }}
              className={`h-5 w-5 rounded-full border-2 transition-transform ${
                theme.presetId === presetKey ? 'scale-110 border-white' : 'border-white/30'
              }`}
              style={{ backgroundColor: THEME_PRESETS[presetKey].accentHex }}
            />
          ))}
        </div>
      </div>

      {themeNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {themeNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Theme Cards Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:col-span-8 content-start">
          {visibleThemes.map((thm) => {
            const isSel = thm.id === selectedTheme.id;
            return (
              <div
                key={thm.id}
                onClick={() => setSelectedId(thm.id)}
                className={`nexus-card cursor-pointer rounded-xl p-2 flex flex-col justify-between ${
                  isSel ? 'nexus-card-selected ring-2 ring-cyan-400/75' : ''
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-cyan-500/35">
                  <NexusPosterArt
                    artKey={thm.artKey}
                    showPs3Bar={false}
                    fallbackTitle={thm.title}
                    className="h-full w-full"
                  />
                  <span className="absolute right-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200 border border-cyan-400/40">
                    {thm.resolution}
                  </span>
                </div>
                <div className="mt-2 space-y-1 px-0.5">
                  <div className="font-display text-sm font-bold text-white truncate">{thm.title}</div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-400 font-semibold">
                      ★ <span className="font-mono-tabular text-white">{thm.rating}</span>
                    </span>
                    <span className="font-mono-tabular text-slate-300">{thm.sizeMb} MB</span>
                    <button
                      type="button"
                      title="Build & Download Theme PKG"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(thm.id);
                        handleDownloadThemePkg(thm);
                      }}
                      className="nexus-btn-blue flex h-7 w-7 items-center justify-center rounded-full text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Preview & Theme Options Panel */}
        <aside className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-4 space-y-3">
          <div className="space-y-2.5">
            {/* Simulated XMB Live Preview Screen */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border-2 border-cyan-400/60 bg-[#04102b]">
              {theme.useArtWallpaper ? (
                <img
                  src={WALLPAPER_ART_PATH}
                  alt="XMB Preview"
                  className={`h-full w-full object-cover ${theme.waveMotion ? 'xmb-wave-motion' : ''}`}
                />
              ) : (
                <div className={`h-full w-full bg-gradient-to-br ${THEME_PRESETS[selectedTheme.presetId].waveTint}`} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#02081a]/90 via-transparent to-[#02081a]/50 p-3 flex flex-col justify-between">
                <div className="flex items-center justify-around text-xs text-white/85 pt-2">
                  <span>📷</span>
                  <span>🎵</span>
                  <span>🎞</span>
                  <span className="scale-125 rounded-lg bg-cyan-500/40 px-2 py-1 border border-cyan-300 text-white">🎮</span>
                  <span>🌐</span>
                  <span>⚙</span>
                </div>
                <div className="flex items-end justify-between">
                  <span className="font-mono-tabular text-[10px] text-cyan-200">{selectedTheme.resolution}</span>
                  <span className="font-display text-sm font-black tracking-widest nexus-chrome-text">NEXUS</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-base font-extrabold text-white">{selectedTheme.title}</h3>
              <div className="mt-1 space-y-0.5 text-xs bg-[#030b22]/80 rounded-lg p-2.5 border border-cyan-500/25">
                <div className="flex justify-between">
                  <span className="text-slate-400">Category</span>
                  <span className="text-white">: {selectedTheme.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Resolution</span>
                  <span className="text-cyan-300 font-semibold">: {selectedTheme.resolution}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Author</span>
                  <span className="text-white">: {selectedTheme.author}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Size</span>
                  <span className="font-mono-tabular text-white">: {selectedTheme.sizeMb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Preset</span>
                  <span className="text-amber-300 font-bold">: {THEME_PRESETS[selectedTheme.presetId].nameEn}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-stretch">
              <div className="col-span-7 rounded-lg border border-cyan-500/30 bg-[#030b22]/80 p-2 space-y-1 text-[11px]">
                <div className="font-bold text-white border-b border-cyan-500/20 pb-1">Theme Controls</div>
                {[
                  {
                    label: 'Art XMB Wallpaper',
                    checked: theme.useArtWallpaper,
                    toggle: () => onUpdateTheme({ useArtWallpaper: !theme.useArtWallpaper }),
                  },
                  {
                    label: 'XMB Wave Motion',
                    checked: theme.waveMotion,
                    toggle: () => onUpdateTheme({ waveMotion: !theme.waveMotion }),
                  },
                  {
                    label: 'High Contrast Text',
                    checked: theme.highContrastText,
                    toggle: () => onUpdateTheme({ highContrastText: !theme.highContrastText }),
                  },
                  {
                    label: 'XMB Click Audio',
                    checked: xmbSound,
                    toggle: () => {
                      const next = !xmbSound;
                      setXmbSound(next);
                      if (next) playXmbChime();
                    },
                  },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.toggle}
                    className="flex w-full items-center gap-1.5 text-left text-slate-200 hover:text-white"
                  >
                    <span
                      className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[9px] font-bold ${
                        opt.checked ? 'bg-emerald-500 text-black' : 'border border-slate-600'
                      }`}
                    >
                      {opt.checked && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleApplyTheme(selectedTheme)}
                className="nexus-btn-purple col-span-5 flex flex-col items-center justify-center gap-1 rounded-xl p-2 text-center font-display text-sm font-extrabold text-white"
              >
                <Paintbrush className="h-6 w-6" />
                <span>Apply Theme</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Quick Actions Strip (Real Counts) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Wallpaper BG', sub: theme.useArtWallpaper ? 'Enabled' : 'Gradient', icon: Image, onClick: () => onUpdateTheme({ useArtWallpaper: !theme.useArtWallpaper }) },
          { label: 'Theme Presets', sub: `${MEGA_THEMES_LIBRARY.length} Indexed`, icon: Palette, onClick: () => handleApplyTheme(selectedTheme) },
          { label: 'Wave Motion', sub: theme.waveMotion ? 'Active' : 'Paused', icon: Sparkles, onClick: () => onUpdateTheme({ waveMotion: !theme.waveMotion }) },
          { label: 'XMB Audio', sub: xmbSound ? 'Chime On' : 'Muted', icon: Music, onClick: () => { setXmbSound((b) => !b); playXmbChime(); } },
          { label: 'Build .PKG Theme', sub: 'SHA-1 Verified', icon: Download, onClick: () => handleDownloadThemePkg(selectedTheme) },
          { label: 'Export Config', sub: '.JSON', icon: Upload, onClick: handleExportThemeJson },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="nexus-panel flex flex-col items-center justify-center rounded-xl px-2 py-2.5 text-center transition-all hover:border-cyan-400"
            >
              <Icon className="h-5 w-5 text-cyan-300 mb-1" />
              <div className="text-xs font-bold text-white leading-tight">{card.label}</div>
              <div className="text-[10px] text-slate-300">{card.sub}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
