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
import { MEGA_THEMES_LIBRARY } from '../../data/megaLibraries';
import { NEXUS_THEMES_MOCK, type NexusThemeMock } from '../../data/nexusMockData';
import type { ThemeConfig, ThemePresetId } from '../../types/ps3';
import { NexusPosterArt } from './NexusArtwork';

interface NexusThemeEngineViewProps {
  theme: ThemeConfig;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
}

const THEME_TABS = ['Popular', 'New', 'Top Rated', '4K', 'Animated', 'Custom', 'Online'] as const;

export function NexusThemeEngineView({ theme, onUpdateTheme }: NexusThemeEngineViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof THEME_TABS)[number]>('Popular');
  const [selectedId, setSelectedId] = useState<string>(NEXUS_THEMES_MOCK[0].id);
  const [bgMusic, setBgMusic] = useState(true);
  const [customColors, setCustomColors] = useState(true);
  const [themeNotice, setThemeNotice] = useState<string | null>(null);

  const allThemes = useMemo<NexusThemeMock[]>(
    () => [...NEXUS_THEMES_MOCK, ...MEGA_THEMES_LIBRARY],
    []
  );

  const visibleThemes = useMemo<NexusThemeMock[]>(() => {
    if (activeTab === 'Popular') {
      return NEXUS_THEMES_MOCK;
    }
    return MEGA_THEMES_LIBRARY.filter((t) => t.tags.includes(activeTab));
  }, [activeTab]);

  const selectedTheme: NexusThemeMock =
    allThemes.find((t) => t.id === selectedId) ?? visibleThemes[0] ?? NEXUS_THEMES_MOCK[0];

  const handleApplyTheme = (item: NexusThemeMock) => {
    onUpdateTheme({ presetId: item.presetId });
    setThemeNotice(`Applied theme "${item.title}" (${THEME_PRESETS[item.presetId].nameEn}) across NEXUS!`);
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
      {/* Top Tabs matching Screenshot 7 */}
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
        {/* 3x2+ Theme Cards Grid */}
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
                  {activeTab !== 'Popular' && (
                    <span className="absolute right-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200 border border-cyan-400/40">
                      {thm.resolution}
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1 px-0.5">
                  <div className="font-display text-sm font-bold text-white truncate">{thm.title}</div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-400 font-semibold">
                      ★★★★★ <span className="font-mono-tabular text-white">{thm.rating}</span>
                    </span>
                    <span className="font-mono-tabular text-slate-300">{thm.sizeMb} MB</span>
                    <button
                      type="button"
                      aria-label={`Apply ${thm.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(thm.id);
                        handleApplyTheme(thm);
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

        {/* Right Preview & Theme Options Panel matching Screenshot 7 */}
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
                  <span className="font-mono-tabular text-[10px] text-cyan-200">XMB 4K Live Preview</span>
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
                  <span className="text-slate-400">Rating</span>
                  <span className="text-amber-300 font-bold">: ★★★★★ {selectedTheme.rating}</span>
                </div>
              </div>
            </div>

            {/* Theme Options + Big Apply Theme Button */}
            <div className="grid grid-cols-12 gap-2 items-stretch">
              <div className="col-span-7 rounded-lg border border-cyan-500/30 bg-[#030b22]/80 p-2 space-y-1 text-[11px]">
                <div className="font-bold text-white border-b border-cyan-500/20 pb-1">Theme Options</div>
                {[
                  { label: 'Apply Theme', checked: true, toggle: () => handleApplyTheme(selectedTheme) },
                  {
                    label: 'Preview Theme (Art BG)',
                    checked: theme.useArtWallpaper,
                    toggle: () => onUpdateTheme({ useArtWallpaper: !theme.useArtWallpaper }),
                  },
                  { label: 'Background Music', checked: bgMusic, toggle: () => setBgMusic((b) => !b) },
                  { label: 'Custom Colors', checked: customColors, toggle: () => setCustomColors((c) => !c) },
                  {
                    label: 'Effects & Transitions',
                    checked: theme.waveMotion,
                    toggle: () => onUpdateTheme({ waveMotion: !theme.waveMotion }),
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

      {/* Bottom 7 Quick Cards matching Screenshot 7 */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Backgrounds', sub: '(Millions)', icon: Image, onClick: () => onUpdateTheme({ useArtWallpaper: !theme.useArtWallpaper }) },
          { label: 'Themes', sub: '(6 Core)', icon: Palette, onClick: () => handleApplyTheme(selectedTheme) },
          { label: 'Live Wallpapers', sub: '(Supported)', icon: Sparkles, onClick: () => onUpdateTheme({ waveMotion: !theme.waveMotion }) },
          { label: 'Colors', sub: '(Custom)', icon: Paintbrush, onClick: () => onUpdateTheme({ highContrastText: !theme.highContrastText }) },
          { label: 'Sounds', sub: '(Custom)', icon: Music, onClick: () => setBgMusic((b) => !b) },
          { label: 'Icons', sub: '(Custom)', icon: Sparkles, onClick: () => setThemeNotice('Using NEXUS Neon Icon Pack v2.') },
          { label: 'Import / Export', sub: '(Share)', icon: Upload, onClick: handleExportThemeJson },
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
