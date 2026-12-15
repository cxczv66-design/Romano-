import type { CatalogItem, ItemCategory } from '../types/ps3';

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
    rightSlogan: 'More Apps...\nMore Possibilities...',
    footerSlogan: 'NEXUS - Play • Explore • Enjoy...',
    showCharacters: 'app-center',
  },
  downloads: {
    goldTitle: 'ULTIMATE GAMING SYSTEM',
    subtitle: 'PLAY  •  EXPLORE  •  ENJOY',
    rightSlogan: 'Fast Download...\nNo Limits!',
    footerSlogan: 'NEXUS - Your Gaming Universe...',
    showCharacters: 'console',
  },
  system: {
    goldTitle: 'SYSTEM CONTROL',
    subtitle: 'Monitor  •  Optimize  •  Control',
    rightSlogan: 'Keep Your System\nIn Perfect Condition!',
    footerSlogan: 'NEXUS - Your Console, Your Rules ...',
    showCharacters: 'console',
  },
  library: {
    goldTitle: 'ULTIMATE GAMING SYSTEM',
    subtitle: 'PLAY  •  EXPLORE  •  ENJOY',
    rightSlogan: '108,620 Titles\nReady to Play!',
    footerSlogan: 'NEXUS - More Than a Console...',
    showCharacters: 'library',
  },
  pkg: {
    goldTitle: 'PKG CENTER',
    subtitle: 'Install  •  Manage  •  Update',
    rightSlogan: 'Install Your Favorite Games\nwith One Click!',
    footerSlogan: 'NEXUS - Your Gaming Universe...',
    showCharacters: 'console',
  },
  backup: {
    goldTitle: 'BACKUP & RESTORE',
    subtitle: 'Protect Your Games  •  Save Your Progress  •  Never Lose Your Data',
    rightSlogan: 'Backup Today...\nPlay Forever!',
    footerSlogan: 'NEXUS - Your Data, Our Priority...',
    showCharacters: 'console',
  },
  themes: {
    goldTitle: 'THEME ENGINE',
    subtitle: 'Customize  •  Personalize  •  Be Unique',
    rightSlogan: 'Millions of Themes...\nEndless Possibilities!',
    footerSlogan: 'Create Your Own Style...',
    showCharacters: 'console',
  },
  network: {
    goldTitle: 'NETWORK CENTER',
    subtitle: 'Connect  •  Manage  •  Optimize',
    rightSlogan: 'Stay Connected\nAlways!',
    footerSlogan: 'NEXUS - Your Network. Your Freedom...',
    showCharacters: 'console',
  },
  mods: {
    goldTitle: 'MOD CENTER',
    subtitle: 'Mods  •  Addons  •  Enhancements',
    rightSlogan: 'Upgrade Your Games\nWith Mods!',
    footerSlogan: 'NEXUS - Mod It. Play It. Enjoy It...',
    showCharacters: 'mods',
  },
  saves: {
    goldTitle: 'GAME SAVE CENTER',
    subtitle: 'Backup  •  Manage  •  Restore  •  Protect',
    rightSlogan: 'Your Progress...\nAlways Safe!',
    footerSlogan: 'NEXUS - Save • Play • Enjoy...',
    showCharacters: 'saves',
  },
  files: {
    goldTitle: 'UNIVERSAL FILE MANAGER',
    subtitle: 'Manage  •  Organize  •  Transfer  •  Explore',
    rightSlogan: 'All Files\nIn One Place!',
    footerSlogan: 'NEXUS - More Power, More Control...',
    showCharacters: 'console',
  },
};

export interface NexusMockGame {
  id: string;
  title: string;
  titleId: string;
  platform: 'PS3' | 'PS2' | 'PS1' | 'PSP' | 'Retro' | 'MOD' | 'Homebrew';
  genre: 'Action' | 'Adventure' | 'Racing' | 'Fighting' | 'Sports' | 'RPG' | 'Shooter';
  rating: number;
  sizeLabel: string;
  sizeMb: number;
  language: string;
  modes: string;
  artKey:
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
  catalogCategory: ItemCategory;
  summary: string;
}

