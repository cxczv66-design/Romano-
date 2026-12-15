import { useEffect, useMemo, useState } from 'react';
import { INITIAL_CATALOG, INITIAL_REPOS, THEME_PRESETS } from './data/catalog';
import { MEGA_GITHUB_SOURCES, generateMegaMultiSystemCatalog } from './data/megaLibraries';
import type { NexusSectionId } from './data/nexusMockData';
import { generateExpandedCatalog } from './utils/bulkCatalog';
import { loadCustomItemsFromDb, saveCustomItemsToDb } from './utils/libraryDb';
import { buildDownloadArtifactForItem } from './utils/packageBuilder';
import type {
  CatalogItem,
  ConsoleState,
  DownloadJob,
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
  tmpCacheMb: 480,
  packagesFolderMb: 2150,
  freeStorageGb: 184.5,
};

const DEFAULT_THEME: ThemeConfig = {
  presetId: 'obsidian-sapphire',
  useArtWallpaper: true,
  waveMotion: true,
  highContrastText: false,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NexusSectionId>('library');
  const [selectedGameSystem, setSelectedGameSystem] = useState<string>('ps3');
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

  const [downloads, setDownloads] = useState<DownloadJob[]>([]);
  const [modderItemId, setModderItemId] = useState<string>(INITIAL_CATALOG[0].id);
  const [activePlaySession, setActivePlaySession] = useState<{
    item: CatalogItem;
    format: PackageFormat;
  } | null>(null);

  // Load large user-imported catalogs from IndexedDB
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

  // Persist user settings/repos locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.repos, JSON.stringify(repos));
      localStorage.setItem(STORAGE_KEYS.saves, JSON.stringify(saveSlots));
      localStorage.setItem(STORAGE_KEYS.console, JSON.stringify(consoleState));
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
      localStorage.setItem(STORAGE_KEYS.mods, JSON.stringify(customMods));
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [repos, saveSlots, consoleState, theme, customMods, favoriteIds]);

  // Simulate realistic download progress + SHA-1 verification for queued jobs
  useEffect(() => {
    const hasActive = downloads.some((d) => d.status === 'downloading' || d.status === 'queued');
    if (!hasActive) return;

    const timer = setInterval(() => {
      setDownloads((prev) =>
        prev.map((job) => {
          if (job.status === 'paused' || job.status === 'verified') return job;
          const nextProg = Math.min(100, job.progress + 20);
          return {
            ...job,
            progress: nextProg,
            status: nextProg >= 100 ? 'verified' : 'downloading',
          };
        })
      );
    }, 650);

    return () => clearInterval(timer);
  }, [downloads]);

  const scale10kItems = useMemo(() => generateExpandedCatalog(10000, 'builtin-scale-10k'), []);
  const megaMultiSystemItems = useMemo(() => generateMegaMultiSystemCatalog(450), []);
  const [megaSyncLoading, setMegaSyncLoading] = useState(false);

  const enabledRepoIds = useMemo(
    () => new Set(repos.filter((r) => r.enabled).map((r) => r.id)),
    [repos]
  );

  const allItems = useMemo(() => {
    const activeCustom = customItems.filter((item) => !item.repoId || enabledRepoIds.has(item.repoId));
    const activeCurated = INITIAL_CATALOG.filter((item) => !item.repoId || enabledRepoIds.has(item.repoId));
    const activeScale = enabledRepoIds.has('builtin-scale-10k')
      ? [...megaMultiSystemItems, ...scale10kItems]
      : [];
    return [...activeCustom, ...activeCurated, ...activeScale];
  }, [customItems, enabledRepoIds, megaMultiSystemItems, scale10kItems]);

  const projectApps = useMemo(
    () => allItems.filter((i) => i.category === 'apps' || i.category === 'retro').slice(0, 200),
    [allItems]
  );

  const activePreset = THEME_PRESETS[theme.presetId];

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

  const handleQueueDownload = (item: CatalogItem, format: PackageFormat) => {
    if (item.downloadUrl) {
      const a = document.createElement('a');
      a.href = item.downloadUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = `${item.titleId}.${format === 'PKG' ? 'pkg' : 'bin'}`;
      a.click();

      setDownloads((prev) => [
        {
          id: `${item.id}-${format}-${Date.now()}`,
          itemId: item.id,
          title: item.title,
          titleId: item.titleId,
          format,
          sizeMb: item.sizeMb,
          progress: 100,
          status: 'verified',
          sha1: 'EXTERNAL-HTTPS-SOURCE',
          downloadUrl: item.downloadUrl,
        },
        ...prev,
      ]);
      return;
    }

    const artifact = buildDownloadArtifactForItem(item, format, activePreset.accentHex);
    const copy = new Uint8Array(artifact.bytes.length);
    copy.set(artifact.bytes);
    const blobUrl = URL.createObjectURL(new Blob([copy.buffer], { type: artifact.mimeType }));

    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = artifact.filename;
    a.click();

    setDownloads((prev) => [
      {
        id: `${item.id}-${format}-${Date.now()}`,
        itemId: item.id,
        title: item.title,
        titleId: item.titleId,
        format,
        sizeMb: item.sizeMb,
        progress: 100,
        status: 'verified',
        sha1: artifact.sha1Hex,
        fileName: artifact.filename,
        blobUrl,
      },
      ...prev,
    ]);
  };

  const handleToggleDownloadPause = (jobId: string) => {
    setDownloads((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? { ...j, status: j.status === 'paused' ? 'downloading' : 'paused' }
          : j
      )
    );
  };

  const handleRemoveDownload = (jobId: string) => {
    setDownloads((prev) => {
      const target = prev.find((j) => j.id === jobId);
      if (target?.blobUrl) {
        URL.revokeObjectURL(target.blobUrl);
      }
      return prev.filter((j) => j.id !== jobId);
    });
  };

  const handleImportCustomRepo = (name: string, url: string, imported: CatalogItem[]) => {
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
  };

  const handleSyncMegaGithub = async (): Promise<{ count: number; ok: boolean; message: string }> => {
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
        handleImportCustomRepo('GitHub Live Mega-Sync', 'https://github.com', synced);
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
      freeStorageGb: Number((prev.freeStorageGb + prev.tmpCacheMb / 1024).toFixed(1)),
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
      downloadsCount={downloads.length + 5}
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
          liveDownloads={downloads}
          onToggleLivePause={handleToggleDownloadPause}
          onRemoveLiveDownload={handleRemoveDownload}
          onNavigateSection={setActiveSection}
        />
      )}

      {activeSection === 'pkg' && (
        <NexusPkgCenterView
          items={allItems}
          customItems={customItems}
          ps3Ip={consoleState.ps3Ip}
          accentBtnClass={activePreset.btnClass}
          accentHex={activePreset.accentHex}
          onQueueDownload={handleQueueDownload}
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

      {activeSection === 'network' && <NexusNetworkCenterView ps3Ip={consoleState.ps3Ip} />}

      {activeSection === 'backup' && (
        <NexusBackupRestoreView consoleState={consoleState} saveSlots={saveSlots} />
      )}

      {activeSection === 'saves' && (
        <NexusSaveCenterView saveSlots={saveSlots} items={allItems} />
      )}

      {activeSection === 'files' && (
        <NexusFileManagerView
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
