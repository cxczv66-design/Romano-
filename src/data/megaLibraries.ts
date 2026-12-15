import type { CatalogItem, ItemCategory, PackageFormat, RegionCode, ThemePresetId } from '../types/ps3';
import type { NexusMockGame } from './nexusMockData';

export interface MegaGitHubSource {
  id: string;
  repo: string;
  name: string;
  domain: 'games' | 'apps' | 'tools' | 'mods' | 'themes';
  category: ItemCategory;
  description: string;
  url: string;
}

export const MEGA_GITHUB_SOURCES: MegaGitHubSource[] = [
  {
    id: 'gh-webman',
    repo: 'aldostools/webMAN-MOD',
    name: 'webMAN MOD (All Versions)',
    domain: 'tools',
    category: 'apps',
    description: 'Essential PS3 background plugin: ps3netsrv, FTP, dynamic fan control, XMB mount & ISO/PKG launcher.',
    url: 'https://github.com/aldostools/webMAN-MOD/releases',
  },
  {
    id: 'gh-irisman',
    repo: 'aldostools/IRISMAN',
    name: 'IRISMAN File & ISO Manager',
    domain: 'tools',
    category: 'apps',
    description: 'NTFS/exFAT file manager, ISO builder, Mamba payload & fan control tool.',
    url: 'https://github.com/aldostools/IRISMAN/releases',
  },
  {
    id: 'gh-apollo',
    repo: 'bucanero/apollo-ps3',
    name: 'Apollo Save Tool PS3',
    domain: 'tools',
    category: 'apps',
    description: 'Save game & trophy manager with resigning, cheat patches, and USB/HDD backup.',
    url: 'https://github.com/bucanero/apollo-ps3/releases',
  },
  {
    id: 'gh-pkgi',
    repo: 'bucanero/pkgi-ps3',
    name: 'PKGi PS3 Open Client',
    domain: 'apps',
    category: 'apps',
    description: 'Direct PKG downloader & TSV/JSON database manager for CFW/HEN.',
    url: 'https://github.com/bucanero/pkgi-ps3/releases',
  },
  {
    id: 'gh-artemis',
    repo: 'bucanero/artemis-ps3',
    name: 'Artemis PS3 Cheat & Mod Engine',
    domain: 'mods',
    category: 'apps',
    description: 'Real-time memory cheat & mod code engine (.ncl database) with PS3MAPI hooks.',
    url: 'https://github.com/bucanero/artemis-ps3/releases',
  },
  {
    id: 'gh-managunz',
    repo: 'Zarh/ManaGunZ',
    name: 'ManaGunZ Backup & PS2 Config Manager',
    domain: 'tools',
    category: 'apps',
    description: '3D game backup manager with built-in PS2 CONFIG compatibility database.',
    url: 'https://github.com/Zarh/ManaGunZ/releases',
  },
  {
    id: 'gh-retroarch',
    repo: 'libretro/RetroArch',
    name: 'RetroArch Multi-System Emulator',
    domain: 'games',
    category: 'retro',
    description: 'NES, SNES, GBA, Genesis, Arcade FBNeo, PS1, and N64 cores.',
    url: 'https://github.com/libretro/RetroArch/releases',
  },
  {
    id: 'gh-pkgmgr',
    repo: 'HunterBowTen/ps3-pkg-manager',
    name: 'PS3 Homebrew Catalog & PKG Manager',
    domain: 'apps',
    category: 'apps',
    description: 'PSL1GHT homebrew catalog JSON & SHA-256 package installer.',
    url: 'https://github.com/HunterBowTen/ps3-pkg-manager/releases',
  },
  {
    id: 'gh-resources',
    repo: 'aldostools/Resources',
    name: 'Aldostools PS3 Tools & WebApps Pack',
    domain: 'tools',
    category: 'apps',
    description: 'Complete collection of PS3 Tools, PARAM.SFO editors, PKG builders, and multiMAN resources.',
    url: 'https://github.com/aldostools/Resources/releases',
  },
  {
    id: 'gh-themes',
    repo: 'PS3-Pro/Themes',
    name: 'PS3-Pro XMB Themes Archive',
    domain: 'themes',
    category: 'themes',
    description: 'Collection of dynamic & static .p3t and .pkg XMB themes.',
    url: 'https://github.com/PS3-Pro/Themes',
  },
  {
    id: 'gh-xmb-pack',
    repo: 'JMRDev0/XMB-PS3-Icons-Sounds-Pack',
    name: 'XMB Icons & Sounds 4K Pack',
    domain: 'themes',
    category: 'themes',
    description: 'Authentic high-resolution XMB icons, fonts, and wave sound assets.',
    url: 'https://github.com/JMRDev0/XMB-PS3-Icons-Sounds-Pack',
  },
  {
    id: 'gh-openlara',
    repo: 'XProger/OpenLara',
    name: 'OpenLara Open Engine',
    domain: 'games',
    category: 'homebrew-games',
    description: 'Open-source 60fps classic 3D adventure engine.',
    url: 'https://github.com/XProger/OpenLara/releases',
  },
  {
    id: 'gh-devilutionx',
    repo: 'diasurgical/devilutionX',
    name: 'DevilutionX RPG Engine',
    domain: 'games',
    category: 'homebrew-games',
    description: 'HD widescreen open-source classic ARPG engine port.',
    url: 'https://github.com/diasurgical/devilutionX/releases',
  },
];