export const NEXUS_GAME_SYSTEMS: {
  id: string;
  label: string;
  count: number;
  badge: string;
  filterCat?: ItemCategory | 'all';
}[] = [
  { id: 'ps3', label: 'PS3 Games', count: 5420, badge: 'PS3', filterCat: 'homebrew-games' },
  { id: 'ps2', label: 'PS2 Games', count: 3200, badge: 'PS2', filterCat: 'classics' },
  { id: 'ps1', label: 'PS1 Games', count: 2850, badge: 'PS1', filterCat: 'classics' },
  { id: 'psp', label: 'PSP Games', count: 1760, badge: 'PSP', filterCat: 'classics' },
  { id: 'retro', label: 'Retro Games', count: 2300, badge: 'RETRO', filterCat: 'retro' },
  { id: 'mod', label: 'MOD Games', count: 1200, badge: 'MOD', filterCat: 'homebrew-games' },
  { id: 'homebrew', label: 'Homebrew', count: 850, badge: 'HB', filterCat: 'homebrew-games' },
  { id: 'fan', label: 'Fan Games', count: 900, badge: 'FAN', filterCat: 'homebrew-games' },
  { id: 'arcade', label: 'Arcade', count: 700, badge: 'ARC', filterCat: 'retro' },
  { id: 'nintendo', label: 'Nintendo', count: 1600, badge: 'NTD', filterCat: 'retro' },
  { id: 'sega', label: 'Sega', count: 1200, badge: 'SEGA', filterCat: 'retro' },
];

