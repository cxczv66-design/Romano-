import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_CATALOG } from './src/data/catalog';
import { buildAutoBuildPkgFromCatalog } from './src/utils/packageBuilder';
import { inspectAutoPkgEntries } from './src/utils/pkgPacker';
import {
  GLOBAL_DAT_SYSTEMS,
  GLOBAL_HOMEBREW_JSON_URL,
  GLOBAL_PS3TDB_URL,
  GLOBAL_THEMES_REPO_URL,
  parseClrMameProDat,
  parseHomebrewCatalogJson,
  parsePs3TdbText,
  rankGlobalCatalog,
} from './src/utils/globalCatalogSync';
import type { CatalogItem, GitHubProjectConfig } from './src/types/ps3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_WEBMAN_PREFIXES = [
  '/cpursx.ps3',
  '/mount.ps3',
  '/led.ps3',
  '/syscall.ps3mapi',
  '/install.ps3',
  '/restart.ps3',
  '/shutdown.ps3',
  '/pad.ps3',
  '/popup.ps3',
];

function isPrivateLanIpv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isAllowedWebmanPath(cmdPath: string): boolean {
  if (!cmdPath.startsWith('/') || cmdPath.includes('..') || cmdPath.includes('\r') || cmdPath.includes('\n')) {
    return false;
  }
  return ALLOWED_WEBMAN_PREFIXES.some((prefix) => cmdPath.startsWith(prefix));
}

function isPublicHttpUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'رابط غير صالح.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'يُسمح فقط ببروتوكول HTTP أو HTTPS.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.startsWith('127.') ||
    host.startsWith('169.254.') ||
    isPrivateLanIpv4(host)
  ) {
    return { ok: false, error: 'لا يُسمح بجلب الروابط من عناوين الشبكة الداخلية أو المحجوزة.' };
  }
  return { ok: true, url: parsed };
}

const SUPPORTED_EXT_MAP: Record<
  string,
  { format: 'PKG' | 'ISO' | 'ROM' | 'PS2BIN'; category: 'homebrew-games' | 'retro' | 'classics' | 'apps'; systemLabel: string }
> = {
  '.pkg': { format: 'PKG', category: 'apps', systemLabel: 'PS3 PKG Package' },
  '.iso': { format: 'ISO', category: 'homebrew-games', systemLabel: 'PS3 / Optical ISO' },
  '.cso': { format: 'ISO', category: 'classics', systemLabel: 'PSP Compressed ISO' },
  '.bin': { format: 'PS2BIN', category: 'classics', systemLabel: 'PS1 / PS2 Binary' },
  '.nes': { format: 'ROM', category: 'retro', systemLabel: 'NES / Famicom' },
  '.sfc': { format: 'ROM', category: 'retro', systemLabel: 'SNES / Super Famicom' },
  '.smc': { format: 'ROM', category: 'retro', systemLabel: 'SNES / Super Famicom' },
  '.gba': { format: 'ROM', category: 'retro', systemLabel: 'Game Boy Advance' },
  '.gbc': { format: 'ROM', category: 'retro', systemLabel: 'Game Boy Color' },
  '.gb': { format: 'ROM', category: 'retro', systemLabel: 'Game Boy' },
  '.md': { format: 'ROM', category: 'retro', systemLabel: 'Sega Mega Drive' },
  '.gen': { format: 'ROM', category: 'retro', systemLabel: 'Sega Genesis' },
  '.zip': { format: 'ROM', category: 'retro', systemLabel: 'Arcade / Retro Archive' },
  '.7z': { format: 'ROM', category: 'retro', systemLabel: 'Compressed Retro ROM' },
};

