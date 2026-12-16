import type { ItemCategory } from '../types/ps3';

export type NexusSectionId =
  | 'library'
  | 'apps'
  | 'downloads'
  | 'pkg'
  | 'mods'
  | 'themes'
  | 'system'
  | 'network'
  | 'backup'
  | 'saves'
  | 'files';

export type NexusArtKey =
  | 'gtav'
  | 'tlou'
  | 'gow3'
  | 'rdr'
  | 'uncharted3'
  | 'bo2'
  | 'fifa19'
  | 'pes2018'
  | 'nfsmw'
  | 'spiderman'
  | 'mw3'
  | 'fifa23'
  | 'naruto'
  | 're4'
  | 'pes2025'
  | 'cars'
  | 'galaxy';

export type NexusAppIconKey =
  | 'retroarch'
  | 'dolphin'
  | 'pcsx2'
  | 'ppsspp'
  | 'epsxe'
  | 'vita3k'
  | 'vlc'
  | 'filemanager'
  | 'browser'
  | 'capture'
  | 'hen'
  | 'showtime'
  | 'spotify'
  | 'youtube'
  | 'netflix';

export interface NexusHeaderMeta {
  goldTitle: string;
  subtitle: string;
  rightSlogan: string;
  footerSlogan: string;
  showCharacters?: 'app-center' | 'library' | 'mods' | 'saves' | 'console';
}

export const NEXUS_SECTION_META: Record<NexusSectionId, NexusHeaderMeta> = {
  apps: {
    goldTitle: 'APP CENTER',
    subtitle: 'Apps  •  Emulators  •  Tools  •  Utilities',
    rightSlogan: 'Live Homebrew\n& Real Releases',
    footerSlogan: 'NEXUS - Play • Explore • Enjoy...',
    showCharacters: 'app-center',
  },
  downloads: {
    goldTitle: 'DOWNLOAD ENGINE',
    subtitle: 'HTTP Range Resume  •  Multi-Thread  •  Multi-Format',
    rightSlogan: 'Resumable Streams\nSHA-1 Verified',
    footerSlogan: 'NEXUS - Multi-Format Download Center...',
    showCharacters: 'console',
  },
  system: {
    goldTitle: 'SYSTEM CONTROL',
    subtitle: 'webMAN Bridge  •  Optimize  •  Monitor',
    rightSlogan: 'Real Console\n& Device Telemetry',
    footerSlogan: 'NEXUS - Your Console, Your Rules ...',
    showCharacters: 'console',
  },
  library: {
    goldTitle: 'GAME & HOMEBREW HUB',
    subtitle: 'PLAY  •  EXPLORE  •  STREAM',
    rightSlogan: 'Real Indexed Catalog\n& Live Feeds',
    footerSlogan: 'NEXUS - More Than a Console...',
    showCharacters: 'library',
  },
  pkg: {
    goldTitle: 'PKG CENTER',
    subtitle: 'Build  •  Verify  •  Deploy',
    rightSlogan: 'Real Binary .PKG\nBuilder & GitHub Sync',
    footerSlogan: 'NEXUS - Real PS3 Packages...',
    showCharacters: 'console',
  },
  backup: {
    goldTitle: 'BACKUP & RESTORE',
    subtitle: 'Protect Your Catalog  •  Save Your Progress  •  ZIP Archives',
    rightSlogan: 'Real ZIP Backups\n& Instant Restore',
    footerSlogan: 'NEXUS - Your Data, Our Priority...',
    showCharacters: 'console',
  },
  themes: {
    goldTitle: 'THEME ENGINE',
    subtitle: 'Customize  •  Personalize  •  Export',
    rightSlogan: 'Live XMB Presets\n& Wave Control',
    footerSlogan: 'Create Your Own Style...',
    showCharacters: 'console',
  },
  network: {
    goldTitle: 'NETWORK CENTER',
    subtitle: 'Speed Benchmark  •  PS3 LAN Bridge  •  Live Monitor',
    rightSlogan: 'Live Throughput\n& LAN Diagnostics',
    footerSlogan: 'NEXUS - Real Network Metrics...',
    showCharacters: 'console',
  },
  mods: {
    goldTitle: 'MOD CENTER',
    subtitle: 'PARAM.SFO  •  SPRX / EBOOT  •  Artemis',
    rightSlogan: 'Real Binary Patching\n& Cheat Scripts',
    footerSlogan: 'NEXUS - Mod It. Verify It. Enjoy It...',
    showCharacters: 'mods',
  },
  saves: {
    goldTitle: 'GAME SAVE CENTER',
    subtitle: 'Backup  •  Manage  •  Restore  •  Protect',
    rightSlogan: 'Real Browser &\nZIP Save Slots',
    footerSlogan: 'NEXUS - Save • Play • Enjoy...',
    showCharacters: 'saves',
  },
  files: {
    goldTitle: 'UNIVERSAL FILE MANAGER',
    subtitle: 'Manage  •  Extract ZIP  •  Scan Disk',
    rightSlogan: 'Real File Operations\n& PKG Inspector',
    footerSlogan: 'NEXUS - More Power, More Control...',
    showCharacters: 'console',
  },
};

export const NEXUS_GAME_SYSTEMS: {
  id: string;
  label: string;
  badge: string;
  filterCat?: ItemCategory | 'all';
}[] = [
  { id: 'ps3', label: 'PS3 Homebrew & Games', badge: 'PS3', filterCat: 'homebrew-games' },
  { id: 'ps2', label: 'PS2 Classics', badge: 'PS2', filterCat: 'classics' },
  { id: 'ps1', label: 'PS1 Classics', badge: 'PS1', filterCat: 'classics' },
  { id: 'psp', label: 'PSP Classics', badge: 'PSP', filterCat: 'classics' },
  { id: 'retro', label: 'Retro & Emulators', badge: 'RETRO', filterCat: 'retro' },
  { id: 'apps', label: 'Tools & Apps', badge: 'APPS', filterCat: 'apps' },
  { id: 'themes', label: 'XMB Themes', badge: 'THM', filterCat: 'themes' },
  { id: 'github', label: 'GitHub Live Releases', badge: 'GH', filterCat: 'all' },
];

export const NEXUS_EMULATORS_ZONE = [
  'PS1 Emulator',
  'PS2 Emulator',
  'PSP Emulator',
  'NES Emulator',
  'SNES Emulator',
  'Sega Genesis',
  'Game Boy',
  'Nintendo 64',
  'Arcade Emulator',
];

export const NEXUS_SYSTEM_TOOLS_LIST: { label: string; target: NexusSectionId }[] = [
  { label: 'Database Manager', target: 'pkg' },
  { label: 'Backup Manager', target: 'backup' },
  { label: 'Network Tools', target: 'network' },
  { label: 'Performance & Fan Control', target: 'system' },
  { label: 'Universal File Manager', target: 'files' },
  { label: 'Download Engine', target: 'downloads' },
];

export interface NexusSaveEntry {
  id: string;
  title: string;
  titleId: string;
  slot: number;
  progress: number;
  sizeLabel: string;
  lastModified: string;
  region: string;
  artKey: NexusArtKey;
  locked?: boolean;
  checkpointLabel?: string;
}

export interface NexusFileEntry {
  id: string;
  name: string;
  size: string;
  sizeBytes?: number;
  type: 'Folder' | 'PKG' | 'ISO' | 'ZIP' | 'PUP' | 'ROM' | 'BIN' | 'SFO' | 'JSON';
  date: string;
  version?: string;
  status?: string;
  sha1?: string;
  artKey?: NexusArtKey;
  path: string;
}
