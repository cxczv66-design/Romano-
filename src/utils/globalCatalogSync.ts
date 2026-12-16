import type { CatalogItem, ItemCategory, PackageFormat, RegionCode } from '../types/ps3';

export interface DatSystemSpec {
  id: string;
  systemLabel: string;
  thumbnailSystem: string;
  category: ItemCategory;
  formats: PackageFormat[];
  datUrl: string;
  accentHex: string;
  maxUnique: number;
}

export const GLOBAL_PS3TDB_URL = 'https://www.gametdb.com/ps3tdb.txt?LANG=EN';
export const GLOBAL_HOMEBREW_JSON_URL =
  'https://raw.githubusercontent.com/HunterBowTen/ps3-homebrew-catalog/main/catalog/HOMEBREW.json';
export const GLOBAL_THEMES_REPO_URL = 'https://api.github.com/repos/PS3-Pro/Themes/contents';

export const GLOBAL_DAT_SYSTEMS: DatSystemSpec[] = [
  {
    id: 'ps2',
    systemLabel: 'PS2 Classics',
    thumbnailSystem: 'Sony_-_PlayStation_2',
    category: 'classics',
    formats: ['ISO', 'PS2BIN'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/redump/Sony%20-%20PlayStation%202.dat',
    accentHex: '#2563EB',
    maxUnique: 4500,
  },
  {
    id: 'ps1',
    systemLabel: 'PS1 Classics',
    thumbnailSystem: 'Sony_-_PlayStation',
    category: 'classics',
    formats: ['ISO', 'PS2BIN'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/redump/Sony%20-%20PlayStation.dat',
    accentHex: '#6366F1',
    maxUnique: 3500,
  },
  {
    id: 'psp',
    systemLabel: 'PSP Classics',
    thumbnailSystem: 'Sony_-_PlayStation_Portable',
    category: 'classics',
    formats: ['ISO', 'ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/redump/Sony%20-%20PlayStation%20Portable.dat',
    accentHex: '#0EA5E9',
    maxUnique: 2500,
  },
  {
    id: 'nes',
    systemLabel: 'NES Retro',
    thumbnailSystem: 'Nintendo_-_Nintendo_Entertainment_System',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Nintendo%20Entertainment%20System.dat',
    accentHex: '#EF4444',
    maxUnique: 2200,
  },
  {
    id: 'snes',
    systemLabel: 'SNES Retro',
    thumbnailSystem: 'Nintendo_-_Super_Nintendo_Entertainment_System',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Super%20Nintendo%20Entertainment%20System.dat',
    accentHex: '#8B5CF6',
    maxUnique: 2200,
  },
  {
    id: 'gba',
    systemLabel: 'GBA Retro',
    thumbnailSystem: 'Nintendo_-_Game_Boy_Advance',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Game%20Boy%20Advance.dat',
    accentHex: '#6D28D9',
    maxUnique: 2200,
  },
  {
    id: 'n64',
    systemLabel: 'Nintendo 64',
    thumbnailSystem: 'Nintendo_-_Nintendo_64',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Nintendo%20-%20Nintendo%2064.dat',
    accentHex: '#10B981',
    maxUnique: 1200,
  },
  {
    id: 'genesis',
    systemLabel: 'Sega Genesis',
    thumbnailSystem: 'Sega_-_Mega_Drive_-_Genesis',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/no-intro/Sega%20-%20Mega%20Drive%20-%20Genesis.dat',
    accentHex: '#0284C7',
    maxUnique: 1800,
  },
  {
    id: 'arcade',
    systemLabel: 'Arcade FBNeo',
    thumbnailSystem: 'FBNeo_-_Arcade_Games',
    category: 'retro',
    formats: ['ROM'],
    datUrl:
      'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/fbneo-split/FBNeo%20-%20Arcade%20Games.dat',
    accentHex: '#F59E0B',
    maxUnique: 3500,
  },
];

const FAMOUS_TITLE_PATTERNS: RegExp[] = [
  /grand theft auto/i,
  /the last of us/i,
  /god of war/i,
  /red dead redemption/i,
  /uncharted/i,
  /call of duty/i,
  /black ops/i,
  /modern warfare/i,
  /fifa/i,
  /pro evolution soccer|\bpes\b/i,
  /spider-man/i,
  /gran turismo/i,
  /need for speed/i,
  /metal gear solid/i,
  /resident evil/i,
  /minecraft/i,
  /assassin'?s creed/i,
  /tekken/i,
  /dragon ball/i,
  /naruto/i,
  /batman/i,
  /dark souls/i,
  /demon'?s souls/i,
  /silent hill/i,
  /crash bandicoot/i,
  /super mario/i,
  /legend of zelda/i,
  /sonic/i,
  /street fighter/i,
  /mortal kombat/i,
  /final fantasy/i,
  /kingdom hearts/i,
  /devil may cry/i,
  /tomb raider/i,
  /far cry/i,
  /battlefield/i,
  /infamous/i,
  /killzone/i,
  /littlebigplanet/i,
  /shadow of the colossus/i,
  /metal slug/i,
  /pokemon/i,
];

function computeTitlePriority(title: string, hasDownloadUrl: boolean): number {
  let score = hasDownloadUrl ? 200 : 0;
  for (let i = 0; i < FAMOUS_TITLE_PATTERNS.length; i++) {
    if (FAMOUS_TITLE_PATTERNS[i].test(title)) {
      score += 120 - i;
      break;
    }
  }
  return score;
}

function normalizeBaseKey(rawTitle: string): string {
  return rawTitle
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function inferPs3RegionScore(titleId: string): { region: RegionCode; score: number } {
  if (/^(?:BLUS|BCUS|NPUB|NPUA)/.test(titleId)) return { region: 'USA', score: 5 };
  if (/^(?:BLES|BCES|NPEB|NPEA)/.test(titleId)) return { region: 'EUR', score: 4 };
  if (/^(?:BLAS|BCAS|ASIA)/.test(titleId)) return { region: 'ALL', score: 3 };
  if (/^(?:BLJM|BCJS|NPJB|BLJS)/.test(titleId)) return { region: 'JAP', score: 2 };
  return { region: 'ALL', score: 1 };
}

function inferDatRegionScore(rawName: string, regionField: string): { region: RegionCode; score: number } {
  const txt = `${rawName} ${regionField}`.toLowerCase();
  let score = 1;
  let region: RegionCode = 'ALL';
  if (txt.includes('usa')) {
    region = 'USA';
    score = 6;
  } else if (txt.includes('europe')) {
    region = 'EUR';
    score = 5;
  } else if (txt.includes('world')) {
    region = 'ALL';
    score = 4;
  } else if (txt.includes('japan')) {
    region = 'JAP';
    score = 2;
  }
  if (/\(disc 1\)/i.test(rawName)) score += 1;
  if (/\(demo|beta|proto|kiosk|sample\)/i.test(rawName)) score -= 4;
  return { region, score };
}

/**
 * Parses GameTDB `ps3tdb.txt` (`TITLEID = Game Title`) and deduplicates regional variants
 * while preserving iconic editions & cover-capable Title IDs.
 */
export function parsePs3TdbText(rawText: string, maxItems = 6500): CatalogItem[] {
  const lines = rawText.split(/\r?\n/);
  const byTitleKey = new Map<string, { item: CatalogItem; regScore: number; famousScore: number }>();

  for (const line of lines) {
    const eq = line.indexOf('=');
    if (eq < 4) continue;
    const titleId = line.slice(0, eq).trim().toUpperCase();
    const title = line.slice(eq + 1).trim();
    if (!titleId || !title || titleId === 'TITLES') continue;
    if (!/^[A-Z0-9]{5,9}$/.test(titleId)) continue;

    const baseKey = normalizeBaseKey(title);
    if (!baseKey) continue;

    const { region, score: regScore } = inferPs3RegionScore(titleId);
    const existing = byTitleKey.get(baseKey);
    if (existing && existing.regScore >= regScore) {
      continue;
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || titleId.toLowerCase();
    const isDigital = titleId.startsWith('NP');

    const item: CatalogItem = {
      id: `ps3tdb-${titleId}`,
      repoId: 'repo-global-ps3tdb',
      title,
      titleAr: title,
      titleId,
      category: 'homebrew-games',
      systemLabel: 'PS3 Official',
      region,
      formats: isDigital ? ['PKG', 'ISO'] : ['ISO', 'JB', 'PKG'],
      firmware: 'CFW & HEN',
      sizeMb: isDigital ? 1850 : 7800,
      version: '01.00',
      streamable: true,
      coverAccent: '#2563EB',
      summaryAr: `${title} (${titleId}) — فهرس GameTDB الرسمي مع غلاف حقيقي وتجهيز مسار ps3netsrv.`,
      sourceNote: isDigital ? `/packages/${slug}_${titleId}.pkg` : `/net0/PS3ISO/${slug}_${titleId}.iso`,
      defaultMods: [],
    };

    byTitleKey.set(baseKey, {
      item,
      regScore,
      famousScore: computeTitlePriority(title, false),
    });
  }

  return Array.from(byTitleKey.values())
    .sort((a, b) => b.famousScore - a.famousScore || a.item.title.localeCompare(b.item.title))
    .slice(0, maxItems)
    .map((x) => x.item);
}

/**
 * Parses `HunterBowTen/ps3-homebrew-catalog` (`HOMEBREW.json`) containing verified
 * direct `.pkg` release links, sizes, categories, and PNG icons.
 */
export function parseHomebrewCatalogJson(rawJson: string): CatalogItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return [];
  }

  const dataObj =
    parsed && typeof parsed === 'object' && 'DATA' in parsed
      ? (parsed as { DATA?: Record<string, Record<string, unknown>> }).DATA
      : null;
  if (!dataObj || typeof dataObj !== 'object') return [];

  const items: CatalogItem[] = [];
  for (const [pkgUrl, meta] of Object.entries(dataObj)) {
    if (!pkgUrl || !/^https?:\/\//i.test(pkgUrl) || !meta || typeof meta !== 'object') continue;
    const title = String(meta.name || 'PS3 Homebrew').trim();
    const titleId = String(meta.title_id || 'HBRW00001')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .padEnd(9, '0')
      .slice(0, 9);
    const hbCat = String(meta.homebrew_category || '').toLowerCase();
    const category: ItemCategory =
      hbCat.includes('game')
        ? 'homebrew-games'
        : hbCat.includes('emulator')
        ? 'retro'
        : 'apps';
    const sizeBytes = Number(meta.size) || 0;
    const sizeMb = Math.max(1, Math.round(sizeBytes / (1024 * 1024)));
    const dev = String(meta.developer || 'PS3 Scene');
    const ver = String(meta.version || meta.app_ver || '01.00');
    const minFw = String(meta.min_fw || 'CFW & HEN');
    const coverUrl = typeof meta.cover_url === 'string' && meta.cover_url ? meta.cover_url : undefined;

    items.push({
      id: `gh-hb-${titleId}-${items.length}`,
      repoId: 'repo-global-homebrew',
      title,
      titleAr: `${title} (${dev})`,
      titleId,
      category,
      systemLabel: `PS3 Homebrew · ${meta.homebrew_category || 'PKG'}`,
      region: 'ALL',
      formats: ['PKG'],
      firmware: minFw.includes('HEN') ? 'HEN Ready' : 'CFW & HEN',
      sizeMb,
      version: ver,
      streamable: false,
      coverImage: coverUrl,
      coverAccent: category === 'homebrew-games' ? '#2563EB' : category === 'retro' ? '#10B981' : '#8B5CF6',
      summaryAr: `${title} — حزمة .PKG مباشرة من المطور ${dev} (${sizeMb} MB · v${ver}).`,
      sourceNote: pkgUrl,
      downloadUrl: pkgUrl,
      defaultMods: [],
    });
  }

  return items;
}

/**
 * Parses ClrMamePro `.dat` catalogs from `libretro-database` (Redump PS1/PS2/PSP, No-Intro NES/SNES/GBA/N64/Genesis, FBNeo Arcade).
 */
export function parseClrMameProDat(rawDat: string, spec: DatSystemSpec): CatalogItem[] {
  const byBaseKey = new Map<string, { item: CatalogItem; regScore: number; famousScore: number }>();

  const blocks = rawDat.split(/\ngame\s*\(/);
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const nameMatch = /\bname\s+"([^"]+)"/.exec(block);
    if (!nameMatch) continue;
    const rawName = nameMatch[1].trim();
    if (!rawName) continue;

    const baseKey = normalizeBaseKey(rawName);
    if (!baseKey || baseKey.startsWith('[bios]') || baseKey.includes('bios')) continue;

    const regionMatch = /\bregion\s+"([^"]+)"/.exec(block);
    const serialMatch = /\bserial\s+"([^"]+)"/.exec(block);
    const sizeMatch = /\brom\s*\([^)]*\bsize\s+(\d+)/.exec(block);

    const { region, score: regScore } = inferDatRegionScore(rawName, regionMatch?.[1] || '');
    const existing = byBaseKey.get(baseKey);
    if (existing && existing.regScore >= regScore) {
      continue;
    }

    const cleanSerial = (serialMatch?.[1] || `${spec.id.toUpperCase()}${String(i).padStart(5, '0')}`)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 9)
      .padEnd(6, '0');
    const sizeBytes = sizeMatch ? Number(sizeMatch[1]) : 0;
    const sizeMb =
      sizeBytes > 0
        ? Math.max(1, Math.round(sizeBytes / (1024 * 1024)))
        : spec.category === 'classics'
        ? 650
        : 2;
    const displayTitle = rawName.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || rawName;
    const slug = displayTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 38);

    const netDir =
      spec.id === 'ps2'
        ? 'PS2ISO'
        : spec.id === 'ps1'
        ? 'PSXISO'
        : spec.id === 'psp'
        ? 'PSPISO'
        : 'ROMS';

    const coverUrl = `/api/covers/libretro?sys=${encodeURIComponent(spec.thumbnailSystem)}&name=${encodeURIComponent(rawName)}`;

    const item: CatalogItem = {
      id: `dat-${spec.id}-${cleanSerial}-${i}`,
      repoId: `repo-global-${spec.id}`,
      title: displayTitle,
      titleAr: rawName,
      titleId: cleanSerial,
      category: spec.category,
      systemLabel: spec.systemLabel,
      region,
      formats: spec.formats,
      firmware: 'CFW & HEN',
      sizeMb,
      version: '01.00',
      streamable: true,
      coverImage: coverUrl,
      coverAccent: spec.accentHex,
      summaryAr: `${rawName} — أرشيف ${spec.systemLabel} الرسمي (${cleanSerial}).`,
      sourceNote: `/net0/${netDir}/${slug || cleanSerial}.${spec.formats[0] === 'ROM' ? 'zip' : 'iso'}`,
      defaultMods: [],
    };

    byBaseKey.set(baseKey, {
      item,
      regScore,
      famousScore: computeTitlePriority(displayTitle, false),
    });
  }

  return Array.from(byBaseKey.values())
    .sort((a, b) => b.famousScore - a.famousScore || a.item.title.localeCompare(b.item.title))
    .slice(0, spec.maxUnique)
    .map((x) => x.item);
}

export function rankGlobalCatalog(items: CatalogItem[]): CatalogItem[] {
  return [...items].sort((a, b) => {
    const scoreA = computeTitlePriority(a.title, Boolean(a.downloadUrl));
    const scoreB = computeTitlePriority(b.title, Boolean(b.downloadUrl));
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.title.localeCompare(b.title);
  });
}