async function scanPs3Folder(rootDir: string, maxItems: number) {
  const results: Array<{
    id: string;
    title: string;
    titleAr: string;
    titleId: string;
    category: 'homebrew-games' | 'retro' | 'classics' | 'apps';
    systemLabel: string;
    region: 'ALL';
    formats: Array<'PKG' | 'ISO' | 'JB' | 'ROM' | 'PS2BIN'>;
    firmware: 'CFW & HEN';
    sizeMb: number;
    version: string;
    streamable: boolean;
    coverAccent: string;
    summaryAr: string;
    sourceNote: string;
    defaultMods: [];
  }> = [];

  async function walk(dir: string, depth: number) {
    if (depth > 3 || results.length >= maxItems) return;
    let entries: fs.Dirent[];
    try {
      entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (results.length >= maxItems) break;
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        const jbSfo = path.join(fullPath, 'PS3_GAME', 'PARAM.SFO');
        if (fs.existsSync(jbSfo)) {
          const idNum = String(results.length + 1).padStart(5, '0');
          results.push({
            id: `local-jb-${results.length + 1}`,
            title: entry.name,
            titleAr: entry.name,
            titleId: `JB${idNum.slice(-5)}00`,
            category: 'homebrew-games',
            systemLabel: 'PS3 JB Folder',
            region: 'ALL',
            formats: ['JB'],
            firmware: 'CFW & HEN',
            sizeMb: 512,
            version: '01.00',
            streamable: true,
            coverAccent: '#2563EB',
            summaryAr: `مجلد JB محلي ممسوح من: ${fullPath}`,
            sourceNote: `مسح مجلد محلي (${fullPath})`,
            defaultMods: [],
          });
          continue;
        }
        await walk(fullPath, depth + 1);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        const meta = SUPPORTED_EXT_MAP[ext];
        if (!meta) continue;

        let sizeMb = 16;
        try {
          const st = await fs.promises.stat(fullPath);
          sizeMb = Math.max(1, Math.round(st.size / (1024 * 1024)));
        } catch {
          // keep default size
        }

        const upperDir = path.basename(dir).toUpperCase();
        const category =
          upperDir.includes('PS2') || upperDir.includes('PSX') || upperDir.includes('PSP')
            ? 'classics'
            : meta.category;
        const baseName = path.basename(entry.name, ext);
        const idNum = String(results.length + 1).padStart(5, '0');

        results.push({
          id: `local-${results.length + 1}`,
          title: baseName,
          titleAr: baseName,
          titleId: `LOCL${idNum}`,
          category,
          systemLabel: meta.systemLabel,
          region: 'ALL',
          formats: [meta.format],
          firmware: 'CFW & HEN',
          sizeMb,
          version: '01.00',
          streamable: meta.format !== 'PKG',
          coverAccent: meta.format === 'ROM' ? '#D97706' : '#2563EB',
          summaryAr: `ملف محلي ممسوح من القرص (${meta.format}) جاهز للبث عبر ps3netsrv.`,
          sourceNote: fullPath,
          defaultMods: [],
        });
      }
    }
  }

  await walk(rootDir, 0);
  return results;
}

const DEFAULT_PROJECT_CONFIG: GitHubProjectConfig = {
  repoName: 'cellxmb-ps3-pkg',
  appName: 'CellXMB Studio',
  titleId: 'CELLXMB01',
  version: '01.00',
  firmwareTarget: 'CFW & HEN Universal',
  defaultRepoUrl: 'https://raw.githubusercontent.com/your-user/your-repo/main/repos.example.json',
  includeNetsrvClient: true,
  includeWebmanBridge: true,
  includeSfoPatcher: true,
  includeRetroLauncher: true,
  includeThemeEngine: true,
};

interface CachedAutoBuild {
  filename: string;
  bytes: Uint8Array;
  repoCacheJson: string;
  sha1Hex: string;
  trailerSha1Hex: string;
  catalogCount: number;
  itemCount: number;
  hasEboot: boolean;
  revision: 'debug' | 'retail';
  builtAt: string;
  entries: Array<{ path: string; sizeBytes: number; flagsHex: string; isDir: boolean; isExec: boolean }>;
}

let cachedAutoBuild: CachedAutoBuild | null = null;

function runServerAutoPkgBuild(params: {
  config?: Partial<GitHubProjectConfig>;
  accentHex?: string;
  revision?: 'debug' | 'retail';
  includeBuiltins?: boolean;
  customItems?: CatalogItem[];
  ebootBytes?: Uint8Array;
}): CachedAutoBuild {
  const mergedConfig: GitHubProjectConfig = {
    ...DEFAULT_PROJECT_CONFIG,
    ...(params.config ?? {}),
  };
  const includeBuiltins = params.includeBuiltins !== false;
  const customList = Array.isArray(params.customItems) ? params.customItems : [];
  const items = includeBuiltins
    ? [...customList, ...INITIAL_CATALOG]
    : customList.length > 0
    ? customList
    : INITIAL_CATALOG;

  const built = buildAutoBuildPkgFromCatalog(
    items,
    mergedConfig,
    params.accentHex || '#2563EB',
    {
      revision: params.revision === 'retail' ? 'retail' : 'debug',
      ebootBytes: params.ebootBytes,
      includeFullCatalog: true,
    }
  );
  const verified = inspectAutoPkgEntries(built.bytes);

  const cached: CachedAutoBuild = {
    filename: built.filename,
    bytes: built.bytes,
    repoCacheJson: built.repoCacheJson,
    sha1Hex: built.sha1Hex,
    trailerSha1Hex: built.trailerSha1Hex,
    catalogCount: built.catalogCount,
    itemCount: built.itemCount,
    hasEboot: built.hasEboot,
    revision: built.revision,
    builtAt: new Date().toISOString(),
    entries: built.entries,
  };
  if (!verified.valid || !verified.trailerSha1Valid) {
    throw new Error('PKG self-verification failed after build.');
  }
  cachedAutoBuild = cached;
  return cached;
}

