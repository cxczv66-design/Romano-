import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatGamepadShortName, pollConnectedGamepad } from '../../utils/gamepadController';
import { formatBytes } from '../../utils/downloadEngine';
import {
  Archive,
  Cpu,
  Download,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Home,
  Menu,
  Network,
  Package,
  Palette,
  Power,
  Save,
  Settings,
  Shield,
  Sliders,
  Trophy,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { THEME_PRESETS, WALLPAPER_ART_PATH } from '../../data/catalog';
import {
  NEXUS_GAME_SYSTEMS,
  NEXUS_SECTION_META,
  type NexusSectionId,
} from '../../data/nexusMockData';
import type { ConsoleState, ThemeConfig } from '../../types/ps3';

interface NexusShellProps {
  activeSection: NexusSectionId;
  onSelectSection: (section: NexusSectionId) => void;
  consoleState: ConsoleState;
  theme: ThemeConfig;
  selectedGameSystem?: string;
  onSelectGameSystem?: (systemId: string) => void;
  totalCatalogCount: number;
  systemCounts?: Record<string, number>;
  downloadsCount: number;
  verifiedCount?: number;
  onPowerOffToast?: () => void;
  children: ReactNode;
}

const MASTER_NAV_ORDER: { id: NexusSectionId; label: string; icon: typeof Home }[] = [
  { id: 'apps', label: 'Home / App Center', icon: Home },
  { id: 'library', label: 'Game Library', icon: Gamepad2 },
  { id: 'downloads', label: 'Download Manager', icon: Download },
  { id: 'pkg', label: 'PKG Center', icon: Package },
  { id: 'mods', label: 'MOD Center', icon: Wrench },
  { id: 'themes', label: 'Theme Engine', icon: Palette },
  { id: 'system', label: 'System Control', icon: Cpu },
  { id: 'network', label: 'Network Center', icon: Network },
  { id: 'backup', label: 'Backup & Restore', icon: Archive },
  { id: 'saves', label: 'Game Save Center', icon: Save },
  { id: 'files', label: 'File Manager', icon: FolderOpen },
];

export function NexusShell({
  activeSection,
  onSelectSection,
  consoleState,
  theme,
  selectedGameSystem = 'all',
  onSelectGameSystem,
  totalCatalogCount,
  systemCounts = {},
  downloadsCount,
  verifiedCount = 0,
  onPowerOffToast,
  children,
}: NexusShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [connectedPadName, setConnectedPadName] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [storageFreeLabel, setStorageFreeLabel] = useState<string>('Checking...');

  const meta = NEXUS_SECTION_META[activeSection];
  const activePreset = THEME_PRESETS[theme.presetId];

  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;
  const onSelectSectionRef = useRef(onSelectSection);
  onSelectSectionRef.current = onSelectSection;

  const cycleSection = (dir: -1 | 1) => {
    const idx = MASTER_NAV_ORDER.findIndex((n) => n.id === activeSectionRef.current);
    const next = MASTER_NAV_ORDER[(idx + dir + MASTER_NAV_ORDER.length) % MASTER_NAV_ORDER.length];
    onSelectSectionRef.current(next.id);
  };

  useEffect(() => {
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    const onNetOnline = () => setIsOnline(true);
    const onNetOffline = () => setIsOnline(false);
    window.addEventListener('online', onNetOnline);
    window.addEventListener('offline', onNetOffline);

    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          const quota = est.quota ?? 0;
          const usage = est.usage ?? 0;
          const free = Math.max(0, quota - usage);
          setStorageFreeLabel(quota > 0 ? formatBytes(free) : `${consoleState.freeStorageGb.toFixed(1)} GB`);
        })
        .catch(() => setStorageFreeLabel(`${consoleState.freeStorageGb.toFixed(1)} GB`));
    } else {
      setStorageFreeLabel(`${consoleState.freeStorageGb.toFixed(1)} GB`);
    }

    return () => {
      clearInterval(clockTimer);
      window.removeEventListener('online', onNetOnline);
      window.removeEventListener('offline', onNetOffline);
    };
  }, [consoleState.freeStorageGb]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '[' || e.key === 'PageUp') {
        e.preventDefault();
        cycleSection(-1);
      } else if (e.key === ']' || e.key === 'PageDown') {
        e.preventDefault();
        cycleSection(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let prevL1 = false;
    let prevR1 = false;
    let prevCircle = false;
    let hasPad = false;

    const tickGamepad = () => {
      const pad = pollConnectedGamepad();
      if (pad) {
        if (!hasPad) {
          hasPad = true;
          setConnectedPadName(formatGamepadShortName(pad.id));
        }
        if (pad.l1 && !prevL1) cycleSection(-1);
        if (pad.r1 && !prevR1) cycleSection(1);
        if (pad.circle && !prevCircle && activeSectionRef.current !== 'apps') {
          onSelectSectionRef.current('apps');
        }
        prevL1 = pad.l1;
        prevR1 = pad.r1;
        prevCircle = pad.circle;
      } else if (hasPad) {
        hasPad = false;
        setConnectedPadName(null);
      }
      rafId = requestAnimationFrame(tickGamepad);
    };

    const startPolling = () => {
      if (!rafId) rafId = requestAnimationFrame(tickGamepad);
    };

    const existingPad = pollConnectedGamepad();
    if (existingPad) {
      hasPad = true;
      setConnectedPadName(formatGamepadShortName(existingPad.id));
      startPolling();
    }

    window.addEventListener('gamepadconnected', startPolling);
    window.addEventListener('gamepaddisconnected', tickGamepad);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('gamepadconnected', startPolling);
      window.removeEventListener('gamepaddisconnected', tickGamepad);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const formattedTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const formattedDate = now.toLocaleDateString('en-GB');

  return (
    <div
      data-theme-preset={theme.presetId}
      className="relative flex min-h-screen flex-col bg-[#020714] text-slate-100 overflow-x-hidden"
    >
      {/* Cosmic Electric Lightning & XMB Wallpaper Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {theme.useArtWallpaper && (
          <img
            src={WALLPAPER_ART_PATH}
            alt=""
            className={`h-full w-full object-cover opacity-30 ${theme.waveMotion ? 'xmb-wave-motion' : ''}`}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(0, 140, 255, 0.36) 0%, rgba(3, 12, 34, 0.88) 55%, rgba(2, 6, 18, 0.98) 100%)',
          }}
        />
        <div className={`absolute inset-0 bg-gradient-to-b ${activePreset.waveTint} opacity-45`} />
        {theme.highContrastText && <div className="absolute inset-0 bg-[#020714]/55" />}
      </div>

      {/* TOP NEXUS HERO HEADER */}
      <header className="relative z-20 border-b border-cyan-500/35 bg-gradient-to-b from-[#041438]/95 via-[#030d26]/95 to-[#02091c]/95 shadow-[0_4px_24px_rgba(0,140,255,0.22)]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-3 py-2 sm:px-5">
          {/* Left: PlayStation PS3 Wordmark + Firmware Target */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label="Toggle Navigation"
              className="inline-flex items-center justify-center rounded-lg border border-cyan-500/40 bg-slate-900/70 p-2 text-cyan-300 hover:bg-cyan-500/20 lg:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('apps')}
              className="flex items-center gap-2.5 text-left group"
            >
              <svg viewBox="0 0 40 32" className="h-7 w-9 text-white drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]">
                <path
                  fill="currentColor"
                  d="M15 4v24l5 1.5V10.5c0-1.5.9-2.2 2-1.8 1.2.4 1.6 1.5 1.6 3v6.5c3.4 1.6 6-.1 6-4.7 0-4.4-1.7-6.3-6.4-7.9C20.2 4.6 17.3 4 15 4zm-2.5 17.5L4 24.4c-1.5.5-2.1 1.6-1.1 2.4 1 .8 3.1 1.1 4.9.5l4.7-1.6v-4.2zm14.2 1l-7.2 2.4v3.4l8.8-3c1.6-.6 2.3-1.7 1.2-2.5-.9-.6-2-.6-2.8-.3z"
                />
              </svg>
              <span className="font-display text-xl font-black tracking-[0.22em] text-white drop-shadow-[0_0_10px_rgba(56,189,248,0.5)] sm:text-2xl">
                PS3
              </span>
            </button>

            <div className="hidden items-center gap-2 rounded-xl border border-cyan-500/25 bg-[#061840]/65 px-2.5 py-1 xl:flex">
              <div className="h-5 w-8 rounded-sm bg-gradient-to-r from-slate-700 via-slate-900 to-cyan-900 border border-cyan-400/40 shadow-inner" />
              <div className="text-[10px] leading-tight">
                <div className="font-semibold text-cyan-200">{consoleState.firmwareMode}</div>
                <div className="font-mono-tabular text-[9px] text-slate-400">
                  {consoleState.ps3Ip}:{consoleState.netsrvPort}
                </div>
              </div>
            </div>
          </div>

          {/* Center: Crown + Metallic NEXUS + Gold Section Banner */}
          <div className="flex flex-col items-center text-center mx-auto">
            <div className="flex items-center gap-1.5">
              <svg viewBox="0 0 36 22" className="h-4 w-7 -mb-1 drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]">
                <path
                  fill="url(#nexusCrownGrad)"
                  d="M3 18L1 5l9 6 8-9 8 9 9-6-2 13H3zm2 3h26v-2H5v2z"
                />
                <defs>
                  <linearGradient id="nexusCrownGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="55%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#b45309" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="flex items-center gap-1 font-display text-2xl font-black tracking-[0.14em] sm:text-3xl leading-none">
              <span className="nexus-chrome-text">NE</span>
              <span className="text-cyan-400 drop-shadow-[0_0_14px_rgba(0,212,255,0.95)]">X</span>
              <span className="nexus-chrome-text">US</span>
            </div>
            <div className="nexus-gold-text font-display text-xs font-extrabold tracking-[0.18em] sm:text-sm uppercase mt-0.5">
              {meta.goldTitle}
            </div>
            <div className="text-[10px] font-medium tracking-wider text-slate-200/90 hidden sm:block">
              {meta.subtitle}
            </div>
          </div>

          {/* Right: Live Browser Storage / Real Network / Live Clock */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden text-right text-xs font-bold italic leading-tight text-cyan-200 drop-shadow-[0_0_8px_rgba(56,189,248,0.65)] xl:block whitespace-pre-line">
              {meta.rightSlogan}
            </div>

            <div className="nexus-panel flex items-center gap-3 rounded-xl px-3 py-1.5 text-[11px]">
              <div className="flex items-center gap-2 border-r border-cyan-500/25 pr-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-cyan-400/70 bg-gradient-to-b from-slate-700 to-slate-950 text-xs font-bold text-cyan-200 shadow-[0_0_8px_rgba(56,189,248,0.45)]">
                  <Shield className="h-3.5 w-3.5 text-cyan-300" />
                </div>
                <div className="leading-tight hidden sm:block">
                  <div className="font-bold text-white">Operator</div>
                  <div className="text-[10px] text-amber-300 font-mono-tabular">{verifiedCount} Verified</div>
                </div>
              </div>

              <div className="hidden items-center gap-1.5 border-r border-cyan-500/25 pr-2.5 sm:flex">
                <HardDrive className="h-4 w-4 text-cyan-400" />
                <div className="leading-tight">
                  <div className="font-mono-tabular font-bold text-white">{storageFreeLabel}</div>
                  <div className="text-[10px] text-slate-300">Quota Free</div>
                </div>
              </div>

              <div className="flex items-center gap-1 border-r border-cyan-500/25 pr-2.5">
                {isOnline ? (
                  <>
                    <Wifi className="h-4 w-4 text-emerald-400" />
                    <span className="font-semibold text-emerald-400 hidden md:inline">Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-rose-400" />
                    <span className="font-semibold text-rose-400 hidden md:inline">Offline</span>
                  </>
                )}
              </div>

              <div className="leading-tight text-right font-mono-tabular">
                <div className="font-bold text-white">{formattedTime}</div>
                <div className="text-[10px] text-slate-300">{formattedDate}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Global NEXUS Module Strip */}
        <div className="border-t border-cyan-500/20 bg-[#02091b]/90 px-3 py-1.5">
          <div className="mx-auto flex max-w-[1480px] items-center gap-1.5 overflow-x-auto no-scrollbar">
            {MASTER_NAV_ORDER.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? 'nexus-nav-active'
                      : 'border border-cyan-500/25 bg-[#061538]/75 text-slate-300 hover:border-cyan-400/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'downloads' && downloadsCount > 0 && (
                    <span className="rounded-full bg-emerald-500/25 px-1.5 text-[10px] font-mono-tabular text-emerald-300">
                      {downloadsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* BODY: Left Sidebar + Main Stage */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1480px] flex-1 gap-3 px-2.5 py-3 sm:px-4">
        {/* LEFT SIDEBAR */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-0 left-0 z-50 w-64 p-3 bg-[#020817]/95 backdrop-blur-md overflow-y-auto' : 'hidden'
          } lg:static lg:flex lg:w-52 lg:shrink-0 lg:flex-col lg:justify-between lg:gap-3`}
        >
          {mobileNavOpen && (
            <div className="mb-3 flex items-center justify-between lg:hidden">
              <span className="font-display text-lg font-black text-cyan-300">NEXUS MENU</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded border border-cyan-500/40 p-1 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeSection === 'library' ? (
            <div className="flex flex-1 flex-col justify-between gap-2.5">
              <div className="nexus-panel rounded-xl p-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectGameSystem?.('all');
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 border mb-1.5 transition-all ${
                    selectedGameSystem === 'all'
                      ? 'bg-gradient-to-r from-blue-600/65 to-cyan-500/35 border-cyan-300'
                      : 'bg-gradient-to-r from-blue-600/35 to-cyan-500/15 border-cyan-400/40'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Gamepad2 className="h-4 w-4 text-cyan-300 shrink-0" />
                    <span className="font-display text-sm font-bold text-white">All Systems</span>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-cyan-200">
                    ({totalCatalogCount})
                  </span>
                </button>

                {NEXUS_GAME_SYSTEMS.map((sys) => {
                  const isSel = selectedGameSystem === sys.id;
                  const count = systemCounts[sys.id] ?? 0;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => {
                        onSelectGameSystem?.(sys.id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                        isSel
                          ? 'nexus-nav-active'
                          : 'nexus-nav-item text-slate-200 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="inline-flex h-4 w-8 items-center justify-center rounded bg-black/50 text-[9px] font-bold text-cyan-300 border border-cyan-400/30 shrink-0">
                          {sys.badge}
                        </span>
                        <span className="truncate">{sys.label}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-cyan-200">
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Real Total Indexed Titles Box */}
              <div className="nexus-panel-bright flex items-center gap-3 rounded-xl px-3 py-2.5">
                <Trophy className="h-7 w-7 text-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.65)] shrink-0" />
                <div>
                  <div className="text-[11px] font-semibold text-slate-300">Indexed Titles</div>
                  <div className="font-display font-mono-tabular text-lg font-extrabold text-amber-300 leading-tight">
                    {totalCatalogCount.toLocaleString('en-US')}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-2.5">
              <nav aria-label="NEXUS Sidebar" className="nexus-panel rounded-xl p-2 space-y-1">
                {MASTER_NAV_ORDER.map((nav) => {
                  const Icon = nav.icon;
                  const active = activeSection === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(nav.id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-all ${
                        active ? 'nexus-nav-active' : 'nexus-nav-item text-slate-200 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0 text-cyan-300" />
                        <span className="truncate">{nav.label}</span>
                      </span>
                      {active && <span className="text-xs font-bold">»</span>}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    onSelectSection('system');
                    setMobileNavOpen(false);
                  }}
                  className="nexus-nav-item flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-200"
                >
                  <Settings className="h-4 w-4 text-cyan-300" />
                  <span>Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onPowerOffToast?.();
                    setMobileNavOpen(false);
                  }}
                  className="nexus-nav-item flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-300 hover:border-rose-400/60"
                >
                  <Power className="h-4 w-4 text-rose-400" />
                  <span>Power Off</span>
                </button>
              </nav>

              <div className="nexus-panel-bright rounded-xl px-3 py-2.5 text-center">
                <div className="font-display text-base font-black tracking-widest">
                  <span className="nexus-chrome-text">NE</span>
                  <span className="text-cyan-400">X</span>
                  <span className="nexus-chrome-text">US</span>
                </div>
                <div className="text-[10px] italic text-cyan-200">
                  Real PS3 &amp; PKG Engine
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* BOTTOM PLAYSTATION CONTROLLER LEGEND FOOTER */}
      <footer className="relative z-20 mt-auto border-t border-cyan-500/35 bg-gradient-to-r from-[#030b22]/95 via-[#051438]/95 to-[#030b22]/95 px-3 py-2 shadow-[0_-4px_20px_rgba(0,128,255,0.18)] sm:px-5">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-display font-bold text-white">
            <span className="nexus-chrome-text tracking-wider">NEXUS</span>
            <span className="hidden text-[11px] italic text-slate-300 sm:inline">
              Play • Explore • Enjoy
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-200">
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-sky-400 bg-sky-950/80 text-[10px] font-bold text-sky-300">
                ✕
              </span>
              <span>Select</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-rose-400 bg-rose-950/80 text-[10px] font-bold text-rose-300">
                ○
              </span>
              <span>Back</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400 bg-emerald-950/80 text-[10px] font-bold text-emerald-300">
                △
              </span>
              <span>Menu</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-fuchsia-400 bg-fuchsia-950/80 text-[10px] font-bold text-fuchsia-300">
                □
              </span>
              <span>Options</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => cycleSection(-1)}
                className="rounded border border-cyan-400/50 bg-slate-900 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white hover:bg-cyan-500/20"
              >
                L1
              </button>
              <button
                type="button"
                onClick={() => cycleSection(1)}
                className="rounded border border-cyan-400/50 bg-slate-900 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white hover:bg-cyan-500/20"
              >
                R1
              </button>
              <span className="text-slate-300">Switch Tab</span>
            </div>

            {connectedPadName && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <Gamepad2 className="h-3 w-3" />
                <span>{connectedPadName}</span>
              </span>
            )}

            <span className="hidden items-center gap-1 md:inline-flex">
              <Sliders className="h-3.5 w-3.5 text-cyan-300" />
              <span>[ / ] Switch Screens</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-cyan-500/30 bg-[#061842]/80 px-2.5 py-1 text-[10px] font-mono-tabular sm:flex">
              <span className="text-rose-300">{consoleState.cpuTempC}°C Target</span>
              <span className="text-slate-500">|</span>
              <span className="text-cyan-300">{consoleState.manualFanPercent}% FAN</span>
            </div>
            <div className="font-display text-xs font-bold italic text-cyan-300 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]">
              {meta.footerSlogan}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
