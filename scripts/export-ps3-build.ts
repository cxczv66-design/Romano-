import fs from 'fs';
import path from 'path';
import { INITIAL_CATALOG } from '../src/data/catalog';
import type { CatalogItem, GitHubProjectConfig } from '../src/types/ps3';
import {
  GLOBAL_DAT_SYSTEMS,
  GLOBAL_HOMEBREW_JSON_URL,
  GLOBAL_PS3TDB_URL,
  parseClrMameProDat,
  parseHomebrewCatalogJson,
  parsePs3TdbText,
  rankGlobalCatalog,
} from '../src/utils/globalCatalogSync';
import { generateGitHubRepoFiles } from '../src/utils/libraryEngine';
import { buildCatalogRepoCachePayload } from '../src/utils/packageBuilder';
import { generatePs3ArtworkPng } from '../src/utils/pngBuilder';
import { buildParamSfoBytes } from '../src/utils/sfoBuilder';

async function fetchTextSafe(url: string, timeoutMs = 15000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'NEXUS-PS3-AutoBuilder/1.0' },
    });
    if (!resp.ok) return null;
    return await resp.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function gatherLiveCatalog(): Promise<CatalogItem[]> {
  const merged: CatalogItem[] = [...INITIAL_CATALOG];

  const [ps3tdbTxt, homebrewTxt, ...datResults] = await Promise.all([
    fetchTextSafe(GLOBAL_PS3TDB_URL, 15000),
    fetchTextSafe(GLOBAL_HOMEBREW_JSON_URL, 15000),
    ...GLOBAL_DAT_SYSTEMS.map(async (sys) => ({
      sys,
      text: await fetchTextSafe(sys.datUrl, 15000),
    })),
  ]);

  if (homebrewTxt) {
    merged.push(...parseHomebrewCatalogJson(homebrewTxt));
  }
  if (ps3tdbTxt) {
    merged.push(...parsePs3TdbText(ps3tdbTxt, 5000));
  }
  for (const res of datResults) {
    if (res.text) {
      merged.push(...parseClrMameProDat(res.text, res.sys));
    }
  }

  return rankGlobalCatalog(merged);
}

async function main() {
  const outDir = path.resolve(process.argv[2] || 'ps3_build');
  const accentHex = '#2563EB';
  const config: GitHubProjectConfig = {
    repoName: 'nexus-ps3-pkg',
    appName: 'NEXUS PS3',
    titleId: 'NEXUS0001',
    version: '01.00',
    firmwareTarget: 'CFW & HEN Universal',
    defaultRepoUrl: 'https://raw.githubusercontent.com/HunterBowTen/ps3-homebrew-catalog/main/catalog/HOMEBREW.json',
    includeNetsrvClient: true,
    includeWebmanBridge: true,
    includeSfoPatcher: true,
    includeRetroLauncher: true,
    includeThemeEngine: true,
  };

  console.log(`[NEXUS] Gathering live catalog databases into ${outDir}...`);
  const items = await gatherLiveCatalog();
  console.log(`[NEXUS] Prepared ${items.length} catalog items.`);

  const repoFiles = generateGitHubRepoFiles(config, accentHex);
  for (const file of repoFiles) {
    const absPath = path.join(outDir, file.path);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, file.content, 'utf8');
  }

  const sfoBytes = buildParamSfoBytes({
    title: config.appName,
    titleId: config.titleId,
    appVer: config.version,
    ps3SystemVer: '04.9000',
    category: 'HG',
    resolutionFlags: 0x3f,
    soundFormat: 0x17,
    remotePlay: true,
    bootable: true,
  });

  const pkgDir = path.join(outDir, 'pkg');
  const usrDir = path.join(pkgDir, 'USRDIR');
  const coversDir = path.join(usrDir, 'covers');
  fs.mkdirSync(coversDir, { recursive: true });

  fs.writeFileSync(path.join(pkgDir, 'PARAM.SFO'), sfoBytes);
  fs.writeFileSync(path.join(pkgDir, 'ICON0.PNG'), generatePs3ArtworkPng(320, 176, accentHex));
  fs.writeFileSync(path.join(pkgDir, 'PIC1.PNG'), generatePs3ArtworkPng(640, 360, accentHex));

  const repoCache = buildCatalogRepoCachePayload(items, config);
  fs.writeFileSync(path.join(usrDir, 'repo_cache.json'), JSON.stringify(repoCache), 'utf8');

  fs.writeFileSync(path.join(coversDir, 'games.png'), generatePs3ArtworkPng(160, 120, '#2563EB'));
  fs.writeFileSync(path.join(coversDir, 'retro.png'), generatePs3ArtworkPng(160, 120, '#10B981'));
  fs.writeFileSync(path.join(coversDir, 'classics.png'), generatePs3ArtworkPng(160, 120, '#F59E0B'));
  fs.writeFileSync(path.join(coversDir, 'apps.png'), generatePs3ArtworkPng(160, 120, '#8B5CF6'));
  fs.writeFileSync(path.join(coversDir, 'themes.png'), generatePs3ArtworkPng(160, 120, '#EC4899'));

  console.log(`[NEXUS] Exported full PS3 C/PSL1GHT build context (${repoCache.totalItems} cached items).`);
}

main().catch((err) => {
  console.error('[NEXUS] Failed to prepare PS3 build context:', err);
  process.exit(1);
});