export interface MegaAppToolEntry {
  id: string;
  name: string;
  category: 'Emulators' | 'Tools' | 'Multimedia' | 'Utilities';
  rating: number;
  sizeMb: number;
  versions: string[];
  repoSlug: string;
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
}

export const MEGA_APPS_AND_TOOLS_LIBRARY: MegaAppToolEntry[] = [
  { id: 'mega-webman', name: 'webMAN MOD Full / Lite', category: 'Tools', rating: 4.9, sizeMb: 18, versions: ['v1.47.46 Full', 'v1.47.46 Lite', 'v1.47.45', 'v1.47.44', 'v1.47.41'], repoSlug: 'aldostools/webMAN-MOD', iconKey: 'hen', description: 'Background XMB plugin with ps3netsrv, FTP, dynamic fan curve, LED & Cobra payload control.' },
  { id: 'mega-multiman', name: 'multiMAN (mmCM) Stealth', category: 'Tools', rating: 4.9, sizeMb: 42, versions: ['v04.85.01 BASE', 'v04.85.01 Stealth', 'v04.82.00 FULL', 'v04.81.02'], repoSlug: 'aldostools/Resources', iconKey: 'filemanager', description: 'Classic PS3 all-in-one file manager, Blu-ray ISO dumper, and dual-pane dev_hdd0 explorer.' },
  { id: 'mega-irisman', name: 'IRISMAN NTFS / exFAT', category: 'Tools', rating: 4.8, sizeMb: 22, versions: ['v4.91', 'v4.90', 'v4.89', 'v4.88', 'v4.84'], repoSlug: 'aldostools/IRISMAN', iconKey: 'filemanager', description: 'Full NTFS/exFAT USB manager, ISO splitter/rebuilder, and direct fan speed override.' },
  { id: 'mega-managunz', name: 'ManaGunZ + PS2 Configs', category: 'Tools', rating: 4.8, sizeMb: 38, versions: ['v1.41', 'v1.40', 'v1.39', 'v1.37'], repoSlug: 'Zarh/ManaGunZ', iconKey: 'capture', description: 'Backup launcher with 3D coverflow and complete PS2 Classics CONFIG repair database.' },
  { id: 'mega-apollo', name: 'Apollo Save Tool PS3', category: 'Utilities', rating: 4.9, sizeMb: 24, versions: ['v2.0.0', 'v1.8.4', 'v1.8.0', 'v1.7.0', 'v1.5.2'], repoSlug: 'bucanero/apollo-ps3', iconKey: 'hen', description: 'Download, resign, unlock trophies, and patch PS3/PS2/PS1 game saves directly on console.' },
  { id: 'mega-pkgi', name: 'PKGi PS3 Store Client', category: 'Utilities', rating: 4.8, sizeMb: 15, versions: ['v1.2.4', 'v1.2.3', 'v1.2.2', 'v1.1.9'], repoSlug: 'bucanero/pkgi-ps3', iconKey: 'browser', description: 'Direct console repository downloader with TSV/JSON parsing and background queueing.' },
  { id: 'mega-artemis', name: 'Artemis PS3 Cheat Engine', category: 'Tools', rating: 4.8, sizeMb: 12, versions: ['r6.3', 'r6.2', 'r6.0', 'r5.0'], repoSlug: 'bucanero/artemis-ps3', iconKey: 'hen', description: 'Real-time memory patcher & .ncl cheat code library for thousands of PS3 titles.' },
  { id: 'mega-prepiso', name: 'prepISO (NTFS/exFAT Scanner)', category: 'Tools', rating: 4.8, sizeMb: 4, versions: ['v1.34', 'v1.32', 'v1.30', 'v1.28'], repoSlug: 'aldostools/webMAN-MOD', iconKey: 'filemanager', description: 'Generates instant NTFS/exFAT .ntfs[PS3ISO] descriptors for webMAN MOD XMB mounting.' },
  { id: 'mega-ps3hen', name: 'PS3HEN Official + HFW 4.91.2', category: 'Tools', rating: 4.9, sizeMb: 14, versions: ['v3.3.0 (4.91)', 'v3.2.2 (4.90)', 'v3.1.1 (4.89)', 'v3.0.3 (4.88)'], repoSlug: 'PS3Xploit/PS3HEN', iconKey: 'hen', description: 'Homebrew Enabler payload for SuperSlim & 3000-series PS3 consoles.' },
  { id: 'mega-evilnat', name: 'Evilnat CFW Cobra 8.5 Toolbox', category: 'Tools', rating: 4.9, sizeMb: 28, versions: ['4.91.2 PEX', '4.91.2 CEX', '4.91.2 DEX', '4.90 Evilnat', '4.84.2 Rebug'], repoSlug: 'aldostools/Resources', iconKey: 'hen', description: 'xai_plugin utilities for CFW Evilnat: Syscalls toggle, OC RSX clocks, QA Flags, & LV2 dumps.' },
  { id: 'mega-retroarch', name: 'RetroArch CE Complete Cores', category: 'Emulators', rating: 4.9, sizeMb: 52, versions: ['v1.19.1 CE', 'v1.18.0', 'v1.16.0', 'v1.9.0 Salamander'], repoSlug: 'libretro/RetroArch', iconKey: 'retroarch', description: 'Unified Libretro emulator suite with 40+ console/arcade cores and CRT shaders.' },
  { id: 'mega-ppsspp', name: 'PPSSPP & PSP Remaster Bridge', category: 'Emulators', rating: 4.7, sizeMb: 19, versions: ['v1.17.1', 'v1.16.6', 'v1.15.4'], repoSlug: 'libretro/RetroArch', iconKey: 'ppsspp', description: 'PlayStation Portable ISO/CSO launcher & PSP Minis compatibility bridge.' },
  { id: 'mega-ps2classics', name: 'PS2 Classics GUI & Placeholder', category: 'Emulators', rating: 4.8, sizeMb: 36, versions: ['v2.2.3 GUI', 'v2.1.0', 'v1.02 Placeholder'], repoSlug: 'aldostools/Resources', iconKey: 'pcsx2', description: 'Encrypt PS2 ISO.BIN.ENC with official Sony compatibility CONFIG database.' },
  { id: 'mega-epsxe', name: 'ePSXe / PCSX-ReARMed Core', category: 'Emulators', rating: 4.7, sizeMb: 14, versions: ['v2.0.15', 'v1.9.40', 'Libretro PS1'], repoSlug: 'libretro/RetroArch', iconKey: 'epsxe', description: 'PS1 BIN/CUE & CHD high-accuracy emulator with bilinear smoothing.' },
  { id: 'mega-fbneo', name: 'FinalBurn Neo Arcade Suite', category: 'Emulators', rating: 4.9, sizeMb: 64, versions: ['v1.0.0.3', 'v1.0.0.2', 'v0.2.97.44'], repoSlug: 'libretro/RetroArch', iconKey: 'retroarch', description: 'CPS1, CPS2, CPS3, NeoGeo MVS/AES, and classic arcade romset engine.' },
  { id: 'mega-snes9x', name: 'Snes9x Next & Mednafen Pack', category: 'Emulators', rating: 4.8, sizeMb: 29, versions: ['v1.62.3', 'v1.60', 'v1.58'], repoSlug: 'libretro/RetroArch', iconKey: 'dolphin', description: 'Super Nintendo, NES FCEUmm, Game Boy Advance mGBA, and Sega Genesis Plus GX.' },
  { id: 'mega-scummvm', name: 'ScummVM PS3 Port', category: 'Emulators', rating: 4.7, sizeMb: 78, versions: ['v2.8.1', 'v2.7.0', 'v2.6.1'], repoSlug: 'libretro/RetroArch', iconKey: 'vita3k', description: 'Classic adventure & DOS point-and-click engine for PS3.' },
  { id: 'mega-movian', name: 'Movian (Showtime) Home Theater', category: 'Multimedia', rating: 4.8, sizeMb: 31, versions: ['v5.0.720', 'v5.0.546', 'v4.8.200'], repoSlug: 'andoma/movian', iconKey: 'showtime', description: 'Full HD MKV/MP4/HLS streaming player with SMB/ps3netsrv LAN shares.' },
  { id: 'mega-ps3tools', name: 'Aldostools PS3 Tools Collection', category: 'Tools', rating: 4.9, sizeMb: 96, versions: ['v4.8.1 Full', 'v4.8.0', 'v4.7.6'], repoSlug: 'aldostools/Resources', iconKey: 'hen', description: 'PKG ContentID, PARAM.SFO Editor, ps3netsrv, Bruteforce Save Data, & EBOOT Resigner.' },
  { id: 'mega-trueancestor', name: 'TrueAncestor PKG & Backup Repacker', category: 'Tools', rating: 4.7, sizeMb: 16, versions: ['v2.45 Repacker', 'v2.30', 'v2.20 EDAT'], repoSlug: 'aldostools/Resources', iconKey: 'capture', description: 'Retail/Debug PKG unpacking, RAP/EDAT signing, and backup injection.' },
  { id: 'mega-ccapi', name: 'CCAPI / PS3MAPI Real-Time Debugger', category: 'Utilities', rating: 4.8, sizeMb: 9, versions: ['v2.80 Rev11', 'v2.70', 'PS3MAPI 1.2.4'], repoSlug: 'aldostools/webMAN-MOD', iconKey: 'browser', description: 'Real-time memory peek/poke, SPRX injection, Console ID spoofing & LED control.' },
  { id: 'mega-sen-enabler', name: 'SEN Enabler & PSNpatch Utility', category: 'Utilities', rating: 4.7, sizeMb: 11, versions: ['v6.2.7', 'v6.2.6', 'PSNpatch 2017.02B'], repoSlug: 'aldostools/Resources', iconKey: 'hen', description: 'Clear history, disable CFW syscalls, and protect console ID before network sync.' },
  { id: 'mega-youtube', name: 'YouTube & Twitch NoPSN Clients', category: 'Multimedia', rating: 4.8, sizeMb: 18, versions: ['v3.03 NoPSN', 'v3.02', 'v2.01'], repoSlug: 'PS3-Pro/Themes', iconKey: 'youtube', description: 'Patched streaming media clients for CFW & HEN consoles without PSN sign-in.' },
  { id: 'mega-vlc-net', name: 'VLC & LAN Media Receiver', category: 'Multimedia', rating: 4.7, sizeMb: 22, versions: ['v3.0.21', 'v3.0.18'], repoSlug: 'andoma/movian', iconKey: 'vlc', description: 'Network DLNA/UPnP receiver and audio/video decoder bridge.' },
];