export const NEXUS_MOCK_GAMES: NexusMockGame[] = [
  {
    id: 'nexus-gtav',
    title: 'Grand Theft Auto V',
    titleId: 'BLES01807',
    platform: 'PS3',
    genre: 'Action',
    rating: 9.8,
    sizeLabel: '18.7 GB',
    sizeMb: 19148,
    language: 'EN / FR / AR',
    modes: 'Single / Online',
    artKey: 'gtav',
    catalogCategory: 'homebrew-games',
    summary: 'Open-world Los Santos action epic ready for ps3netsrv streaming, PKG deployment, and mod enhancements.',
  },
  {
    id: 'nexus-tlou',
    title: 'The Last of Us',
    titleId: 'BCES01584',
    platform: 'PS3',
    genre: 'Adventure',
    rating: 9.7,
    sizeLabel: '36.2 GB',
    sizeMb: 37068,
    language: 'EN / FR / AR',
    modes: 'Single / Factions',
    artKey: 'tlou',
    catalogCategory: 'homebrew-games',
    summary: 'Survival masterpiece with 60fps EBOOT patch support and dev_hdd0 checkpoint syncing.',
  },
  {
    id: 'nexus-gow3',
    title: 'God of War III',
    titleId: 'BCES00510',
    platform: 'PS3',
    genre: 'Action',
    rating: 9.7,
    sizeLabel: '14.6 GB',
    sizeMb: 14950,
    language: 'EN / FR / AR',
    modes: 'Single Player',
    artKey: 'gow3',
    catalogCategory: 'homebrew-games',
    summary: 'Mythological hack-and-slash showcase running smoothly on CFW & PS3HEN with HD textures.',
  },
  {
    id: 'nexus-rdr',
    title: 'Red Dead Redemption',
    titleId: 'BLES00680',
    platform: 'PS3',
    genre: 'Adventure',
    rating: 9.6,
    sizeLabel: '12.5 GB',
    sizeMb: 12800,
    language: 'EN / FR / ES',
    modes: 'Single / Free Roam',
    artKey: 'rdr',
    catalogCategory: 'homebrew-games',
    summary: 'Western frontier classic with Undead Nightmare DLC & instant ISO mounting.',
  },
  {
    id: 'nexus-uncharted3',
    title: "Uncharted 3: Drake's Deception",
    titleId: 'BCES01175',
    platform: 'PS3',
    genre: 'Adventure',
    rating: 9.6,
    sizeLabel: '30.4 GB',
    sizeMb: 31129,
    language: 'EN / FR / AR',
    modes: 'Single / Co-op',
    artKey: 'uncharted3',
    catalogCategory: 'homebrew-games',
    summary: 'Cinematic desert expedition optimized for ps3netsrv LAN streaming.',
  },
  {
    id: 'nexus-bo2',
    title: 'Call of Duty: Black Ops II',
    titleId: 'BLES01717',
    platform: 'PS3',
    genre: 'Shooter',
    rating: 9.5,
    sizeLabel: '16.4 GB',
    sizeMb: 16793,
    language: 'EN / FR',
    modes: 'Single / Zombies / LAN',
    artKey: 'bo2',
    catalogCategory: 'homebrew-games',
    summary: 'Tactical futuristic shooter with SPRX mod menu hooks & local LAN Zombies.',
  },
  {
    id: 'nexus-fifa19',
    title: 'FIFA 19',
    titleId: 'BLES02258',
    platform: 'PS3',
    genre: 'Sports',
    rating: 9.3,
    sizeLabel: '8.4 GB',
    sizeMb: 8601,
    language: 'EN / FR / AR',
    modes: 'Single / Local 4P',
    artKey: 'fifa19',
    catalogCategory: 'homebrew-games',
    summary: 'Legacy Edition football with full squad updates and Arabic commentary support.',
  },
  {
    id: 'nexus-pes2018',
    title: 'PES 2018',
    titleId: 'BLES02252',
    platform: 'PS3',
    genre: 'Sports',
    rating: 9.2,
    sizeLabel: '7.9 GB',
    sizeMb: 8089,
    language: 'EN / FR / AR',
    modes: 'Single / Master League',
    artKey: 'pes2018',
    catalogCategory: 'homebrew-games',
    summary: 'Pro Evolution Soccer classic ready for option files and 2025/2026 kit mods.',
  },
  {
    id: 'nexus-nfsmw',
    title: 'Need for Speed: Most Wanted',
    titleId: 'BLES01659',
    platform: 'PS3',
    genre: 'Racing',
    rating: 9.2,
    sizeLabel: '5.8 GB',
    sizeMb: 5939,
    language: 'EN / FR',
    modes: 'Single / Online',
    artKey: 'nfsmw',
    catalogCategory: 'homebrew-games',
    summary: 'Fairhaven open-world street racing with custom car physics and unlocked vehicles.',
  },
  {
    id: 'nexus-spiderman',
    title: 'Marvel Spider-Man',
    titleId: 'BLUS31416',
    platform: 'PS3',
    genre: 'Action',
    rating: 9.1,
    sizeLabel: '11.2 GB',
    sizeMb: 11468,
    language: 'EN / FR',
    modes: 'Single Player',
    artKey: 'spiderman',
    catalogCategory: 'homebrew-games',
    summary: 'Web-swinging action adventure with suit pack mods and 720p sharpening.',
  },
];

export function mockGameToCatalogItem(g: NexusMockGame): CatalogItem {
  return {
    id: g.id,
    title: g.title,
    titleAr: g.title,
    titleId: g.titleId,
    category: g.catalogCategory,
    systemLabel: `${g.platform} · ${g.genre}`,
    region: 'EUR',
    formats: ['ISO', 'PKG', 'JB'],
    firmware: 'CFW & HEN',
    sizeMb: g.sizeMb,
    version: '01.00',
    streamable: true,
    coverAccent: '#00a8ff',
    summaryAr: g.summary,
    sourceNote: `/net0/PS3ISO/${g.title.replace(/[^A-Za-z0-9_.-]+/g, '_')}.iso`,
    arcadeGameId: g.genre === 'Racing' ? 'breaker' : g.genre === 'Shooter' ? 'shooter' : 'snake',
    defaultMods: [
      { id: `${g.id}-60fps`, label: 'Unlock 60 FPS Patch', description: 'EBOOT frame-rate patch for smooth gameplay.', type: 'EBOOT', enabled: true },
      { id: `${g.id}-hd`, label: 'HD Texture Enhancement', description: 'Sharpens shadows & HUD assets.', type: 'CONFIG', enabled: false },
    ],
  };
}

