import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_CATALOG, INITIAL_REPOS, THEME_PRESETS } from './data/catalog';
import { MEGA_GITHUB_SOURCES } from './data/megaLibraries';
import type { NexusFileEntry, NexusSectionId } from './data/nexusMockData';
import { loadCustomItemsFromDb, saveCustomItemsToDb } from './utils/libraryDb';
import {
  computeCrc32Hex,
  computeFastSha1Hex,
  deleteDownloadBuffer,
  detectFormatFromFilename,
  executeResumableUrlDownload,
  formatBytes,
  loadDownloadBuffer,
  saveDownloadBuffer,
  type AdvancedDownloadJob,
  type DownloadFormat,
} from './utils/downloadEngine';
import { buildDownloadArtifactForItem } from './utils/packageBuilder';
import type {
  CatalogItem,
  ConsoleState,
  ModPatch,
  PackageFormat,
  RepoSource,
  SaveProgressSlot,
  ThemeConfig,
} from './types/ps3';
import { PlayStageModal } from './components/PlayStageModal';
import { NexusShell } from './components/nexus/NexusShell';
import { NexusGameLibraryView } from './components/nexus/NexusGameLibraryView';
import { NexusAppCenterView } from './components/nexus/NexusAppCenterView';
import { NexusDownloadManagerView } from './components/nexus/NexusDownloadManagerView';
import { NexusPkgCenterView } from './components/nexus/NexusPkgCenterView';
import { NexusModCenterView } from './components/nexus/NexusModCenterView';
import { NexusThemeEngineView } from './components/nexus/NexusThemeEngineView';
import { NexusSystemControlView } from './components/nexus/NexusSystemControlView';
import { NexusNetworkCenterView } from './components/nexus/NexusNetworkCenterView';
import { NexusBackupRestoreView } from './components/nexus/NexusBackupRestoreView';
import { NexusSaveCenterView } from './components/nexus/NexusSaveCenterView';
import { NexusFileManagerView } from './components/nexus/NexusFileManagerView';

const STORAGE_KEYS = {
  saves: 'cellxmb_saves_v1',
  repos: 'cellxmb_repos_v1',
  console: 'cellxmb_console_v1',
  theme: 'cellxmb_theme_v1',
  mods: 'cellxmb_mods_v1',
  favorites: 'cellxmb_favorites_v1',
  downloads: 'cellxmb_adv_downloads_v1',
  initialSync: 'cellxmb_initial_sync_v1',
  globalSync: 'cellxmb_global_sync_v2',
  dlSettings: 'cellxmb_dl_settings_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function mergeInitialRepos(stored: RepoSource[]): RepoSource[] {
  const map = new Map(stored.map((r) => [r.id, r]));
  const mergedBuiltins = INITIAL_REPOS.map((base) => {
    const prev = map.get(base.id);
    return prev ? { ...base, enabled: prev.enabled } : base;
  });
  const customs = stored.filter((r) => r.kind === 'custom');
  return [...customs, ...mergedBuiltins];
}

const DEFAULT_CONSOLE: ConsoleState = {
  ps3Ip: '192.168.1.100',
  netsrvPort: 38008,
  firmwareMode: 'CFW Evilnat 4.91',
  cobraEnabled: true,
  syscallsDisabled: false,
  fanMode: 'auto-temp',
  targetTempC: 65,
  manualFanPercent: 42,
  cpuTempC: 49,
  rsxTempC: 59,
  ledColor: 'green',
  mountedItemId: null,
  mountedFormat: null,
  tmpCacheMb: 0,
  packagesFolderMb: 0,
  freeStorageGb: 0,
};