export interface MegaModEntry {
  id: string;
  title: string;
  titleId: string;
  rating: number;
  category: 'Graphics' | 'Cars' | 'Characters' | 'Maps';
  sizeLabel: string;
  versions: string[];
  modType: 'SPRX' | 'EBOOT' | 'CONFIG' | 'SAVE' | 'TEXTURE';
  description: string;
  artKey: NexusMockGame['artKey'];
}

export const MEGA_MODS_LIBRARY: MegaModEntry[] = [
  { id: 'm-gtav-ultra', title: 'GTA V Ultra Mod + NaturalVision', titleId: 'BLES01807', rating: 4.9, category: 'Graphics', sizeLabel: '8.7 GB', versions: ['v2.0 Ultra', 'v1.8 Performance', 'v1.5 Classic', 'v1.0 Base'], modType: 'SPRX', description: 'Complete HD textures, ray-tinted weather shaders, 4K skybox & rare vehicle spawns.', artKey: 'gtav' },
  { id: 'm-gtav-cars', title: 'GTA V Realistic Supercars Pack', titleId: 'BLES01807', rating: 4.8, category: 'Cars', sizeLabel: '2.4 GB', versions: ['v3.4 Complete', 'v3.0 JDM/Euro', 'v2.5 Pack', 'v1.2 Starter'], modType: 'CONFIG', description: 'High-poly hypercars, tuned handling.dat physics, and custom exhaust sound banks.', artKey: 'cars' },
  { id: 'm-gtav-lexicon', title: 'GTA V Lexicon / Serendipity SPRX Menu', titleId: 'BLES01807', rating: 4.9, category: 'Characters', sizeLabel: '145 MB', versions: ['v5.2 CEX/DEX', 'v5.0 HEN Safe', 'v4.8 Offline'], modType: 'SPRX', description: 'Full offline mod menu with model changer, teleport, vehicle spawner & weather control.', artKey: 'gtav' },
  { id: 'm-gow3-hd', title: 'God of War III 60FPS & 4K Armor', titleId: 'BCES00510', rating: 4.9, category: 'Graphics', sizeLabel: '4.1 GB', versions: ['v1.8 60FPS', 'v1.5 Olympus HD', 'v1.0 Base'], modType: 'EBOOT', description: 'Unlocked frame rate EBOOT patch, sharpened Kratos armor & enhanced volumetric embers.', artKey: 'gow3' },
  { id: 'm-tlou-remaster', title: 'The Last of Us 60FPS + Survival Config', titleId: 'BCES01584', rating: 4.9, category: 'Graphics', sizeLabel: '3.2 GB', versions: ['v2.4 Pro', 'v2.0 EBOOT', 'v1.1 Classic'], modType: 'EBOOT', description: 'Frame pacing patch, weapon reticle overhaul & unlocked Grounded+ chapters.', artKey: 'tlou' },
  { id: 'm-rdr-undead', title: 'Red Dead Redemption 720p Crisp + Horses', titleId: 'BLES00680', rating: 4.8, category: 'Graphics', sizeLabel: '1.8 GB', versions: ['v1.6 GOTY', 'v1.3 Crisp', 'v1.0'], modType: 'EBOOT', description: 'Removes QAA blur filter, boosts draw distance & adds Apocalypse War Horses offline.', artKey: 'rdr' },
  { id: 'm-spiderman-suits', title: 'Spider-Man Symbiote & Movie Suits', titleId: 'BLUS31416', rating: 4.8, category: 'Characters', sizeLabel: '1.9 GB', versions: ['v2.2 NoWayHome', 'v2.0 Symbiote', 'v1.4 Classic'], modType: 'TEXTURE', description: '24 high-res suits with faster web-swing momentum and night city lighting.', artKey: 'spiderman' },
  { id: 'm-naruto-storm', title: 'Naruto Storm Revolution Ultimate Roster', titleId: 'BLES01980', rating: 4.7, category: 'Characters', sizeLabel: '3.2 GB', versions: ['v4.0 Boruto Pack', 'v3.2 Shippuden', 'v2.0'], modType: 'SAVE', description: '100% unlocked characters, custom chakra aura colors & 60fps awakening effects.', artKey: 'naruto' },
  { id: 'm-pes2025-option', title: 'PES 2025/2026 Transfers & UCL Stadiums', titleId: 'BLES02252', rating: 4.8, category: 'Maps', sizeLabel: '5.5 GB', versions: ['v2026.1 Winter', 'v2025.2 Summer', 'v2024.4'], modType: 'SAVE', description: 'Full European/Arab league squads, 4K pitch turf, Champions League scoreboards & boots.', artKey: 'pes2025' },
  { id: 'm-fifa23-legacy', title: 'FIFA 23->26 Squads, Kits & Faces Patch', titleId: 'NPUB31890', rating: 4.8, category: 'Maps', sizeLabel: '4.4 GB', versions: ['v26.0 Beta', 'v25.4 Full', 'v24.1', 'v23.0 Base'], modType: 'TEXTURE', description: 'Updated clubs, player ratings, Arabic commentary toggle & broadcast overlays.', artKey: 'fifa23' },
  { id: 'm-re4-hd', title: 'Resident Evil 4 HD Remaster Project', titleId: 'NPUB30312', rating: 4.7, category: 'Graphics', sizeLabel: '3.6 GB', versions: ['v1.5 UHD', 'v1.2 Leon Coat', 'v1.0'], modType: 'TEXTURE', description: 'Restored village textures, sharp laser sight & DualShock 3 aim sensitivity fix.', artKey: 're4' },
  { id: 'm-mw3-bots', title: 'COD MW3 Custom Maps & Bot Warfare', titleId: 'BLES01428', rating: 4.8, category: 'Maps', sizeLabel: '2.8 GB', versions: ['v1.9 Survival+', 'v1.7 BotMod', 'v1.2 FOV'], modType: 'SPRX', description: 'Offline intelligent bots, FOV 90 slider, and custom MW2 ported multiplayer maps.', artKey: 'mw3' },
  { id: 'm-bo2-zombies', title: 'COD Black Ops II Zombies SPRX + 90 FOV', titleId: 'BLES01717', rating: 4.9, category: 'Maps', sizeLabel: '1.1 GB', versions: ['v3.1 Jiggy', 'v2.8 Zombies+', 'v2.0 Clean'], modType: 'SPRX', description: 'LAN Zombies enhancements, Pack-a-Punch custom camos & wide FOV patch.', artKey: 'bo2' },
  { id: 'm-nfsmw-physics', title: 'NFS Most Wanted 2012 Unlocker & Drift', titleId: 'BLES01659', rating: 4.7, category: 'Cars', sizeLabel: '920 MB', versions: ['v2.1 All Cars', 'v1.6 Drift', 'v1.0'], modType: 'CONFIG', description: 'All DLC supercars unlocked, realistic drift grip curve & cops difficulty scaler.', artKey: 'nfsmw' },
  { id: 'm-uncharted3-fps', title: 'Uncharted 3 Crisp Shadows & 60FPS Unlock', titleId: 'BCES01175', rating: 4.8, category: 'Graphics', sizeLabel: '1.4 GB', versions: ['v1.4 GOTY', 'v1.1 EBOOT'], modType: 'EBOOT', description: 'Boosts anisotropic filtering, disables motion blur & enables debug chapter select.', artKey: 'uncharted3' },
  { id: 'm-artemis-master', title: 'Artemis Master Cheat Database (2,400+ Games)', titleId: 'ARTEMIS01', rating: 4.9, category: 'Characters', sizeLabel: '48 MB', versions: ['2026.12 Full', '2025.06 Archive', '2024.01 Base'], modType: 'SAVE', description: 'Complete .ncl memory patch library synced from bucanero/artemis-ps3.', artKey: 'galaxy' },
  { id: 'm-ps2-configs', title: 'PS2 Classics Official CONFIG Archive (1,800+)', titleId: 'PS2U10000', rating: 4.9, category: 'Graphics', sizeLabel: '32 MB', versions: ['v2026 Complete', 'v2024 ManaGunZ'], modType: 'CONFIG', description: 'All GX/NET/SOFT emulator CONFIG patches fixing shadows, slowdowns & widescreen.', artKey: 'galaxy' },
];