export interface NexusAppMock {
  id: string;
  name: string;
  category: 'Emulators' | 'Tools' | 'Multimedia' | 'Utilities';
  rating: number;
  sizeMb: number;
  description: string;
  iconKey:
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
  targetSection?: NexusSectionId;
}

export const NEXUS_APPS_MOCK: NexusAppMock[] = [
  { id: 'app-retroarch', name: 'RetroArch', category: 'Emulators', rating: 4.9, sizeMb: 52, description: 'RetroArch - Multi-system emulator with enhanced features and shaders support.' , iconKey: 'retroarch', targetSection: 'library' },
  { id: 'app-dolphin', name: 'Dolphin Emulator', category: 'Emulators', rating: 4.8, sizeMb: 28, description: 'Dolphin Emulator - GameCube & Wii high-definition emulation bridge.', iconKey: 'dolphin' },
  { id: 'app-pcsx2', name: 'PCSX2', category: 'Emulators', rating: 4.8, sizeMb: 25, description: 'PCSX2 - PlayStation 2 compatibility core & VMC memory card manager.', iconKey: 'pcsx2' },
  { id: 'app-ppsspp', name: 'PPSSPP', category: 'Emulators', rating: 4.7, sizeMb: 12, description: 'PPSSPP - PlayStation Portable ISO & CSO instant launcher.', iconKey: 'ppsspp' },
  { id: 'app-epsxe', name: 'ePSXe', category: 'Emulators', rating: 4.7, sizeMb: 8, description: 'ePSXe - Enhanced PS1 BIN/CUE & CHD compatibility engine.', iconKey: 'epsxe' },
  { id: 'app-vita3k', name: 'Vita3K', category: 'Emulators', rating: 4.6, sizeMb: 18, description: 'Vita3K - Experimental handheld bridge and PKG utility.', iconKey: 'vita3k' },
  { id: 'app-vlc', name: 'VLC Media Player', category: 'Multimedia', rating: 4.8, sizeMb: 22, description: 'VLC Media Player - Hardware accelerated MKV, MP4, and LAN media playback.', iconKey: 'vlc' },
  { id: 'app-filemgr', name: 'File Manager', category: 'Tools', rating: 4.7, sizeMb: 15, description: 'Universal File Manager - Browse /dev_hdd0/, NTFS USB, and ps3netsrv shares.', iconKey: 'filemanager', targetSection: 'files' },
  { id: 'app-browser', name: 'Web Browser', category: 'Utilities', rating: 4.9, sizeMb: 10, description: 'Web Browser - Direct access to webMAN MOD, GitHub Releases, and feeds.', iconKey: 'browser', targetSection: 'network' },
  { id: 'app-capture', name: 'Capture Manager', category: 'Tools', rating: 4.6, sizeMb: 14, description: 'Capture Manager - XMB screenshot & gameplay recording utility.', iconKey: 'capture' },
  { id: 'app-hen', name: 'HEN Toolbox', category: 'Tools', rating: 4.8, sizeMb: 6, description: 'HEN Toolbox - CFW & PS3HEN quick payloads, syscalls & fan presets.', iconKey: 'hen', targetSection: 'system' },
  { id: 'app-showtime', name: 'Showtime', category: 'Multimedia', rating: 4.7, sizeMb: 12, description: 'Showtime (Movian) - PS3 native home theater & network streaming player.', iconKey: 'showtime' },
  { id: 'app-spotify', name: 'Spotify', category: 'Multimedia', rating: 4.5, sizeMb: 10, description: 'Spotify - Background XMB music streaming companion.', iconKey: 'spotify' },
  { id: 'app-youtube', name: 'YouTube', category: 'Multimedia', rating: 4.9, sizeMb: 14, description: 'YouTube - Ad-free PS3 homebrew 1080p video client.', iconKey: 'youtube' },
  { id: 'app-netflix', name: 'Netflix', category: 'Multimedia', rating: 4.8, sizeMb: 16, description: 'Netflix - PS3 NoPSN patched streaming app PKG.', iconKey: 'netflix' },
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
  { label: 'Performance Booster', target: 'system' },
  { label: 'Fan Control', target: 'system' },
  { label: 'Temperature Monitor', target: 'system' },
];

