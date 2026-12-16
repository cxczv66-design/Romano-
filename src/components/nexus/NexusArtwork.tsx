import { useEffect, useState } from 'react';
import type { NexusAppIconKey, NexusArtKey } from '../../data/nexusMockData';

const ART_STYLES: Record<
  NexusArtKey,
  { gradient: string; badge: string; title: string; subtitle?: string; accent: string }
> = {
  gtav: {
    gradient: 'from-amber-500 via-emerald-600 to-sky-900',
    badge: 'V',
    title: 'grand theft auto',
    subtitle: 'FIVE',
    accent: '#22c55e',
  },
  tlou: {
    gradient: 'from-amber-700 via-stone-800 to-amber-950',
    badge: 'TLOU',
    title: 'THE LAST OF US',
    subtitle: 'SURVIVAL',
    accent: '#f59e0b',
  },
  gow3: {
    gradient: 'from-red-700 via-slate-900 to-rose-950',
    badge: 'Ω',
    title: 'GOD OF WAR',
    subtitle: 'III',
    accent: '#ef4444',
  },
  rdr: {
    gradient: 'from-red-600 via-orange-700 to-stone-950',
    badge: 'RDR',
    title: 'RED DEAD',
    subtitle: 'REDEMPTION',
    accent: '#dc2626',
  },
  uncharted3: {
    gradient: 'from-amber-600 via-yellow-800 to-stone-900',
    badge: '3',
    title: 'UNCHARTED 3',
    subtitle: "DRAKE'S DECEPTION",
    accent: '#eab308',
  },
  bo2: {
    gradient: 'from-slate-700 via-zinc-900 to-orange-950',
    badge: 'II',
    title: 'CALL OF DUTY',
    subtitle: 'BLACK OPS II',
    accent: '#f97316',
  },
  fifa19: {
    gradient: 'from-indigo-700 via-blue-800 to-rose-900',
    badge: 'EA',
    title: 'FIFA 19',
    subtitle: 'CHAMPIONS',
    accent: '#38bdf8',
  },
  pes2018: {
    gradient: 'from-blue-700 via-indigo-900 to-purple-950',
    badge: 'PES',
    title: 'PES 2018',
    subtitle: 'PRO EVOLUTION',
    accent: '#60a5fa',
  },
  nfsmw: {
    gradient: 'from-sky-500 via-slate-800 to-amber-900',
    badge: 'NFS',
    title: 'NEED FOR SPEED',
    subtitle: 'MOST WANTED',
    accent: '#38bdf8',
  },
  spiderman: {
    gradient: 'from-red-600 via-rose-800 to-blue-950',
    badge: 'SP',
    title: 'SPIDER-MAN',
    subtitle: 'MARVEL',
    accent: '#ef4444',
  },
  mw3: {
    gradient: 'from-emerald-800 via-slate-900 to-zinc-950',
    badge: 'MW3',
    title: 'CALL OF DUTY',
    subtitle: 'MW3',
    accent: '#4ade80',
  },
  fifa23: {
    gradient: 'from-sky-600 via-blue-800 to-indigo-950',
    badge: '23',
    title: 'EA SPORTS',
    subtitle: 'FIFA 23',
    accent: '#38bdf8',
  },
  naruto: {
    gradient: 'from-orange-500 via-amber-700 to-red-950',
    badge: '忍',
    title: 'NARUTO',
    subtitle: 'SHIPPUDEN',
    accent: '#f97316',
  },
  re4: {
    gradient: 'from-stone-700 via-slate-900 to-red-950',
    badge: 'RE4',
    title: 'RESIDENT EVIL 4',
    subtitle: 'HD EDITION',
    accent: '#dc2626',
  },
  pes2025: {
    gradient: 'from-blue-600 via-violet-800 to-slate-950',
    badge: '10',
    title: 'PES 2025',
    subtitle: 'NEXT GEN MOD',
    accent: '#a855f7',
  },
  cars: {
    gradient: 'from-rose-600 via-red-800 to-slate-950',
    badge: 'GT',
    title: 'REALISTIC CARS',
    subtitle: 'ULTRA PACK',
    accent: '#f43f5e',
  },
  galaxy: {
    gradient: 'from-indigo-600 via-purple-800 to-blue-950',
    badge: 'PS',
    title: 'GALAXY NEXUS',
    subtitle: '4K DYNAMIC',
    accent: '#38bdf8',
  },
};