export interface MegaThemeEntry {
  id: string;
  title: string;
  rating: number;
  sizeMb: number;
  category: string;
  resolution: '4K Ultra HD' | '1080p HD' | 'Animated P3T' | 'Dynamic PKG';
  author: string;
  tags: ('4K' | 'Animated' | 'Custom' | 'Online' | 'New' | 'Top Rated')[];
  artKey: NexusMockGame['artKey'];
  presetId: ThemePresetId;
}

export const MEGA_THEMES_LIBRARY: MegaThemeEntry[] = [
  { id: 'thm-galaxy', title: 'Galaxy Nexus 4K', rating: 4.9, sizeMb: 185, category: 'Space / Fantasy', resolution: '4K Ultra HD', author: 'Nexus Team', tags: ['4K', 'Animated', 'Top Rated', 'Online'], artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-gow', title: 'God of War Olympus', rating: 4.9, sizeMb: 210, category: 'Action / Dark', resolution: '4K Ultra HD', author: 'Nexus Team', tags: ['4K', 'Top Rated', 'Animated'], artKey: 'gow3', presetId: 'crimson-xmb' },
  { id: 'thm-gtav', title: 'GTA V Los Santos Neon', rating: 4.8, sizeMb: 175, category: 'Urban / Neon', resolution: '1080p HD', author: 'Nexus Team', tags: ['Top Rated', 'Custom'], artKey: 'gtav', presetId: 'emerald-cell' },
  { id: 'thm-spiderman', title: 'Spider-Man Miles 4K', rating: 4.8, sizeMb: 160, category: 'Marvel / Hero', resolution: '4K Ultra HD', author: 'Nexus Team', tags: ['4K', 'New', 'Animated'], artKey: 'spiderman', presetId: 'crimson-xmb' },
  { id: 'thm-naruto', title: 'Naruto Shippuden Chakra', rating: 4.9, sizeMb: 180, category: 'Anime / Fire', resolution: '4K Ultra HD', author: 'Nexus Team', tags: ['4K', 'Animated', 'Top Rated'], artKey: 'naruto', presetId: 'amber-legacy' },
  { id: 'thm-tlou', title: 'The Last of Us Spores', rating: 4.9, sizeMb: 190, category: 'Survival / Cinematic', resolution: 'Dynamic PKG', author: 'Nexus Team', tags: ['Animated', 'Top Rated', 'Online'], artKey: 'tlou', presetId: 'emerald-cell' },
  { id: 'thm-ps3-4k-pro', title: 'PS3 4K Pro Official Skin', rating: 4.9, sizeMb: 240, category: 'System / Coldboot', resolution: 'Dynamic PKG', author: 'PS3-Pro', tags: ['4K', 'Animated', 'Top Rated', 'Online'], artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-obsidian-wave', title: 'Obsidian Sapphire Wave', rating: 4.9, sizeMb: 64, category: 'XMB Native Wave', resolution: 'Animated P3T', author: 'CellXMB Studio', tags: ['4K', 'Animated', 'Custom'], artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-rebug-crimson', title: 'Rebug Crimson Glass XMB', rating: 4.8, sizeMb: 48, category: 'CFW Classic', resolution: 'Animated P3T', author: 'Team Rebug', tags: ['Custom', 'Top Rated'], artKey: 're4', presetId: 'crimson-xmb' },
  { id: 'thm-evilnat-cobalt', title: 'Evilnat 4.91 Cobalt Wave', rating: 4.9, sizeMb: 52, category: 'CFW Modern', resolution: '4K Ultra HD', author: 'Evilnat', tags: ['New', '4K', 'Animated'], artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-rdr-sunset', title: 'Red Dead Frontier Sunset', rating: 4.8, sizeMb: 145, category: 'Western / Cinematic', resolution: '4K Ultra HD', author: 'PS3-Themes Archive', tags: ['4K', 'Online'], artKey: 'rdr', presetId: 'amber-legacy' },
  { id: 'thm-bo2-cyber', title: 'Black Ops II Tactical HUD', rating: 4.7, sizeMb: 132, category: 'Shooter / Tech', resolution: '1080p HD', author: 'COD Scene', tags: ['New', 'Custom'], artKey: 'bo2', presetId: 'amber-legacy' },
  { id: 'thm-uncharted3', title: 'Uncharted 3 Desert Mirage', rating: 4.8, sizeMb: 158, category: 'Adventure / Dynamic', resolution: 'Dynamic PKG', author: 'NaughtyDog PSN', tags: ['Animated', 'Online'], artKey: 'uncharted3', presetId: 'amber-legacy' },
  { id: 'thm-nfsmw-carbon', title: 'Need for Speed Carbon Neon', rating: 4.7, sizeMb: 118, category: 'Racing / Speed', resolution: '4K Ultra HD', author: 'JMRDev0', tags: ['4K', 'New'], artKey: 'nfsmw', presetId: 'obsidian-sapphire' },
  { id: 'thm-xmb-icons-pack', title: 'XMB Icons & Sounds Master', rating: 4.9, sizeMb: 86, category: 'Audio & UI Pack', resolution: 'Animated P3T', author: 'JMRDev0', tags: ['Custom', 'Online', 'Top Rated'], artKey: 'pes2025', presetId: 'obsidian-sapphire' },
  { id: 'thm-ps1-legacy', title: 'PlayStation 20th Grey Nostalgia', rating: 4.9, sizeMb: 94, category: 'Retro Sony Official', resolution: 'Dynamic PKG', author: 'SCEI Archive', tags: ['Top Rated', 'Animated', 'Online'], artKey: 'galaxy', presetId: 'obsidian-sapphire' },
  { id: 'thm-fifa23-pitch', title: 'UEFA Stadium Lights 4K', rating: 4.6, sizeMb: 120, category: 'Sports / Arena', resolution: '4K Ultra HD', author: 'Sports XMB', tags: ['4K', 'New'], artKey: 'fifa23', presetId: 'emerald-cell' },
  { id: 'thm-cars-gt', title: 'Gran Turismo Apex Garage', rating: 4.8, sizeMb: 195, category: 'Racing / Photoreal', resolution: 'Dynamic PKG', author: 'Polyphony PSN', tags: ['4K', 'Animated', 'Top Rated'], artKey: 'cars', presetId: 'crimson-xmb' },
];

export const GAME_SYSTEM_SERIES: Record<
  string,
  {
    prefix: string;
    label: string;
    category: ItemCategory;
    formats: PackageFormat[];
    titles: string[];
    genres: string[];
  }
> = {
  ps3: {
    prefix: 'BLES',
    label: 'PS3',
    category: 'homebrew-games',
    formats: ['ISO', 'PKG', 'JB'],
    titles: ['Grand Theft Auto V', 'The Last of Us', 'God of War III', 'Red Dead Redemption', "Uncharted 3: Drake's Deception", 'Demon Souls', 'Metal Gear Solid 4', 'Gran Turismo 6', 'Infamous 2', 'Killzone 3', 'LittleBigPlanet 2', 'Heavy Rain', 'Metal Gear Rising', 'Shadow of the Colossus HD', 'Ratchet & Clank Future', 'Dark Souls II'],
    genres: ['Action', 'Adventure', 'RPG', 'Shooter', 'Racing'],
  },
  ps2: {
    prefix: 'SLUS',
    label: 'PS2',
    category: 'classics',
    formats: ['ISO', 'PS2BIN', 'PKG'],
    titles: ['GTA San Andreas', 'God of War II', 'Shadow of the Colossus', 'Resident Evil 4', 'Need for Speed Underground 2', 'Silent Hill 2', 'Devil May Cry 3', 'Metal Gear Solid 3', 'Final Fantasy X', 'Kingdom Hearts II', 'Tekken 5', 'Gran Turismo 4'],
    genres: ['Action', 'Adventure', 'Racing', 'Fighting', 'RPG'],
  },
  ps1: {
    prefix: 'SCUS',
    label: 'PS1',
    category: 'classics',
    formats: ['ISO', 'ROM', 'PKG'],
    titles: ['Metal Gear Solid', 'Crash Bandicoot 3 Warped', 'Spyro Year of the Dragon', 'Resident Evil 2', 'Silent Hill', 'Tekken 3', 'Castlevania Symphony of the Night', 'Final Fantasy VII', 'Gran Turismo 2', 'Driver 2'],
    genres: ['Action', 'Adventure', 'Racing', 'Fighting', 'RPG'],
  },
  psp: {
    prefix: 'ULUS',
    label: 'PSP',
    category: 'classics',
    formats: ['ISO', 'PKG'],
    titles: ['God of War: Ghost of Sparta', 'Crisis Core: Final Fantasy VII', 'GTA Vice City Stories', 'Monster Hunter Freedom Unite', 'Tekken 6 PSP', 'Daxter', 'Persona 3 Portable', 'Midnight Club L.A. Remix'],
    genres: ['Action', 'Adventure', 'RPG', 'Fighting', 'Racing'],
  },
  retro: {
    prefix: 'RETR',
    label: 'Retro',
    category: 'retro',
    formats: ['ROM', 'PKG'],
    titles: ['Chrono Horizon', 'Pixel Castle Dracula', 'Mega Force Turrican', 'Super Starfox Wing', 'OutRun Turbo Sunset', 'Streets of Iron', 'Golden Axe Legends', 'Metal Slug Tactics'],
    genres: ['Action', 'Adventure', 'Racing', 'Fighting'],
  },
  mod: {
    prefix: 'MODS',
    label: 'MOD',
    category: 'homebrew-games',
    formats: ['PKG', 'ISO'],
    titles: ['GTA V Ultra Mod Edition', 'PES 2025 Champions Mod', 'God of War III 60FPS Mod', 'COD BO2 Zombies Modded', 'Spider-Man Symbiote Mod', 'FIFA 23->26 Patch Edition', 'Skyrim PS3 HD Overhaul'],
    genres: ['Action', 'Sports', 'Shooter', 'RPG'],
  },
  homebrew: {
    prefix: 'HB3D',
    label: 'Homebrew',
    category: 'homebrew-games',
    formats: ['PKG', 'ISO'],
    titles: ['OpenLara 60FPS', 'DevilutionX HD', 'Cube 2 Sauerbraten', 'OpenMW Morrowind', 'Chocolate Freedoom', 'TyrQuake', 'OpenTyrian', 'NXEngine Cave Story', 'SuperTux', 'EDuke32'],
    genres: ['Shooter', 'Adventure', 'RPG', 'Action'],
  },
  fan: {
    prefix: 'FANG',
    label: 'Fan Games',
    category: 'homebrew-games',
    formats: ['PKG', 'ROM'],
    titles: ['Sonic Mania PS3 Port', 'AM2R Metroid Remix', 'Streets of Rage Remake', 'Super Mario 64 Cell Port', 'Zelda Time Reborn', 'Mega Man X Corrupted HB'],
    genres: ['Action', 'Adventure'],
  },
  arcade: {
    prefix: 'FBNO',
    label: 'Arcade',
    category: 'retro',
    formats: ['ROM', 'PKG'],
    titles: ['Metal Slug 3 NeoGeo', 'Street Fighter III 3rd Strike', 'Marvel vs Capcom CPS2', 'King of Fighters 98', 'Cadillacs and Dinosaurs', 'Final Fight', 'Capcom vs SNK 2'],
    genres: ['Fighting', 'Action', 'Shooter'],
  },
  nintendo: {
    prefix: 'NTND',
    label: 'Nintendo',
    category: 'retro',
    formats: ['ROM', 'PKG'],
    titles: ['Super Mario World', 'Zelda A Link to the Past', 'Super Metroid', 'Donkey Kong Country', 'Mario Kart 64', 'Pokemon Emerald GBA', 'Castlevania Aria of Sorrow', 'Fire Emblem Blazing Blade'],
    genres: ['Adventure', 'Action', 'Racing', 'RPG'],
  },
  sega: {
    prefix: 'SEGA',
    label: 'Sega',
    category: 'retro',
    formats: ['ROM', 'PKG'],
    titles: ['Sonic the Hedgehog 3 & Knuckles', 'Streets of Rage 2', 'Shinobi III', 'Phantasy Star IV', 'Gunstar Heroes', 'Comix Zone', 'Sonic CD'],
    genres: ['Action', 'Adventure', 'Fighting', 'RPG'],
  },
};

const REGIONS: RegionCode[] = ['EUR', 'USA', 'JAP', 'ALL'];

/**
 * Generates an expanded multi-system catalog across all 11 NEXUS systems + Apps + Tools + Themes
 * so browsing any system category displays real representative entries cleanly at 60fps.
 */
export function generateMegaMultiSystemCatalog(perSystemCount = 450): CatalogItem[] {
  const result: CatalogItem[] = [];
  const systemEntries = Object.entries(GAME_SYSTEM_SERIES);

  for (const [sysKey, spec] of systemEntries) {
    for (let i = 0; i < perSystemCount; i++) {
      const baseTitle = spec.titles[i % spec.titles.length];
      const edition = Math.floor(i / spec.titles.length) + 1;
      const genre = spec.genres[i % spec.genres.length];
      const num = i + 1;
      const titleId = `${spec.prefix}${String(num).padStart(5, '0')}`;
      const region = REGIONS[i % REGIONS.length];
      const sizeMb =
        spec.label === 'PS3'
          ? 2400 + ((i * 317) % 24000)
          : spec.label === 'PS2'
          ? 850 + ((i * 211) % 3600)
          : spec.label === 'PSP' || spec.label === 'PS1'
          ? 280 + ((i * 107) % 1200)
          : 4 + ((i * 23) % 128);

      result.push({
        id: `mega-${sysKey}-${num}`,
        repoId: 'builtin-scale-10k',
        title: edition === 1 ? baseTitle : `${baseTitle} (${region} v${edition}.0)`,
        titleAr: edition === 1 ? baseTitle : `${baseTitle} [${region} · Rev ${edition}]`,
        titleId,
        category: spec.category,
        systemLabel: `${spec.label} · ${genre}`,
        region,
        formats: spec.formats,
        firmware: 'CFW & HEN',
        sizeMb,
        version: `0${Math.min(9, edition)}.00`,
        streamable: true,
        coverAccent: '#00a8ff',
        summaryAr: `${baseTitle} — ${spec.label} ${genre} (${region}) indexed for ps3netsrv & PKG deployment.`,
        sourceNote: `/net0/${spec.label}ISO/${baseTitle.replace(/[^A-Za-z0-9_.-]+/g, '_')}_${titleId}.${spec.formats[0].toLowerCase()}`,
        arcadeGameId: genre === 'Racing' ? 'breaker' : genre === 'Shooter' ? 'shooter' : 'snake',
        defaultMods: [],
      });
    }
  }

  return result;
}