export interface NexusDownloadMock {
  id: string;
  title: string;
  platform: string;
  sizeLabel: string;
  source: string;
  progress: number;
  speedLabel: string;
  timeLeft: string;
  status: 'downloading' | 'complete' | 'waiting' | 'paused';
  barColor: 'green' | 'cyan' | 'purple' | 'amber' | 'slate';
  artKey: NexusMockGame['artKey'];
}

export const NEXUS_DOWNLOADS_MOCK: NexusDownloadMock[] = [
  {
    id: 'dl-gtav',
    title: 'Grand Theft Auto V',
    platform: 'PS3',
    sizeLabel: '18.7 GB',
    source: 'NEXUS Server',
    progress: 72,
    speedLabel: '112.3 MB/s',
    timeLeft: '00:12:45',
    status: 'downloading',
    barColor: 'green',
    artKey: 'gtav',
  },
  {
    id: 'dl-gow3',
    title: 'God of War III',
    platform: 'PS3',
    sizeLabel: '14.6 GB',
    source: 'NEXUS Server',
    progress: 45,
    speedLabel: '95.7 MB/s',
    timeLeft: '00:10:20',
    status: 'downloading',
    barColor: 'cyan',
    artKey: 'gow3',
  },
  {
    id: 'dl-tlou',
    title: 'The Last of Us',
    platform: 'PS3',
    sizeLabel: '36.2 GB',
    source: 'NEXUS Server',
    progress: 28,
    speedLabel: '88.9 MB/s',
    timeLeft: '00:28:17',
    status: 'downloading',
    barColor: 'purple',
    artKey: 'tlou',
  },
  {
    id: 'dl-rdr',
    title: 'Red Dead Redemption',
    platform: 'PS3',
    sizeLabel: '12.5 GB',
    source: 'NEXUS Server',
    progress: 100,
    speedLabel: '128.5 MB/s',
    timeLeft: '00:00:00',
    status: 'complete',
    barColor: 'amber',
    artKey: 'rdr',
  },
  {
    id: 'dl-fifa23',
    title: 'FIFA 23',
    platform: 'PS3',
    sizeLabel: '8.9 GB',
    source: 'NEXUS Server',
    progress: 0,
    speedLabel: '0 MB/s',
    timeLeft: '--:--:--',
    status: 'waiting',
    barColor: 'slate',
    artKey: 'fifa23',
  },
];

export interface NexusPkgMock {
  id: string;
  title: string;
  titleId: string;
  rating: number;
  sizeLabel: string;
  sizeMb: number;
  category: 'Games' | 'Apps' | 'DLC' | 'Updates' | 'Tools';
  artKey: NexusMockGame['artKey'];
}

export const NEXUS_PKG_MOCK: NexusPkgMock[] = [
  { id: 'pkg-gtav', title: 'Grand Theft Auto V', titleId: 'NPUB31154', rating: 9.8, sizeLabel: '18.5 GB', sizeMb: 18944, category: 'Games', artKey: 'gtav' },
  { id: 'pkg-tlou', title: 'The Last of Us', titleId: 'NPUA80960', rating: 9.7, sizeLabel: '40.2 GB', sizeMb: 41164, category: 'Games', artKey: 'tlou' },
  { id: 'pkg-gow3', title: 'God of War III', titleId: 'NPUA70080', rating: 9.7, sizeLabel: '35.6 GB', sizeMb: 36454, category: 'Games', artKey: 'gow3' },
  { id: 'pkg-rdr', title: 'Red Dead Redemption', titleId: 'NPUB30638', rating: 9.6, sizeLabel: '12.8 GB', sizeMb: 13107, category: 'Games', artKey: 'rdr' },
  { id: 'pkg-uncharted3', title: 'Uncharted 3', titleId: 'NPUA80850', rating: 9.5, sizeLabel: '30.4 GB', sizeMb: 31129, category: 'Games', artKey: 'uncharted3' },
  { id: 'pkg-spiderman2', title: 'Spider-Man 2', titleId: 'NPUB31410', rating: 9.5, sizeLabel: '27.3 GB', sizeMb: 27955, category: 'Games', artKey: 'spiderman' },
  { id: 'pkg-mw3', title: 'Call of Duty: MW3', titleId: 'NPUB30838', rating: 9.4, sizeLabel: '20.1 GB', sizeMb: 20582, category: 'Games', artKey: 'mw3' },
  { id: 'pkg-fifa23', title: 'FIFA 23', titleId: 'NPUB31890', rating: 9.4, sizeLabel: '16.7 GB', sizeMb: 17100, category: 'Games', artKey: 'fifa23' },
];