const DEFAULT_THEME: ThemeConfig = {
  presetId: 'obsidian-sapphire',
  useArtWallpaper: true,
  waveMotion: true,
  highContrastText: false,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NexusSectionId>('library');
  const [selectedGameSystem, setSelectedGameSystem] = useState<string>('all');
  const [powerNotice, setPowerNotice] = useState<string | null>(null);

  const [repos, setRepos] = useState<RepoSource[]>(() =>
    mergeInitialRepos(readStorage(STORAGE_KEYS.repos, INITIAL_REPOS))
  );
  const [customItems, setCustomItems] = useState<CatalogItem[]>([]);
  const [customDbReady, setCustomDbReady] = useState(false);
  const [saveSlots, setSaveSlots] = useState<Record<string, SaveProgressSlot>>(() =>
    readStorage(STORAGE_KEYS.saves, {})
  );
  const [consoleState, setConsoleState] = useState<ConsoleState>(() =>
    readStorage(STORAGE_KEYS.console, DEFAULT_CONSOLE)
  );
  const [theme, setTheme] = useState<ThemeConfig>(() =>
    readStorage(STORAGE_KEYS.theme, DEFAULT_THEME)
  );
  const [customMods, setCustomMods] = useState<Record<string, ModPatch[]>>(() =>
    readStorage(STORAGE_KEYS.mods, {})
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.favorites, [])
  );

  const initialDlSettings = useMemo(
    () =>
      readStorage<{ autoResume: boolean; defaultThreads: 1 | 2 | 4 }>(STORAGE_KEYS.dlSettings, {
        autoResume: true,
        defaultThreads: 4,
      }),
    []
  );
  const [autoResume, setAutoResume] = useState<boolean>(initialDlSettings.autoResume);
  const [defaultThreads, setDefaultThreads] = useState<1 | 2 | 4>(initialDlSettings.defaultThreads);

  const [downloads, setDownloads] = useState<AdvancedDownloadJob[]>(() => {
    const stored = readStorage<AdvancedDownloadJob[]>(STORAGE_KEYS.downloads, []);
    return stored.map((job) => ({
      ...job,
      blobUrl: undefined,
      speedBps: 0,
      status:
        job.status === 'downloading' || job.status === 'probing' || job.status === 'queued'
          ? 'paused'
          : job.status,
    }));
  });

  const [workspaceExternalFiles, setWorkspaceExternalFiles] = useState<NexusFileEntry[]>([]);
  const [modderItemId, setModderItemId] = useState<string>(INITIAL_CATALOG[0].id);
  const [activePlaySession, setActivePlaySession] = useState<{
    item: CatalogItem;
    format: PackageFormat;
  } | null>(null);
  const [megaSyncLoading, setMegaSyncLoading] = useState(false);
  const [globalSyncLoading, setGlobalSyncLoading] = useState(false);

  const abortMapRef = useRef<Map<string, AbortController>>(new Map());
  const bufferMapRef = useRef<Map<string, Uint8Array>>(new Map());
  const downloadsRef = useRef<AdvancedDownloadJob[]>(downloads);
  downloadsRef.current = downloads;

  // Load large user-imported & GitHub-synced catalogs from IndexedDB
  useEffect(() => {
    let active = true;
    loadCustomItemsFromDb().then((loaded) => {
      if (active) {
        if (loaded.length > 0) setCustomItems(loaded);
        setCustomDbReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!customDbReady) return;
    void saveCustomItemsToDb(customItems);
  }, [customItems, customDbReady]);

  // Persist settings, downloads metadata, and user data locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.repos, JSON.stringify(repos));
      localStorage.setItem(STORAGE_KEYS.saves, JSON.stringify(saveSlots));
      localStorage.setItem(STORAGE_KEYS.console, JSON.stringify(consoleState));
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
      localStorage.setItem(STORAGE_KEYS.mods, JSON.stringify(customMods));
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
      localStorage.setItem(
        STORAGE_KEYS.dlSettings,
        JSON.stringify({ autoResume, defaultThreads })
      );
      localStorage.setItem(
        STORAGE_KEYS.downloads,
        JSON.stringify(downloads.map((d) => ({ ...d, blobUrl: undefined })))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [repos, saveSlots, consoleState, theme, customMods, favoriteIds, downloads, autoResume, defaultThreads]);

  const handleImportCustomRepo = useCallback(
    (name: string, url: string, imported: CatalogItem[]) => {
      const repoId = `repo-${Date.now()}`;
      const tagged = imported.map((it) => ({ ...it, repoId }));
      const newRepo: RepoSource = {
        id: repoId,
        name,
        url,
        enabled: true,
        itemCount: tagged.length,
        kind: 'custom',
      };
      setRepos((prev) => [newRepo, ...prev]);
      setCustomItems((prev) => [...tagged, ...prev]);
    },
    []
  );

  const handleSyncMegaGithub = useCallback(async (): Promise<{
    count: number;
    ok: boolean;
    message: string;
  }> => {
    setMegaSyncLoading(true);
    try {
      const resp = await fetch('/api/library/mega-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repos: MEGA_GITHUB_SOURCES }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        return { ok: false, count: 0, message: data.error || 'Failed to sync GitHub repositories.' };
      }
      const synced = Array.isArray(data.items) ? (data.items as CatalogItem[]) : [];
      if (synced.length > 0) {
        handleImportCustomRepo('GitHub Live Releases', 'https://github.com', synced);
      }
      const okRepos = Array.isArray(data.reports)
        ? data.reports.filter((r: { ok: boolean }) => r.ok).length
        : MEGA_GITHUB_SOURCES.length;
      return {
        ok: true,
        count: synced.length,
        message: `Synced ${synced.length} real releases/packages across ${okRepos} GitHub repositories into IndexedDB!`,
      };
    } catch {
      return { ok: false, count: 0, message: 'Network error reaching /api/library/mega-sync.' };
    } finally {
      setMegaSyncLoading(false);
    }
  }, [handleImportCustomRepo]);

  const handleSyncGlobalCatalog = useCallback(
    async (
      force = false
    ): Promise<{ count: number; ok: boolean; message: string }> => {
      setGlobalSyncLoading(true);
      try {
        const resp = await fetch('/api/library/global-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ force }),
        });
        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          return {
            ok: false,
            count: 0,
            message: data.error || 'Failed to sync global game databases.',
          };
        }
        const rawItems = Array.isArray(data.items) ? (data.items as CatalogItem[]) : [];
        const globalRepoId = 'repo-global-database';
        const tagged = rawItems.map((it) => ({ ...it, repoId: globalRepoId }));

        if (tagged.length > 0) {
          setCustomItems((prev) => {
            const preserved = prev.filter(
              (p) => p.repoId !== globalRepoId && !p.id.startsWith('ps3tdb-') && !p.id.startsWith('dat-')
            );
            return [...tagged, ...preserved];
          });
          setRepos((prev) => {
            const existing = prev.find((r) => r.id === globalRepoId);
            const nextRepo: RepoSource = {
              id: globalRepoId,
              name: 'Global Databases (GameTDB PS3 + Redump PS2/PS1/PSP + No-Intro Retro + Homebrew)',
              url: 'https://www.gametdb.com/ps3tdb.txt',
              enabled: true,
              itemCount: tagged.length,
              kind: 'custom',
            };
            if (existing) {
              return prev.map((r) => (r.id === globalRepoId ? nextRepo : r));
            }
            return [nextRepo, ...prev];
          });
        }

        const okCount = Array.isArray(data.sources)
          ? data.sources.filter((s: { ok: boolean }) => s.ok).length
          : 0;
        return {
          ok: true,
          count: tagged.length,
          message: `Synced ${tagged.length.toLocaleString('en-US')} real titles across ${okCount} global databases (PS3/PS2/PS1/PSP/Retro/Homebrew)!`,
        };
      } catch {
        return {
          ok: false,
          count: 0,
          message: 'Network error reaching /api/library/global-sync.',
        };
      } finally {
        setGlobalSyncLoading(false);
      }
    },
    []
  );

  // Auto-sync real GitHub releases & global multi-system databases once when needed
  useEffect(() => {
    if (!customDbReady) return;
    if (customItems.length === 0 && localStorage.getItem(STORAGE_KEYS.initialSync) !== 'done') {
      localStorage.setItem(STORAGE_KEYS.initialSync, 'done');
      void handleSyncMegaGithub();
    }
    if (localStorage.getItem(STORAGE_KEYS.globalSync) !== 'done') {
      localStorage.setItem(STORAGE_KEYS.globalSync, 'done');
      void handleSyncGlobalCatalog(false);
    }
  }, [customDbReady, customItems.length, handleSyncMegaGithub, handleSyncGlobalCatalog]);

  const enabledRepoIds = useMemo(
    () => new Set(repos.filter((r) => r.enabled).map((r) => r.id)),
    [repos]
  );

  const allItems = useMemo(() => {
    const activeCustom = customItems.filter((item) => !item.repoId || enabledRepoIds.has(item.repoId));
    const activeCurated = INITIAL_CATALOG.filter((item) => !item.repoId || enabledRepoIds.has(item.repoId));
    return [...activeCustom, ...activeCurated];
  }, [customItems, enabledRepoIds]);

  const projectApps = useMemo(
    () => allItems.filter((i) => i.category === 'apps' || i.category === 'retro' || i.id.startsWith('gh-')),
    [allItems]
  );

  const systemCounts = useMemo<Record<string, number>>(() => {
    let ps3 = 0;
    let ps2 = 0;
    let ps1 = 0;
    let psp = 0;
    let retro = 0;
    let apps = 0;
    let themes = 0;
    let github = 0;
    for (const it of allItems) {
      if (it.category === 'homebrew-games') {
        ps3++;
      } else if (it.category === 'classics') {
        const lbl = it.systemLabel.toUpperCase();
        if (lbl.includes('PS2')) ps2++;
        else if (lbl.includes('PS1')) ps1++;
        else if (lbl.includes('PSP')) psp++;
        else {
          ps2++;
          ps1++;
          psp++;
        }
      } else if (it.category === 'retro') {
        retro++;
      } else if (it.category === 'apps') {
        apps++;
      } else if (it.category === 'themes') {
        themes++;
      }
      if (it.id.startsWith('gh-') || it.downloadUrl) github++;
    }
    return {
      ps3,
      ps2,
      ps1,
      psp,
      retro,
      apps,
      themes,
      github,
    };
  }, [allItems]);

  const activePreset = THEME_PRESETS[theme.presetId];

  const updateJob = useCallback((jobId: string, patch: Partial<AdvancedDownloadJob>) => {
    setDownloads((prev) => prev.map((j) => (j.id === jobId ? { ...j, ...patch } : j)));
  }, []);

  const triggerBlobSave = (blobUrl: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    a.click();
  };

  const runStreamJob = useCallback(
    async (job: AdvancedDownloadJob) => {
      const existingCtrl = abortMapRef.current.get(job.id);
      if (existingCtrl) existingCtrl.abort();
      const ctrl = new AbortController();
      abortMapRef.current.set(job.id, ctrl);

      const memBuf = bufferMapRef.current.get(job.id) ?? (await loadDownloadBuffer(job.id));

      await executeResumableUrlDownload(job, memBuf, ctrl.signal, {
        onProgress: (patch) => updateJob(job.id, patch),
        onComplete: async (finalBytes, patch) => {
          abortMapRef.current.delete(job.id);
          bufferMapRef.current.set(job.id, finalBytes);
          await saveDownloadBuffer(job.id, finalBytes);
          const copy = new Uint8Array(finalBytes.length);
          copy.set(finalBytes);
          const mime = patch.mimeType || job.mimeType || 'application/octet-stream';
          const blobUrl = URL.createObjectURL(new Blob([copy.buffer], { type: mime }));
          const fileName = patch.fileName || job.fileName;
          updateJob(job.id, { ...patch, blobUrl });
          triggerBlobSave(blobUrl, fileName);
        },
        onPauseOrInterrupt: async (partialBytes, reason, errMsg) => {
          abortMapRef.current.delete(job.id);
          if (partialBytes.length > 0) {
            bufferMapRef.current.set(job.id, partialBytes);
            await saveDownloadBuffer(job.id, partialBytes);
          }
          const currentAutoResume = downloadsRef.current.find((d) => d.id === job.id)?.autoResume ?? autoResume;
          updateJob(job.id, {
            status:
              reason === 'paused'
                ? 'paused'
                : currentAutoResume
                ? 'retrying'
                : 'error',
            downloadedBytes: partialBytes.length,
            speedBps: 0,
            etaSeconds: null,
            errorMessage: reason === 'paused' ? undefined : errMsg || 'Connection interrupted — paused at byte offset',
            updatedAt: new Date().toISOString(),
          });
        },
      });
    },
    [autoResume, updateJob]
  );

  // Auto-resume any 'retrying' jobs when browser connectivity comes back online
  useEffect(() => {
    const handleOnline = () => {
      if (!autoResume) return;
      const toResume = downloadsRef.current.filter((j) => j.status === 'retrying' && j.sourceUrl);
      for (const job of toResume) {
        void runStreamJob(job);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [autoResume, runStreamJob]);

  const handleStartUrlDownload = useCallback(
    (url: string, formatPick: DownloadFormat | 'AUTO', threads: 1 | 2 | 4) => {
      let guessedName = 'package.bin';
      try {
        const u = new URL(url);
        const seg = u.pathname.split('/').filter(Boolean).pop();
        if (seg) guessedName = decodeURIComponent(seg);
      } catch {
        // fallback name
      }
      const detectedFormat = formatPick === 'AUTO' ? detectFormatFromFilename(guessedName, 'PKG') : formatPick;
      const now = new Date().toISOString();
      const job: AdvancedDownloadJob = {
        id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: `url-${Date.now()}`,
        title: guessedName,
        titleId: 'DIRECTURL',
        format: detectedFormat,
        sourceUrl: url,
        mode: 'stream-url',
        status: 'probing',
        downloadedBytes: 0,
        totalBytes: 0,
        progress: 0,
        speedBps: 0,
        peakSpeedBps: 0,
        etaSeconds: null,
        threads,
        supportsRange: false,
        autoResume,
        sha1: 'PENDING',
        crc32Hex: 'PENDING',
        fileName: guessedName,
        mimeType: 'application/octet-stream',
        createdAt: now,
        updatedAt: now,
      };
      setDownloads((prev) => [job, ...prev]);
      void runStreamJob(job);
    },
    [autoResume, runStreamJob]
  );

  const handleQueueDownload = useCallback(
    async (item: CatalogItem, format: PackageFormat) => {
      if (item.downloadUrl && /^https?:\/\//i.test(item.downloadUrl)) {
        const dlFormat = detectFormatFromFilename(item.downloadUrl, format as DownloadFormat);
        const fileName = (() => {
          try {
            const p = new URL(item.downloadUrl).pathname.split('/').filter(Boolean).pop();
            return p ? decodeURIComponent(p) : `${item.titleId}.${dlFormat.toLowerCase()}`;
          } catch {
            return `${item.titleId}.${dlFormat.toLowerCase()}`;
          }
        })();
        const now = new Date().toISOString();
        const job: AdvancedDownloadJob = {
          id: `dl-${item.id}-${Date.now()}`,
          itemId: item.id,
          title: item.title,
          titleId: item.titleId,
          format: dlFormat,
          sourceUrl: item.downloadUrl,
          mode: 'stream-url',
          status: 'probing',
          downloadedBytes: 0,
          totalBytes: Math.round((item.sizeMb || 0) * 1024 * 1024),
          progress: 0,
          speedBps: 0,
          peakSpeedBps: 0,
          etaSeconds: null,
          threads: defaultThreads,
          supportsRange: true,
          autoResume,
          sha1: 'PENDING',
          crc32Hex: 'PENDING',
          fileName,
          mimeType: 'application/octet-stream',
          createdAt: now,
          updatedAt: now,
        };
        setDownloads((prev) => [job, ...prev]);
        void runStreamJob(job);
        return;
      }

      // Build real binary container (.pkg or .zip ps3netsrv starter kit)
      const t0 = performance.now();
      const artifact = buildDownloadArtifactForItem(item, format, activePreset.accentHex);
      const elapsedSec = Math.max(0.01, (performance.now() - t0) / 1000);
      const copy = new Uint8Array(artifact.bytes.length);
      copy.set(artifact.bytes);
      const [sha1, crc32Hex] = await Promise.all([
        computeFastSha1Hex(copy),
        Promise.resolve(computeCrc32Hex(copy)),
      ]);

      const blobUrl = URL.createObjectURL(new Blob([copy.buffer], { type: artifact.mimeType }));
      triggerBlobSave(blobUrl, artifact.filename);

      const jobId = `pkg-${item.id}-${format}-${Date.now()}`;
      bufferMapRef.current.set(jobId, copy);
      await saveDownloadBuffer(jobId, copy);

      const speedBps = copy.length / elapsedSec;
      const now = new Date().toISOString();
      const job: AdvancedDownloadJob = {
        id: jobId,
        itemId: item.id,
        title: item.title,
        titleId: item.titleId,
        format: format as DownloadFormat,
        mode: 'package-build',
        status: 'verified',
        downloadedBytes: copy.length,
        totalBytes: copy.length,
        progress: 100,
        speedBps,
        peakSpeedBps: speedBps,
        etaSeconds: 0,
        threads: 1,
        supportsRange: false,
        autoResume,
        sha1,
        crc32Hex,
        fileName: artifact.filename,
        mimeType: artifact.mimeType,
        blobUrl,
        createdAt: now,
        updatedAt: now,
      };
      setDownloads((prev) => [job, ...prev]);
    },
    [activePreset.accentHex, autoResume, defaultThreads, runStreamJob]
  );

  const handleTogglePauseResume = useCallback(
    (jobId: string) => {
      const target = downloadsRef.current.find((j) => j.id === jobId);
      if (!target) return;
      if (target.status === 'downloading' || target.status === 'probing' || target.status === 'queued') {
        abortMapRef.current.get(jobId)?.abort();
        updateJob(jobId, { status: 'paused', speedBps: 0, etaSeconds: null });
      } else if ((target.status === 'paused' || target.status === 'retrying' || target.status === 'error') && target.sourceUrl) {
        void runStreamJob(target);
      }
    },
    [runStreamJob, updateJob]
  );

  const handleRetryDownload = useCallback(
    (jobId: string) => {
      const target = downloadsRef.current.find((j) => j.id === jobId);
      if (target?.sourceUrl) {
        void runStreamJob(target);
      }
    },
    [runStreamJob]
  );

  const handleRemoveDownload = useCallback((jobId: string) => {
    abortMapRef.current.get(jobId)?.abort();
    abortMapRef.current.delete(jobId);
    bufferMapRef.current.delete(jobId);
    void deleteDownloadBuffer(jobId);
    setDownloads((prev) => {
      const target = prev.find((j) => j.id === jobId);
      if (target?.blobUrl) URL.revokeObjectURL(target.blobUrl);
      return prev.filter((j) => j.id !== jobId);
    });
  }, []);

  const handleClearCompleted = useCallback(() => {
    setDownloads((prev) => {
      for (const j of prev) {
        if (j.status === 'verified') {
          if (j.blobUrl) URL.revokeObjectURL(j.blobUrl);
          bufferMapRef.current.delete(j.id);
          void deleteDownloadBuffer(j.id);
        }
      }
      return prev.filter((j) => j.status !== 'verified');
    });
  }, []);

  const handleSaveToDisk = useCallback(async (job: AdvancedDownloadJob) => {
    if (job.blobUrl) {
      triggerBlobSave(job.blobUrl, job.fileName);
      return;
    }
    const buf = bufferMapRef.current.get(job.id) ?? (await loadDownloadBuffer(job.id));
    if (buf) {
      const copy = new Uint8Array(buf.length);
      copy.set(buf);
      const url = URL.createObjectURL(new Blob([copy.buffer], { type: job.mimeType || 'application/octet-stream' }));
      updateJob(job.id, { blobUrl: url });
      triggerBlobSave(url, job.fileName);
      return;
    }
    if (job.sourceUrl) {
      void runStreamJob(job);
    }
  }, [runStreamJob, updateJob]);

  const handleSendToFileManager = useCallback((job: AdvancedDownloadJob) => {
    const fType: NexusFileEntry['type'] =
      job.format === 'PKG' ||
      job.format === 'ISO' ||
      job.format === 'ZIP' ||
      job.format === 'PUP' ||
      job.format === 'ROM' ||
      job.format === 'BIN' ||
      job.format === 'SFO' ||
      job.format === 'JSON'
        ? job.format
        : 'BIN';

    const entry: NexusFileEntry = {
      id: `dlfile-${job.id}`,
      name: job.fileName,
      size: formatBytes(job.downloadedBytes),
      sizeBytes: job.downloadedBytes,
      type: fType,
      date: job.updatedAt.slice(0, 16).replace('T', ' '),
      status: 'Verified SHA-1',
      sha1: job.sha1,
      artKey: 'galaxy',
      path: `/dev_hdd0/packages/${job.fileName}`,
    };
    setWorkspaceExternalFiles((prev) => [entry, ...prev.filter((p) => p.id !== entry.id)]);
  }, []);

  const handleMountInstantPlay = (item: CatalogItem, format: PackageFormat) => {
    setConsoleState((prev) => ({
      ...prev,
      mountedItemId: item.id,
      mountedFormat: format,
    }));
    setSaveSlots((prev) => {
      if (prev[item.id]) return prev;
      return {
        ...prev,
        [item.id]: {
          itemId: item.id,
          titleId: item.titleId,
          progressPercent: 10,
          lastPlayedAt: new Date().toISOString(),
          playMinutes: 5,
          checkpointLabel: 'Instant Session Checkpoint',
        },
      };
    });
    setActivePlaySession({ item, format });
  };

  const handleSaveStageProgress = (
    item: CatalogItem,
    progressPercent: number,
    checkpointLabel: string
  ) => {
    setSaveSlots((prev) => {
      const current = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          itemId: item.id,
          titleId: item.titleId,
          progressPercent: Math.max(current?.progressPercent ?? 0, Math.min(100, progressPercent)),
          lastPlayedAt: new Date().toISOString(),
          playMinutes: (current?.playMinutes ?? 0) + 5,
          checkpointLabel,
        },
      };
    });
  };

  const handleToggleMod = (itemId: string, modId: string) => {
    const baseItem = allItems.find((i) => i.id === itemId);
    const currentList = customMods[itemId] ?? baseItem?.defaultMods ?? [];
    const updated = currentList.map((m) =>
      m.id === modId ? { ...m, enabled: !m.enabled } : m
    );
    setCustomMods((prev) => ({ ...prev, [itemId]: updated }));
  };

  const handleAddCustomMod = (itemId: string, mod: ModPatch) => {
    const baseItem = allItems.find((i) => i.id === itemId);
    const currentList = customMods[itemId] ?? baseItem?.defaultMods ?? [];
    setCustomMods((prev) => ({ ...prev, [itemId]: [mod, ...currentList] }));
  };

  const handleCleanTmpCache = () => {
    setConsoleState((prev) => ({
      ...prev,
      tmpCacheMb: 0,
    }));
  };

  const handleToggleFavorite = (itemId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [itemId, ...prev]
    );
  };

  const handleQuickAddGame = (item: CatalogItem, autoPlay: boolean) => {
    const quickRepoId = 'repo-user-quickadd';
    const taggedItem: CatalogItem = { ...item, repoId: quickRepoId };
    setCustomItems((prev) => [taggedItem, ...prev]);
    setRepos((prev) => {
      const exists = prev.find((r) => r.id === quickRepoId);
      if (exists) {
        return prev.map((r) =>
          r.id === quickRepoId ? { ...r, enabled: true, itemCount: r.itemCount + 1 } : r
        );
      }
      return [
        {
          id: quickRepoId,
          name: 'User Custom Library',
          url: 'local://user-library',
          enabled: true,
          itemCount: 1,
          kind: 'custom',
        },
        ...prev,
      ];
    });
    if (autoPlay) {
      handleMountInstantPlay(taggedItem, taggedItem.formats[0]);
    }
  };

  const modderItems = useMemo(() => {
    const slice = allItems.slice(0, 100);
    if (slice.some((i) => i.id === modderItemId)) return slice;
    return [...allItems.filter((i) => i.id === modderItemId), ...allItems.slice(0, 99)];
  }, [allItems, modderItemId]);

  const verifiedCount = useMemo(
    () => downloads.filter((d) => d.status === 'verified').length,
    [downloads]
  );

  return (
    <NexusShell
      activeSection={activeSection}
      onSelectSection={(sec) => {
        setPowerNotice(null);
        setActiveSection(sec);
      }}
      consoleState={consoleState}
      theme={theme}
      selectedGameSystem={selectedGameSystem}
      onSelectGameSystem={(sysId) => {
        setSelectedGameSystem(sysId);
        setActiveSection('library');
      }}
      totalCatalogCount={allItems.length}
      systemCounts={systemCounts}
      downloadsCount={downloads.length}
      verifiedCount={verifiedCount}
      onPowerOffToast={() =>
        setPowerNotice(
          `Standby / Shutdown staged for PS3 (${consoleState.ps3Ip}). Use System Control -> webMAN MOD Bridge to send /shutdown.ps3.`
        )
      }
    >
      {powerNotice && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-rose-400/50 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200">
          <span>{powerNotice}</span>
          <button
            type="button"
            onClick={() => setPowerNotice(null)}
            className="text-rose-200 underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeSection === 'library' && (
        <NexusGameLibraryView
          items={allItems}
          favoriteIds={favoriteIds}
          saveSlots={saveSlots}
          mountedItemId={consoleState.mountedItemId}
          selectedSystemId={selectedGameSystem}
          onMountInstantPlay={handleMountInstantPlay}
          onQueueDownload={handleQueueDownload}
          onToggleFavorite={handleToggleFavorite}
          onOpenInModder={(item) => {
            setModderItemId(item.id);
            setActiveSection('mods');
          }}
          onQuickAddGame={handleQuickAddGame}
          onImportCustomRepo={handleImportCustomRepo}
          onSyncMegaGithub={handleSyncMegaGithub}
          megaSyncLoading={megaSyncLoading}
          onSyncGlobalCatalog={handleSyncGlobalCatalog}
          globalSyncLoading={globalSyncLoading}
        />
      )}

      {activeSection === 'apps' && (
        <NexusAppCenterView
          projectApps={projectApps}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onQueueDownload={handleQueueDownload}
          onMountInstantPlay={handleMountInstantPlay}
          onNavigateSection={setActiveSection}
          onSyncMegaGithub={handleSyncMegaGithub}
          megaSyncLoading={megaSyncLoading}
        />
      )}

      {activeSection === 'downloads' && (
        <NexusDownloadManagerView
          downloads={downloads}
          autoResume={autoResume}
          defaultThreads={defaultThreads}
          onToggleAutoResume={() => setAutoResume((v) => !v)}
          onChangeDefaultThreads={setDefaultThreads}
          onStartUrlDownload={handleStartUrlDownload}
          onTogglePauseResume={handleTogglePauseResume}
          onRetryDownload={handleRetryDownload}
          onRemoveDownload={handleRemoveDownload}
          onClearCompleted={handleClearCompleted}
          onSaveToDisk={handleSaveToDisk}
          onSendToFileManager={handleSendToFileManager}
          onNavigateSection={setActiveSection}
        />
      )}

      {activeSection === 'pkg' && (
        <NexusPkgCenterView
          items={allItems}
          customItems={customItems}
          liveDownloads={downloads}
          ps3Ip={consoleState.ps3Ip}
          accentBtnClass={activePreset.btnClass}
          accentHex={activePreset.accentHex}
          onQueueDownload={handleQueueDownload}
          onTogglePauseResume={handleTogglePauseResume}
          onOpenPkgInspector={() => setActiveSection('mods')}
          onSyncMegaGithub={handleSyncMegaGithub}
          megaSyncLoading={megaSyncLoading}
        />
      )}

      {activeSection === 'mods' && (
        <NexusModCenterView
          items={modderItems}
          selectedItemId={modderItemId}
          customMods={customMods}
          accentBtnClass={activePreset.btnClass}
          onSelectItem={setModderItemId}
          onToggleMod={handleToggleMod}
          onAddCustomMod={handleAddCustomMod}
          onMountInstantPlay={handleMountInstantPlay}
          onQueueDownload={handleQueueDownload}
        />
      )}

      {activeSection === 'themes' && (
        <NexusThemeEngineView
          theme={theme}
          onUpdateTheme={(patch) => setTheme((prev) => ({ ...prev, ...patch }))}
          onQueueDownload={handleQueueDownload}
        />
      )}

      {activeSection === 'system' && (
        <NexusSystemControlView
          consoleState={consoleState}
          accentBtnClass={activePreset.btnClass}
          onUpdateConsole={(patch) => setConsoleState((prev) => ({ ...prev, ...patch }))}
          onCleanTmpCache={handleCleanTmpCache}
        />
      )}

      {activeSection === 'network' && (
        <NexusNetworkCenterView
          ps3Ip={consoleState.ps3Ip}
          liveDownloads={downloads}
          onTogglePauseResume={handleTogglePauseResume}
          onRemoveDownload={handleRemoveDownload}
        />
      )}

      {activeSection === 'backup' && (
        <NexusBackupRestoreView
          items={allItems}
          consoleState={consoleState}
          saveSlots={saveSlots}
          customMods={customMods}
          onRestoreState={(patch) => {
            if (patch.consoleState) {
              setConsoleState((prev) => ({ ...prev, ...patch.consoleState }));
            }
            if (patch.saveSlots) {
              setSaveSlots((prev) => ({ ...prev, ...patch.saveSlots }));
            }
          }}
        />
      )}

      {activeSection === 'saves' && (
        <NexusSaveCenterView
          saveSlots={saveSlots}
          items={allItems}
          favoriteIds={favoriteIds}
          onRestoreSaveSlot={(slot) =>
            setSaveSlots((prev) => ({ ...prev, [slot.itemId]: slot }))
          }
          onBrowseGames={() => setActiveSection('library')}
        />
      )}

      {activeSection === 'files' && (
        <NexusFileManagerView
          externalFiles={workspaceExternalFiles}
          onNavigateSection={setActiveSection}
          onImportScannedItems={handleImportCustomRepo}
        />
      )}

      {/* Interactive Instant-Play Stage & PS3 Mount Bridge */}
      {activePlaySession && (
        <PlayStageModal
          item={activePlaySession.item}
          format={activePlaySession.format}
          consoleState={consoleState}
          saveSlot={saveSlots[activePlaySession.item.id]}
          accentBtnClass={activePreset.btnClass}
          accentHex={activePreset.accentHex}
          onClose={() => setActivePlaySession(null)}
          onSaveProgress={handleSaveStageProgress}
          onQueueDownload={handleQueueDownload}
        />
      )}
    </NexusShell>
  );
}