const REAL_PS3_ID_REGEX = /^(?:BLES|BCES|BLUS|BCUS|NPUB|NPUA|NPEB|NPEA|BLJM|BCJS|BLAS|BCAS|BLJS|NPJB)[0-9]{5}$/;

export function NexusPosterArt({
  artKey,
  showPs3Bar = true,
  className = '',
  customImage,
  fallbackTitle,
  titleId,
}: {
  artKey?: NexusArtKey;
  showPs3Bar?: boolean;
  className?: string;
  customImage?: string;
  fallbackTitle?: string;
  titleId?: string;
}) {
  const normalizedId = titleId?.toUpperCase().trim() || '';
  const coverSrc = customImage || (REAL_PS3_ID_REGEX.test(normalizedId) ? `/api/covers/${normalizedId}` : '');
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setCoverLoaded(false);
    setCoverFailed(false);
  }, [coverSrc]);

  const style = artKey ? ART_STYLES[artKey] : ART_STYLES.galaxy;

  return (
    <div className={`relative flex flex-col overflow-hidden bg-slate-950 ${className}`}>
      {showPs3Bar && (
        <div className="relative z-10 flex h-4 shrink-0 items-center justify-between bg-black px-2 text-[8px] font-extrabold tracking-widest text-white border-b border-white/20">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-cyan-400/80" />
            <span>PS3</span>
          </span>
          <span className="text-[7px] font-mono-tabular text-slate-300">HD</span>
        </div>
      )}

      <div className={`relative flex flex-1 flex-col items-center justify-center bg-gradient-to-br ${style.gradient} p-2 text-center overflow-hidden`}>
        {coverSrc && !coverFailed && (
          <img
            src={coverSrc}
            alt={fallbackTitle || normalizedId}
            loading="lazy"
            onLoad={() => setCoverLoaded(true)}
            onError={() => setCoverFailed(true)}
            className={`absolute inset-0 z-20 h-full w-full object-cover transition-opacity duration-300 ${
              coverLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Subtle diagonal shine & grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.45) 0%, transparent 55%), linear-gradient(135deg, rgba(255,255,255,0.12) 25%, transparent 25%)',
          }}
        />
        {/* Watermark Emblem */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -bottom-3 font-display text-5xl font-black opacity-20 text-white select-none"
        >
          {style.badge}
        </div>

        <div className="relative z-10 space-y-0.5">
          <div
            className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-md border border-white/30 bg-black/45 text-[10px] font-black text-white shadow"
            style={{ boxShadow: `0 0 10px ${style.accent}88` }}
          >
            {style.badge}
          </div>
          <div className="font-display text-[11px] font-black uppercase leading-tight tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] line-clamp-2">
            {fallbackTitle || style.title}
          </div>
          {style.subtitle && (
            <div
              className="font-display text-[9px] font-extrabold uppercase tracking-wider drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
              style={{ color: style.accent }}
            >
              {style.subtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NexusAppIcon({ iconKey }: { iconKey: NexusAppIconKey }) {
  switch (iconKey) {
    case 'retroarch':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
          <path
            fill="#f8fafc"
            d="M14 14h6v4h-6zm26 0h6v4h-6zM10 18h44v8h-4v8h-6v-4H20v4h-6v-8h-4zm8 4v4h6v-4zm20 0v4h6v-4zm-16 14h6v4h-6zm14 0h6v4h-6zM14 10h6v4h-6zm26 0h6v4h-6z"
          />
        </svg>
      );
    case 'dolphin':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]">
          <path
            fill="#38bdf8"
            d="M10 30c6-12 22-20 38-16-4 3-7 5-8 8 5 2 9 6 12 10-7-2-13-1-18 2-5-4-12-5-24-4zm16-14l4-7 4 6z"
          />
        </svg>
      );
    case 'pcsx2':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(59,130,246,0.7)]">
          <path fill="#3b82f6" d="M12 12h16v6H18v12h10v6H12zm22 0h18v14H40v4h12v6H34V22h12v-4H34z" />
        </svg>
      );
    case 'ppsspp':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(96,165,250,0.75)]">
          <path fill="#60a5fa" d="M27 6h10v11l-5 5-5-5zm0 36h10V31l-5-5-5 5zM11 19v10h11l5-5-5-5zm42 0v10H42l-5-5 5-5z" />
        </svg>
      );
    case 'epsxe':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(148,163,184,0.5)]">
          <rect x="10" y="14" width="44" height="20" rx="9" fill="#cbd5e1" />
          <circle cx="21" cy="24" r="4" fill="#334155" />
          <circle cx="43" cy="21" r="2.2" fill="#22c55e" />
          <circle cx="47" cy="24" r="2.2" fill="#ef4444" />
          <circle cx="43" cy="27" r="2.2" fill="#3b82f6" />
          <circle cx="39" cy="24" r="2.2" fill="#ec4899" />
        </svg>
      );
    case 'vita3k':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(245,158,11,0.6)]">
          <polygon points="32,6 50,15 32,24 14,15" fill="#facc15" />
          <polygon points="14,15 32,24 32,42 14,33" fill="#dc2626" />
          <polygon points="50,15 32,24 32,42 50,33" fill="#b91c1c" />
        </svg>
      );
    case 'vlc':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(249,115,22,0.6)]">
          <polygon points="32,5 44,37 20,37" fill="#f97316" />
          <polygon points="27,18 37,18 39,24 25,24" fill="#ffffff" />
          <polygon points="23,29 41,29 43,34 21,34" fill="#ffffff" />
          <rect x="14" y="37" width="36" height="5" rx="2" fill="#ea580c" />
        </svg>
      );
    case 'filemanager':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]">
          <path fill="#0284c7" d="M10 12h16l4 4h24v22H10z" />
          <rect x="10" y="18" width="44" height="20" rx="2" fill="#38bdf8" />
        </svg>
      );
    case 'browser':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]">
          <circle cx="32" cy="24" r="16" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <ellipse cx="32" cy="24" rx="8" ry="16" fill="none" stroke="#60a5fa" strokeWidth="2" />
          <line x1="16" y1="24" x2="48" y2="24" stroke="#60a5fa" strokeWidth="2" />
          <line x1="19" y1="16" x2="45" y2="16" stroke="#60a5fa" strokeWidth="1.5" />
          <line x1="19" y1="32" x2="45" y2="32" stroke="#60a5fa" strokeWidth="1.5" />
        </svg>
      );
    case 'capture':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(148,163,184,0.6)]">
          <rect x="12" y="14" width="40" height="24" rx="4" fill="#334155" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="24" y="10" width="16" height="5" rx="2" fill="#94a3b8" />
          <circle cx="32" cy="26" r="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="32" cy="26" r="3.5" fill="#60a5fa" />
        </svg>
      );
    case 'hen':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(239,68,68,0.6)]">
          <rect x="24" y="9" width="16" height="5" rx="2" fill="#94a3b8" />
          <rect x="12" y="14" width="40" height="24" rx="3" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
          <rect x="12" y="23" width="40" height="3" fill="#991b1b" />
          <rect x="28" y="21" width="8" height="6" rx="1" fill="#e2e8f0" />
        </svg>
      );
    case 'showtime':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_8px_rgba(203,213,225,0.5)]">
          <circle cx="32" cy="24" r="15" fill="#e2e8f0" />
          <circle cx="32" cy="16" r="3.5" fill="#0f172a" />
          <circle cx="32" cy="32" r="3.5" fill="#0f172a" />
          <circle cx="24" cy="24" r="3.5" fill="#0f172a" />
          <circle cx="40" cy="24" r="3.5" fill="#0f172a" />
          <circle cx="32" cy="24" r="2" fill="#0f172a" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(34,197,94,0.65)]">
          <circle cx="32" cy="24" r="16" fill="#22c55e" />
          <path d="M22 19c7-2 15-1 21 2M23 25c6-1.5 13-1 18 1.5M25 30c4.5-1 10-.5 14 1.5" stroke="#052e16" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(239,68,68,0.65)]">
          <rect x="10" y="11" width="44" height="26" rx="7" fill="#ef4444" />
          <polygon points="27,18 41,24 27,30" fill="#ffffff" />
        </svg>
      );
    case 'netflix':
      return (
        <svg viewBox="0 0 64 48" className="h-11 w-14 drop-shadow-[0_0_10px_rgba(220,38,38,0.65)]">
          <rect x="20" y="9" width="7" height="30" fill="#b91c1c" />
          <rect x="37" y="9" width="7" height="30" fill="#b91c1c" />
          <polygon points="20,9 27,9 44,39 37,39" fill="#ef4444" />
        </svg>
      );
  }
}