export interface NexusModMock {
  id: string;
  title: string;
  titleId: string;
  rating: number;
  category: 'Graphics' | 'Cars' | 'Characters' | 'Maps';
  sizeLabel: string;
  version: string;
  description: string;
  artKey: NexusMockGame['artKey'];
}

export const NEXUS_MODS_MOCK: NexusModMock[] = [
  {
    id: 'mod-gtav-ultra',
    title: 'GTA V Ultra Mod',
    titleId: 'BLES01807',
    rating: 4.9,
    category: 'Graphics',
    sizeLabel: '8.7 GB',
    version: '2.0',
    description: 'Mod graphique ultime pour GTA V avec textures HD, véhicules rares et gameplay amélioré.',
    artKey: 'gtav',
  },
  {
    id: 'mod-cars',
    title: 'Realistic Cars Pack',
    titleId: 'BLES01807',
    rating: 4.8,
    category: 'Cars',
    sizeLabel: '2.4 GB',
    version: '3.4',
    description: 'High-poly supercars, realistic engine audio & handling physics overhaul for PS3.',
    artKey: 'cars',
  },
  {
    id: 'mod-gow3-hd',
    title: 'God of War III HD',
    titleId: 'BCES00510',
    rating: 4.9,
    category: 'Graphics',
    sizeLabel: '4.1 GB',
    version: '1.8',
    description: 'Enhanced Olympus lighting, 60 FPS unlock & sharp Kratos armor textures.',
    artKey: 'gow3',
  },
  {
    id: 'mod-spiderman',
    title: 'Spider-Man MOD',
    titleId: 'BLUS31416',
    rating: 4.8,
    category: 'Characters',
    sizeLabel: '1.9 GB',
    version: '2.2',
    description: 'Symbiote, Iron Spider & Movie Suits Pack with faster web-swing physics.',
    artKey: 'spiderman',
  },
  {
    id: 'mod-naruto',
    title: 'Naruto Ultimate MOD',
    titleId: 'BLES01980',
    rating: 4.7,
    category: 'Characters',
    sizeLabel: '3.2 GB',
    version: '4.0',
    description: 'Unlocked roster, custom chakra awakenings & 60fps jutsu effects.',
    artKey: 'naruto',
  },
  {
    id: 'mod-pes2025',
    title: 'PES 2025 MOD',
    titleId: 'BLES02252',
    rating: 4.8,
    category: 'Maps',
    sizeLabel: '5.5 GB',
    version: '2025.2',
    description: 'Full 2025/26 season squads, Champions League stadiums & HD broadcast scoreboards.',
    artKey: 'pes2025',
  },
  {
    id: 'mod-re4-hd',
    title: 'Resident Evil 4 HD',
    titleId: 'NPUB30312',
    rating: 4.7,
    category: 'Graphics',
    sizeLabel: '3.6 GB',
    version: '1.5',
    description: 'Remastered Leon textures, dynamic laser sight & PS3 DualShock 3 aim tuning.',
    artKey: 're4',
  },
  {
    id: 'mod-mw3',
    title: 'COD MW3 MOD',
    titleId: 'BLES01428',
    rating: 4.8,
    category: 'Maps',
    sizeLabel: '2.8 GB',
    version: '1.9',
    description: 'Custom Survival maps, FOV slider & offline bot warfare enhancements.',
    artKey: 'mw3',
  },
];