async function startServer() {
  const app = express();
  const largeJsonParser = express.json({ limit: '12mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/pkg/auto-build') {
      return largeJsonParser(req, res, next);
    }
    return express.json({ limit: '128kb' })(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'cellxmb-ps3-bridge' });
  });

  app.post('/api/pkg/auto-build', (req, res) => {
    try {
      const body = req.body ?? {};
      let ebootBytes: Uint8Array | undefined;
      if (typeof body.ebootBase64 === 'string' && body.ebootBase64.trim().length > 0) {
        const buf = Buffer.from(body.ebootBase64.trim(), 'base64');
        if (buf.length > 8 * 1024 * 1024) {
          res.status(413).json({ ok: false, error: 'حجم ملف EBOOT.BIN يتجاوز الحد الأقصى (8 ميجابايت).' });
          return;
        }
        ebootBytes = new Uint8Array(buf);
      }

      const started = Date.now();
      const built = runServerAutoPkgBuild({
        config: body.config,
        accentHex: typeof body.accentHex === 'string' ? body.accentHex : '#2563EB',
        revision: body.revision === 'retail' ? 'retail' : 'debug',
        includeBuiltins: body.includeBuiltins !== false,
        customItems: Array.isArray(body.customItems) ? body.customItems.slice(0, 2000) : [],
        ebootBytes,
      });
      const durationMs = Math.max(1, Date.now() - started);

      res.json({
        ok: true,
        filename: built.filename,
        sizeBytes: built.bytes.length,
        sha1Hex: built.sha1Hex,
        trailerSha1Hex: built.trailerSha1Hex,
        catalogCount: built.catalogCount,
        itemCount: built.itemCount,
        hasEboot: built.hasEboot,
        revision: built.revision,
        builtAt: built.builtAt,
        durationMs,
        downloadUrl: '/api/pkg/latest.pkg',
        repoCacheUrl: '/api/pkg/repo_cache.json',
        entries: built.entries,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'فشل البناء التلقائي لحزمة PKG.',
      });
    }
  });

  app.get('/api/pkg/latest.pkg', (_req, res) => {
    const active = cachedAutoBuild ?? runServerAutoPkgBuild({});
    const safeName = active.filename.replace(/[^A-Za-z0-9_.-]/g, '_');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-PKG-SHA1', active.sha1Hex);
    res.send(Buffer.from(active.bytes));
  });

  app.get('/api/pkg/repo_cache.json', (_req, res) => {
    const active = cachedAutoBuild ?? runServerAutoPkgBuild({});
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(active.repoCacheJson);
  });

  app.get('/api/github/status', async (req, res) => {
    const rawRepo = typeof req.query?.repo === 'string' ? req.query.repo.trim() : '';
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(rawRepo)) {
      res.status(400).json({
        ok: false,
        error: 'أدخل اسم المستودع بصيغة owner/repo (مثل user/cellxmb-ps3-pkg).',
      });
      return;
    }

    try {
      const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'CellXMB-Studio-AutoBuilder',
      };
      const [relResp, runsResp] = await Promise.all([
        fetch(`https://api.github.com/repos/${rawRepo}/releases?per_page=3`, {
          headers,
          signal: AbortSignal.timeout(6000),
        }),
        fetch(`https://api.github.com/repos/${rawRepo}/actions/runs?per_page=3`, {
          headers,
          signal: AbortSignal.timeout(6000),
        }),
      ]);

      if (relResp.status === 404) {
        res.status(404).json({
          ok: false,
          error: `المستودع ${rawRepo} غير موجود أو خاص (Private).`,
        });
        return;
      }

      const releases = relResp.ok ? ((await relResp.json()) as Array<Record<string, unknown>>) : [];
      const runsPayload = runsResp.ok ? ((await runsResp.json()) as { workflow_runs?: Array<Record<string, unknown>> }) : {};
      const runs = Array.isArray(runsPayload.workflow_runs) ? runsPayload.workflow_runs : [];

      let pkgAsset: {
        name: string;
        size: number;
        downloadUrl: string;
        tagName: string;
        publishedAt: string;
      } | null = null;

      for (const rel of releases) {
        const assets = Array.isArray(rel.assets) ? (rel.assets as Array<Record<string, unknown>>) : [];
        const match = assets.find(
          (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.pkg')
        );
        if (match && typeof match.browser_download_url === 'string') {
          pkgAsset = {
            name: String(match.name),
            size: Number(match.size) || 0,
            downloadUrl: match.browser_download_url,
            tagName: String(rel.tag_name || 'latest'),
            publishedAt: String(rel.published_at || ''),
          };
          break;
        }
      }

      const latestRun = runs[0]
        ? {
            id: Number(runs[0].id) || 0,
            name: String(runs[0].name || 'Build PS3 Homebrew PKG'),
            status: String(runs[0].status || 'unknown'),
            conclusion: runs[0].conclusion ? String(runs[0].conclusion) : null,
            htmlUrl: String(runs[0].html_url || `https://github.com/${rawRepo}/actions`),
            updatedAt: String(runs[0].updated_at || ''),
          }
        : null;

      res.json({
        ok: true,
        repo: rawRepo,
        actionsUrl: `https://github.com/${rawRepo}/actions`,
        releasesUrl: `https://github.com/${rawRepo}/releases`,
        latestRun,
        pkgAsset,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: 'تعذر الاتصال بـ GitHub API حالياً. تحقق من الاتصال بالإنترنت.',
        detail: err instanceof Error ? err.message : 'GitHub API error',
      });
    }
  });

  app.post('/api/library/scan-folder', async (req, res) => {
    const rawFolder = typeof req.body?.folderPath === 'string' ? req.body.folderPath.trim() : '';
    const maxItems = Math.min(15000, Math.max(1, Number(req.body?.maxItems) || 15000));

    if (!rawFolder) {
      res.status(400).json({ ok: false, error: 'يرجى إدخال مسار المجلد المحلي المطلوب فحصه.' });
      return;
    }

    const resolved = path.resolve(rawFolder);
    if (
      resolved === '/' ||
      resolved.startsWith('/proc') ||
      resolved.startsWith('/sys') ||
      resolved.startsWith('/dev')
    ) {
      res.status(400).json({ ok: false, error: 'لا يُسمح بفحص مجلدات النظام المحمية.' });
      return;
    }

    try {
      const stat = await fs.promises.stat(resolved);
      if (!stat.isDirectory()) {
        res.status(400).json({ ok: false, error: 'المسار المحدد ليس مجلداً صالحاً.' });
        return;
      }
      const items = await scanPs3Folder(resolved, maxItems);
      res.json({ ok: true, folderPath: resolved, count: items.length, items });
    } catch {
      res.status(404).json({
        ok: false,
        error: 'المجلد غير موجود على الجهاز الذي يشغّل الخادم حالياً.',
      });
    }
  });

  app.post('/api/library/fetch-feed', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const check = isPublicHttpUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    try {
      const response = await fetch(check.url.toString(), {
        method: 'GET',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        res.status(502).json({
          ok: false,
          error: `استجاب الخادم الخارجي برمز خطأ HTTP ${response.status}.`,
        });
        return;
      }
      const text = await response.text();
      if (text.length > 15 * 1024 * 1024) {
        res.status(413).json({
          ok: false,
          error: 'يتجاوز حجم الملف الحد الأقصى المسموح به (15 ميجابايت).',
        });
        return;
      }
      res.json({ ok: true, url: check.url.toString(), bytes: text.length, content: text });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: 'تعذر جلب القائمة من الرابط المحدد. تأكد من اتصالك بالإنترنت وصحة الرابط.',
        detail: err instanceof Error ? err.message : 'Fetch error',
      });
    }
  });

  app.post('/api/library/mega-sync', async (req, res) => {
    const requestedRepos: Array<{
      repo: string;
      category?: CatalogItem['category'];
      domain?: string;
    }> = Array.isArray(req.body?.repos)
      ? req.body.repos.slice(0, 15)
      : [
          { repo: 'aldostools/webMAN-MOD', category: 'apps', domain: 'tools' },
          { repo: 'bucanero/apollo-ps3', category: 'apps', domain: 'tools' },
          { repo: 'bucanero/pkgi-ps3', category: 'apps', domain: 'apps' },
          { repo: 'bucanero/artemis-ps3', category: 'apps', domain: 'mods' },
          { repo: 'aldostools/IRISMAN', category: 'apps', domain: 'tools' },
          { repo: 'Zarh/ManaGunZ', category: 'apps', domain: 'tools' },
          { repo: 'libretro/RetroArch', category: 'retro', domain: 'games' },
          { repo: 'HunterBowTen/ps3-pkg-manager', category: 'apps', domain: 'apps' },
        ];

    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'NEXUS-CellXMB-MegaSync',
    };

    const syncedItems: CatalogItem[] = [];
    const repoReports: Array<{ repo: string; releasesCount: number; assetsCount: number; ok: boolean }> = [];

    await Promise.all(
      requestedRepos.map(async (entry) => {
        if (!entry || typeof entry.repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(entry.repo)) {
          return;
        }
        try {
          const resp = await fetch(`https://api.github.com/repos/${entry.repo}/releases?per_page=5`, {
            headers,
            signal: AbortSignal.timeout(6500),
          });
          if (!resp.ok) {
            repoReports.push({ repo: entry.repo, releasesCount: 0, assetsCount: 0, ok: false });
            return;
          }
          const releases = (await resp.json()) as Array<Record<string, unknown>>;
          let assetsAdded = 0;

          for (const rel of releases) {
            const tagName = String(rel.tag_name || 'latest').slice(0, 18);
            const relName = String(rel.name || `${entry.repo.split('/')[1]} ${tagName}`);
            const assets = Array.isArray(rel.assets) ? (rel.assets as Array<Record<string, unknown>>) : [];
            const matchingAssets = assets.filter((a) => {
              const name = typeof a.name === 'string' ? a.name.toLowerCase() : '';
              return (
                name.endsWith('.pkg') ||
                name.endsWith('.zip') ||
                name.endsWith('.7z') ||
                name.endsWith('.p3t') ||
                name.endsWith('.iso')
              );
            });

            if (matchingAssets.length === 0 && typeof rel.html_url === 'string') {
              const baseTitleId = entry.repo
                .split('/')[1]
                .replace(/[^A-Za-z0-9]/g, '')
                .toUpperCase()
                .slice(0, 7)
                .padEnd(7, '0');
              syncedItems.push({
                id: `gh-${entry.repo}-${tagName}`,
                repoId: 'repo-github-megasync',
                title: `${relName} (${tagName})`,
                titleAr: `${relName} — إصدار ${tagName}`,
                titleId: `${baseTitleId}01`,
                category: entry.category || 'apps',
                systemLabel: `GitHub · ${entry.domain || 'homebrew'}`,
                region: 'ALL',
                formats: ['PKG'],
                firmware: 'CFW & HEN',
                sizeMb: 24,
                version: tagName,
                streamable: false,
                coverAccent: '#00a8ff',
                summaryAr: `إصدار رسمي من مستودع ${entry.repo} (${tagName}).`,
                sourceNote: rel.html_url,
                downloadUrl: rel.html_url,
                defaultMods: [],
              });
              assetsAdded += 1;
              continue;
            }

            for (const asset of matchingAssets.slice(0, 3)) {
              const assetName = String(asset.name || 'package.pkg');
              const downloadUrl = String(asset.browser_download_url || '');
              const sizeBytes = Number(asset.size) || 0;
              const sizeMb = Math.max(1, Math.round(sizeBytes / (1024 * 1024)));
              const baseTitleId = entry.repo
                .split('/')[1]
                .replace(/[^A-Za-z0-9]/g, '')
                .toUpperCase()
                .slice(0, 7)
                .padEnd(7, '0');
              const fmt = assetName.toLowerCase().endsWith('.iso')
                ? 'ISO'
                : assetName.toLowerCase().endsWith('.zip') || assetName.toLowerCase().endsWith('.7z')
                ? 'ROM'
                : 'PKG';

              syncedItems.push({
                id: `gh-${entry.repo}-${tagName}-${assetName}`,
                repoId: 'repo-github-megasync',
                title: `${assetName} (${tagName})`,
                titleAr: `${entry.repo.split('/')[1]} ${tagName} — ${assetName}`,
                titleId: `${baseTitleId}01`,
                category: entry.category || 'apps',
                systemLabel: `GitHub Live · ${entry.domain || 'homebrew'}`,
                region: 'ALL',
                formats: [fmt],
                firmware: 'CFW & HEN',
                sizeMb,
                version: tagName,
                streamable: fmt !== 'PKG',
                coverAccent: '#00a8ff',
                summaryAr: `حزمة رسمية مباشرة من GitHub (${entry.repo} · ${tagName} · ${sizeMb} MB).`,
                sourceNote: downloadUrl,
                downloadUrl,
                defaultMods: [],
              });
              assetsAdded += 1;
            }
          }

          repoReports.push({
            repo: entry.repo,
            releasesCount: releases.length,
            assetsCount: assetsAdded,
            ok: true,
          });
        } catch {
          repoReports.push({ repo: entry.repo, releasesCount: 0, assetsCount: 0, ok: false });
        }
      })
    );

    res.json({
      ok: true,
      count: syncedItems.length,
      reports: repoReports,
      items: syncedItems,
    });
  });

  // Global Real Multi-System Database Sync (GameTDB PS3 + HunterBowTen Homebrew + Libretro Redump/No-Intro/FBNeo + PS3-Pro Themes)
  let cachedGlobalSync: {
    builtAt: number;
    items: CatalogItem[];
    sources: Array<{ id: string; label: string; count: number; ok: boolean }>;
  } | null = null;

  app.post('/api/library/global-sync', async (req, res) => {
    const forceRefresh = Boolean(req.body?.force);
    const systemsFilter: string[] | null = Array.isArray(req.body?.systems)
      ? req.body.systems.map((s: unknown) => String(s))
      : null;

    if (!forceRefresh && !systemsFilter && cachedGlobalSync && Date.now() - cachedGlobalSync.builtAt < 30 * 60 * 1000) {
      res.json({
        ok: true,
        cached: true,
        count: cachedGlobalSync.items.length,
        sources: cachedGlobalSync.sources,
        items: cachedGlobalSync.items,
      });
      return;
    }

    const sources: Array<{ id: string; label: string; count: number; ok: boolean }> = [];
    const collected: CatalogItem[] = [];

    const includeSystem = (id: string) => !systemsFilter || systemsFilter.includes(id);

    const tasks: Array<Promise<void>> = [];

    // 1. HunterBowTen PS3 Homebrew Catalog (Direct .PKG URLs + Icons)
    if (includeSystem('homebrew')) {
      tasks.push(
        (async () => {
          try {
            const resp = await fetch(GLOBAL_HOMEBREW_JSON_URL, {
              headers: { 'User-Agent': 'NEXUS-PS3-GlobalSync/1.0' },
              signal: AbortSignal.timeout(12000),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const text = await resp.text();
            const parsed = parseHomebrewCatalogJson(text);
            collected.push(...parsed);
            sources.push({ id: 'homebrew', label: 'PS3 Homebrew Catalog (.PKG)', count: parsed.length, ok: true });
          } catch {
            sources.push({ id: 'homebrew', label: 'PS3 Homebrew Catalog (.PKG)', count: 0, ok: false });
          }
        })()
      );
    }

    // 2. GameTDB Official PS3 Database (ps3tdb.txt)
    if (includeSystem('ps3')) {
      tasks.push(
        (async () => {
          try {
            const resp = await fetch(GLOBAL_PS3TDB_URL, {
              headers: { 'User-Agent': 'NEXUS-PS3-GlobalSync/1.0' },
              signal: AbortSignal.timeout(15000),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const text = await resp.text();
            const parsed = parsePs3TdbText(text, 6500);
            collected.push(...parsed);
            sources.push({ id: 'ps3', label: 'GameTDB PS3 Official', count: parsed.length, ok: true });
          } catch {
            sources.push({ id: 'ps3', label: 'GameTDB PS3 Official', count: 0, ok: false });
          }
        })()
      );
    }

    // 3. PS3-Pro Themes GitHub Archive
    if (includeSystem('themes')) {
      tasks.push(
        (async () => {
          try {
            const resp = await fetch(GLOBAL_THEMES_REPO_URL, {
              headers: {
                Accept: 'application/vnd.github+json',
                'User-Agent': 'NEXUS-PS3-GlobalSync/1.0',
              },
              signal: AbortSignal.timeout(10000),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const entries = (await resp.json()) as Array<Record<string, unknown>>;
            let count = 0;
            if (Array.isArray(entries)) {
              for (const ent of entries) {
                const name = String(ent.name || '');
                const dlUrl = typeof ent.download_url === 'string' ? ent.download_url : '';
                if (!dlUrl || !/\.(p3t|pkg|zip)$/i.test(name)) continue;
                const cleanName = name.replace(/\.(p3t|pkg|zip)$/i, '').replace(/[_-]+/g, ' ');
                const sizeMb = Math.max(1, Math.round((Number(ent.size) || 1024 * 1024) / (1024 * 1024)));
                collected.push({
                  id: `gh-theme-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${count}`,
                  repoId: 'repo-global-themes',
                  title: cleanName,
                  titleAr: `ثيم XMB: ${cleanName}`,
                  titleId: `THM${String(count + 1).padStart(6, '0')}`,
                  category: 'themes',
                  systemLabel: 'XMB Themes · PS3-Pro',
                  region: 'ALL',
                  formats: ['PKG'],
                  firmware: 'CFW & HEN',
                  sizeMb,
                  version: '01.00',
                  streamable: false,
                  coverAccent: '#0EA5E9',
                  summaryAr: `ثيم XMB رسمي من أرشيف PS3-Pro/Themes (${name}).`,
                  sourceNote: dlUrl,
                  downloadUrl: dlUrl,
                  defaultMods: [],
                });
                count++;
              }
            }
            sources.push({ id: 'themes', label: 'PS3-Pro XMB Themes', count, ok: true });
          } catch {
            sources.push({ id: 'themes', label: 'PS3-Pro XMB Themes', count: 0, ok: false });
          }
        })()
      );
    }

    // 4. Libretro Redump / No-Intro / FBNeo DAT Databases
    for (const spec of GLOBAL_DAT_SYSTEMS) {
      if (!includeSystem(spec.id)) continue;
      tasks.push(
        (async () => {
          try {
            const resp = await fetch(spec.datUrl, {
              headers: { 'User-Agent': 'NEXUS-PS3-GlobalSync/1.0' },
              signal: AbortSignal.timeout(18000),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const text = await resp.text();
            const parsed = parseClrMameProDat(text, spec);
            collected.push(...parsed);
            sources.push({ id: spec.id, label: spec.systemLabel, count: parsed.length, ok: true });
          } catch {
            sources.push({ id: spec.id, label: spec.systemLabel, count: 0, ok: false });
          }
        })()
      );
    }

    await Promise.all(tasks);
    const ranked = rankGlobalCatalog(collected);

    if (!systemsFilter && ranked.length > 0) {
      cachedGlobalSync = {
        builtAt: Date.now(),
        items: ranked,
        sources,
      };
    }

    res.json({
      ok: true,
      cached: false,
      count: ranked.length,
      sources,
      items: ranked,
    });
  });

  const allowedThumbnailSystems = new Set(GLOBAL_DAT_SYSTEMS.map((s) => s.thumbnailSystem));
  const libretroCoverCache = new Map<string, { ok: boolean; contentType: string; buf?: Buffer }>();
  app.get('/api/covers/libretro', async (req, res) => {
    const sys = typeof req.query?.sys === 'string' ? req.query.sys.trim() : '';
    const rawName = typeof req.query?.name === 'string' ? req.query.name.trim() : '';
    if (!allowedThumbnailSystems.has(sys) || !rawName || rawName.length > 180) {
      res.status(404).end();
      return;
    }

    const sanitized = rawName.replace(/[&*/:`<>?\\|"]/g, '_');
    const cacheKey = `${sys}::${sanitized}`;
    const cached = libretroCoverCache.get(cacheKey);
    if (cached) {
      if (!cached.ok || !cached.buf) {
        res.status(404).end();
        return;
      }
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buf);
      return;
    }

    const encodedFile = encodeURIComponent(`${sanitized}.png`);
    const url = `https://raw.githubusercontent.com/libretro-thumbnails/${sys}/master/Named_Boxarts/${encodedFile}`;
    try {
      const resp = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (resp.ok) {
        const buf = Buffer.from(await resp.arrayBuffer());
        const contentType = resp.headers.get('content-type') || 'image/png';
        if (libretroCoverCache.size > 500) libretroCoverCache.clear();
        libretroCoverCache.set(cacheKey, { ok: true, contentType, buf });
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(buf);
        return;
      }
    } catch {
      // ignore timeout
    }

    if (libretroCoverCache.size > 500) libretroCoverCache.clear();
    libretroCoverCache.set(cacheKey, { ok: false, contentType: '' });
    res.status(404).end();
  });

  const coverCache = new Map<string, { ok: boolean; contentType: string; buf?: Buffer }>();
  app.get('/api/covers/:titleId', async (req, res) => {
    const rawId = (req.params.titleId || '').toUpperCase().trim();
    if (!/^(?:BLES|BCES|BLUS|BCUS|NPUB|NPUA|NPEB|NPEA|BLJM|BCJS|BLAS|BCAS|BLJS|NPJB)[0-9]{5}$/.test(rawId)) {
      res.status(404).end();
      return;
    }

    const cached = coverCache.get(rawId);
    if (cached) {
      if (!cached.ok || !cached.buf) {
        res.status(404).end();
        return;
      }
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buf);
      return;
    }

    const candidateRegions = rawId.startsWith('BCUS') || rawId.startsWith('BLUS') || rawId.startsWith('NPUB') || rawId.startsWith('NPUA')
      ? ['US', 'EN']
      : rawId.startsWith('BLJM') || rawId.startsWith('BCJS') || rawId.startsWith('BLJS') || rawId.startsWith('NPJB')
      ? ['JA', 'EN']
      : ['EN', 'US'];

    for (const region of candidateRegions) {
      try {
        const url = `https://art.gametdb.com/ps3/cover/${region}/${rawId}.jpg`;
        const resp = await fetch(url, { signal: AbortSignal.timeout(3000) });
        if (resp.ok) {
          const arrayBuf = await resp.arrayBuffer();
          const buf = Buffer.from(arrayBuf);
          const contentType = resp.headers.get('content-type') || 'image/jpeg';
          if (coverCache.size > 500) coverCache.clear();
          coverCache.set(rawId, { ok: true, contentType, buf });
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buf);
          return;
        }
      } catch {
        // try next region
      }
    }

    if (coverCache.size > 500) coverCache.clear();
    coverCache.set(rawId, { ok: false, contentType: '' });
    res.status(404).end();
  });

  app.get('/api/download/probe', async (req, res) => {
    const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    const check = isPublicHttpUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    try {
      let headResp = await fetch(check.url.toString(), {
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });

      if (!headResp.ok || headResp.status === 405) {
        headResp = await fetch(check.url.toString(), {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
        });
      }

      const contentRange = headResp.headers.get('content-range');
      let totalBytes = Number(headResp.headers.get('content-length') || 0);
      if (contentRange) {
        const m = /\/(\d+)$/.exec(contentRange);
        if (m) totalBytes = Number(m[1]);
      }

      const disp = headResp.headers.get('content-disposition') || '';
      const fnMatch = /filename\*?=(?:UTF-8''|")?([^";\r\n"]+)/i.exec(disp);
      const urlName = decodeURIComponent(check.url.pathname.split('/').pop() || 'download.bin');
      const fileName = fnMatch?.[1] ? decodeURIComponent(fnMatch[1].trim()) : urlName;
      const acceptRanges =
        (headResp.headers.get('accept-ranges') || '').toLowerCase().includes('bytes') ||
        headResp.status === 206;

      res.json({
        ok: headResp.ok,
        status: headResp.status,
        url: headResp.url || check.url.toString(),
        fileName: fileName || 'package.bin',
        contentLength: Number.isFinite(totalBytes) ? totalBytes : 0,
        contentType: headResp.headers.get('content-type') || 'application/octet-stream',
        acceptRanges,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر فحص رابط التحميل.',
      });
    }
  });

  app.get('/api/download/stream', async (req, res) => {
    const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    const check = isPublicHttpUrl(rawUrl);
    if (!check.ok) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    const upstreamHeaders: Record<string, string> = {
      'User-Agent': 'NEXUS-Resumable-Downloader/1.0',
    };
    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === 'string' && /^bytes=\d+-\d*$/i.test(rangeHeader.trim())) {
      upstreamHeaders.Range = rangeHeader.trim();
    }

    const controller = new AbortController();
    req.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const upstream = await fetch(check.url.toString(), {
        method: 'GET',
        headers: upstreamHeaders,
        redirect: 'follow',
        signal: controller.signal,
      });

      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).json({
          ok: false,
          error: `استجاب الخادم المصدر بالرمز HTTP ${upstream.status}.`,
        });
        return;
      }

      res.status(upstream.status);
      const passHeaders = [
        'content-type',
        'content-length',
        'content-range',
        'accept-ranges',
        'content-disposition',
        'etag',
        'last-modified',
      ];
      for (const h of passHeaders) {
        const val = upstream.headers.get(h);
        if (val) res.setHeader(h, val);
      }
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Content-Length, Content-Range, Accept-Ranges, Content-Disposition'
      );

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const canContinue = res.write(Buffer.from(value));
          if (!canContinue) {
            await new Promise<void>((resolve) => res.once('drain', resolve));
          }
        }
      }
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        res.status(502).json({
          ok: false,
          error: err instanceof Error ? err.message : 'فشل البث المباشر من الرابط.',
        });
      } else {
        res.end();
      }
    }
  });

  app.get('/api/download/speedtest', (req, res) => {
    const requested = Number(req.query?.bytes) || 1024 * 1024;
    const totalBytes = Math.min(4 * 1024 * 1024, Math.max(64 * 1024, requested));
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(totalBytes));
    res.setHeader('Cache-Control', 'no-store');
    const chunk = Buffer.alloc(64 * 1024, 0x5a);
    let sent = 0;
    while (sent < totalBytes) {
      const next = Math.min(chunk.length, totalBytes - sent);
      res.write(next === chunk.length ? chunk : chunk.subarray(0, next));
      sent += next;
    }
    res.end();
  });

  app.post('/api/ps3/webman', async (req, res) => {
    const ip = typeof req.body?.ip === 'string' ? req.body.ip.trim() : '';
    const commandPath = typeof req.body?.path === 'string' ? req.body.path.trim() : '';

    if (!isPrivateLanIpv4(ip)) {
      res.status(400).json({
        reachable: false,
        error: 'عنوان IP غير صالح. يُسمح فقط بعناوين الشبكة المحلية (مثل 192.168.x.x أو 10.x.x.x).',
      });
      return;
    }

    if (!isAllowedWebmanPath(commandPath)) {
      res.status(400).json({
        reachable: false,
        error: 'أمر webMAN غير مصرح به.',
      });
      return;
    }

    const targetUrl = `http://${ip}${commandPath}`;
    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(2500),
      });
      const text = await response.text();
      res.json({
        reachable: true,
        status: response.status,
        url: targetUrl,
        preview: text.slice(0, 400),
      });
    } catch (err) {
      res.status(200).json({
        reachable: false,
        url: targetUrl,
        error:
          'تعذر الوصول إلى جهاز PS3 على هذه الشبكة (طبيعي عند التشغيل السحابي؛ يعمل عند تشغيل التطبيق محلياً على نفس شبكة الواي فاي مع تفعيل webMAN MOD).',
        detail: err instanceof Error ? err.message : 'Connection timeout',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CellXMB Studio server running on http://0.0.0.0:${port}`);
  });
}

startServer();