export interface NexusThemeMock {
  id: string;
  title: string;
  rating: number;
  sizeMb: number;
  category: string;
  resolution: string;
  author: string;
  artKey: NexusMockGame['artKey'];
  presetId: 'obsidian-sapphire' | 'crimson-xmb' | 'emerald-cell' | 'amber-legacy';
}

export const NEXUS_THEMES_MOCK: NexusThemeMock[] = [
  { id: 'thm-galaxy', title: 'Galaxy Nexus', rating: 4.9, sizeMb: 185, category: 'Space / Fantasy', resolution: '4K Ultra HD', author: 'Nexus Team', artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-gow', title: 'God of War', rating: 4.9, sizeMb: 210, category: 'Action / Dark', resolution: '4K Ultra HD', author: 'Nexus Team', artKey: 'gow3', presetId: 'crimson-xmb' },
  { id: 'thm-gtav', title: 'GTA V Theme', rating: 4.8, sizeMb: 175, category: 'Urban / Neon', resolution: '1080p HD', author: 'Nexus Team', artKey: 'gtav', presetId: 'emerald-cell' },
  { id: 'thm-spiderman', title: 'Spider-Man', rating: 4.8, sizeMb: 160, category: 'Marvel / Hero', resolution: '4K Ultra HD', author: 'Nexus Team', artKey: 'spiderman', presetId: 'crimson-xmb' },
  { id: 'thm-naruto', title: 'Naruto Shippuden', rating: 4.9, sizeMb: 180, category: 'Anime / Fire', resolution: '4K Ultra HD', author: 'Nexus Team', artKey: 'naruto', presetId: 'amber-legacy' },
  { id: 'thm-tlou', title: 'The Last of Us', rating: 4.9, sizeMb: 190, category: 'Survival / Cinematic', resolution: '1080p HD', author: 'Nexus Team', artKey: 'tlou', presetId: 'emerald-cell' },
];

export interface NexusSaveMock {
  id: string;
  title: string;
  titleId: string;
  slot: number;
  progress: number;
  sizeLabel: string;
  lastModified: string;
  region: string;
  artKey: NexusMockGame['artKey'];
  locked?: boolean;
}

export const NEXUS_SAVES_MOCK: NexusSaveMock[] = [
  { id: 'save-gtav', title: 'Grand Theft Auto V', titleId: 'BLES01807', slot: 1, progress: 68, sizeLabel: '12.5 MB', lastModified: '15/12/2026 00:45', region: 'EUR', artKey: 'gtav' },
  { id: 'save-gow3', title: 'God of War III', titleId: 'BCES00510', slot: 1, progress: 45, sizeLabel: '10.8 MB', lastModified: '14/12/2026 22:30', region: 'EUR', artKey: 'gow3' },
  { id: 'save-tlou', title: 'The Last of Us', titleId: 'BCES01584', slot: 1, progress: 72, sizeLabel: '14.2 MB', lastModified: '14/12/2026 20:17', region: 'EUR', artKey: 'tlou' },
  { id: 'save-sp2', title: 'Spider-Man 2', titleId: 'BLUS31416', slot: 1, progress: 90, sizeLabel: '11.1 MB', lastModified: '14/12/2026 18:50', region: 'USA', artKey: 'spiderman' },
  { id: 'save-fifa23', title: 'FIFA 23', titleId: 'NPUB31890', slot: 1, progress: 67, sizeLabel: '9.7 MB', lastModified: '13/12/2026 21:12', region: 'ALL', artKey: 'fifa23' },
];

export interface NexusFileEntry {
  id: string;
  name: string;
  size: string;
  type: 'Folder' | 'PKG' | 'ISO' | 'ZIP' | 'PUP' | 'ROM' | 'BIN';
  date: string;
  version?: string;
  status?: string;
  artKey?: NexusMockGame['artKey'];
  path: string;
}

export const NEXUS_FILES_MOCK: NexusFileEntry[] = [
  { id: 'f-games', name: 'Games', size: '--', type: 'Folder', date: '15/12/2026 01:10', path: '/dev_hdd0/Games/' },
  { id: 'f-pkg', name: 'PKG', size: '--', type: 'Folder', date: '14/12/2026 22:45', path: '/dev_hdd0/PKG/' },
  { id: 'f-iso', name: 'ISO', size: '--', type: 'Folder', date: '14/12/2026 20:30', path: '/dev_hdd0/ISO/' },
  { id: 'f-mods', name: 'Mods', size: '--', type: 'Folder', date: '13/12/2026 12:18', path: '/dev_hdd0/Mods/' },
  { id: 'f-themes', name: 'Themes', size: '--', type: 'Folder', date: '12/12/2026 17:33', path: '/dev_hdd0/Themes/' },
  { id: 'f-gtav-pkg', name: 'Grand Theft Auto V.pkg', size: '12.4 GB', type: 'PKG', date: '15/12/2026 00:12', version: '1.27', status: 'Installed', artKey: 'gtav', path: '/dev_hdd0/Grand Theft Auto V.pkg' },
  { id: 'f-gow3-iso', name: 'God of War III.iso', size: '7.3 GB', type: 'ISO', date: '14/12/2026 19:20', version: '1.03', status: 'Mounted', artKey: 'gow3', path: '/dev_hdd0/God of War III.iso' },
  { id: 'f-sm64-zip', name: 'Super Mario 64.zip', size: '128 MB', type: 'ZIP', date: '13/12/2026 16:50', version: '1.00', status: 'Ready', artKey: 'galaxy', path: '/dev_hdd0/Super Mario 64.zip' },
  { id: 'f-pup', name: 'PS3UPDAT.PUP', size: '300 MB', type: 'PUP', date: '12/12/2026 15:40', version: '4.91.2', status: 'Verified', path: '/dev_hdd0/PS3UPDAT.PUP' },
];

export const NEXUS_WIFI_NETWORKS = [
  { ssid: 'NEXUS_NET', security: 'Connected', bars: 4, connected: true },
  { ssid: 'Home_5G', security: 'WPA2', bars: 4, connected: false },
  { ssid: 'Free WiFi', security: 'Open', bars: 3, connected: false },
  { ssid: 'Office_WiFi', security: 'WPA2', bars: 3, connected: false },
  { ssid: 'Algeria_Tech', security: 'WPA2', bars: 4, connected: false },
];

export const NEXUS_BACKUP_GAMES = [
  { id: 'bk-gtav', title: 'GTA V', artKey: 'gtav' as const, sizeGb: 12.4, checked: true },
  { id: 'bk-mw3', title: 'COD MW3', artKey: 'mw3' as const, sizeGb: 11.7, checked: true },
  { id: 'bk-sp2', title: 'SPIDER-MAN 2', artKey: 'spiderman' as const, sizeGb: 9.8, checked: true },
  { id: 'bk-gow3', title: 'GOD OF WAR III', artKey: 'gow3' as const, sizeGb: 14.6, checked: true },
  { id: 'bk-fifa23', title: 'FIFA 23', artKey: 'fifa23' as const, sizeGb: 8.9, checked: true },
  { id: 'bk-tlou', title: 'THE LAST OF US', artKey: 'tlou' as const, sizeGb: 18.2, checked: true },
  { id: 'bk-rdr', title: 'RED DEAD REDEMPTION', artKey: 'rdr' as const, sizeGb: 12.5, checked: true },
  { id: 'bk-u3', title: 'UNCHARTED 3', artKey: 'uncharted3' as const, sizeGb: 15.1, checked: true },
];

export const NEXUS_RECENT_BACKUPS = [
  { id: 'rb-1', name: 'GTA V - Backup_20261215_0100.zip', size: '12.4 GB', date: '15/12/2026' },
  { id: 'rb-2', name: 'COD MW3 - Backup_20261214_2245.zip', size: '11.7 GB', date: '14/12/2026' },
  { id: 'rb-3', name: 'PS3 System - Backup_20261213_1910.zip', size: '8.9 GB', date: '13/12/2026' },
];
