import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import type { CatalogItem, ConsoleState, ModPatch, SaveProgressSlot } from '../../types/ps3';
import { formatBytes } from '../../utils/downloadEngine';
import { buildZipArchive, parseZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface BackupHistoryEntry {
  id: string;
  name: string;
  size: string;
  date: string;
}

interface NexusBackupRestoreViewProps {
  items: CatalogItem[];
  consoleState: ConsoleState;
  saveSlots: Record<string, SaveProgressSlot>;
  customMods?: Record<string, ModPatch[]>;
  onRestoreState?: (patch: {
    consoleState?: Partial<ConsoleState>;
    saveSlots?: Record<string, SaveProgressSlot>;
  }) => void;
}

const BACKUP_TABS = ['Backup Catalog', 'Restore Backup', 'Backup Saves', 'Restore Saves'] as const;
const BACKUP_HISTORY_KEY = 'cellxmb_backup_history_v1';

export function NexusBackupRestoreView({
  items,
  consoleState,
  saveSlots,
  customMods = {},
  onRestoreState,
}: NexusBackupRestoreViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof BACKUP_TABS)[number]>('Backup Catalog');
  const selectableItems = useMemo(() => items.slice(0, 12), [items]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(selectableItems.map((g) => g.id))
  );
  const [recentBackups, setRecentBackups] = useState<BackupHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(BACKUP_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as BackupHistoryEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [includeSaves, setIncludeSaves] = useState(true);
  const [includeSettings, setIncludeSettings] = useState(true);
  const [includeMods, setIncludeMods] = useState(true);
  const [lastBackupBytes, setLastBackupBytes] = useState<number>(0);
  const [lastBackupMs, setLastBackupMs] = useState<number | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(recentBackups));
    } catch {
      // ignore storage errors
    }
  }, [recentBackups]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      let restoredConsole: Partial<ConsoleState> | undefined;
      let restoredSaves: Record<string, SaveProgressSlot> | undefined;
      let restoredCount = 0;

      if (file.name.toLowerCase().endsWith('.json')) {
        const text = await file.text();
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (parsed.consoleState && typeof parsed.consoleState === 'object') {
          restoredConsole = parsed.consoleState as Partial<ConsoleState>;
        }
        if (parsed.saveSlots && typeof parsed.saveSlots === 'object') {
          restoredSaves = parsed.saveSlots as Record<string, SaveProgressSlot>;
        }
      } else {
        const buf = new Uint8Array(await file.arrayBuffer());
        const entries = await parseZipArchive(buf);
        if (entries.length === 0) {
          setBackupNotice(`Archive "${file.name}" contained no readable backup entries.`);
          return;
        }
        for (const entry of entries) {
          if (entry.path.endsWith('NEXUS_CONSOLE_SETTINGS.json')) {
            restoredConsole = JSON.parse(entry.text) as Partial<ConsoleState>;
          } else if (entry.path.endsWith('SAVES_INDEX.json')) {
            restoredSaves = JSON.parse(entry.text) as Record<string, SaveProgressSlot>;
          } else if (entry.path.endsWith('NEXUS_BACKUP_MANIFEST.json')) {
            const manifest = JSON.parse(entry.text) as { items?: unknown[] };
            if (Array.isArray(manifest.items)) restoredCount = manifest.items.length;
          }
        }
      }

      if (!restoredConsole && !restoredSaves && restoredCount === 0) {
        setBackupNotice(`Loaded "${file.name}", but no NEXUS settings or save manifest was found inside.`);
        return;
      }

      onRestoreState?.({ consoleState: restoredConsole, saveSlots: restoredSaves });
      const savedCount = restoredSaves ? Object.keys(restoredSaves).length : 0;
      setProgress(100);
      setBackupNotice(
        `Restored backup "${file.name}" (${savedCount} save slots${
          restoredCount > 0 ? `, ${restoredCount} titles` : ''
        }${restoredConsole ? ', console settings' : ''})!`
      );
    } catch {
      setBackupNotice(`Failed to parse backup file "${file.name}". Please choose a valid .zip or .json backup.`);
    }
  };

  const handleStartBackup = () => {
    const selected = selectableItems.filter((g) => checkedIds.has(g.id));
    if (selected.length === 0 && !includeSaves && !includeSettings) {
      setBackupNotice('Select at least one title or backup option.');
      return;
    }

    const t0 = performance.now();
    setProgress(40);
    const files: { path: string; data: string }[] = [
      {
        path: 'NEXUS_BACKUP_MANIFEST.json',
        data: JSON.stringify(
          {
            createdAt: new Date().toISOString(),
            itemCount: selected.length,
            items: selected.map((s) => ({
              id: s.id,
              title: s.title,
              titleId: s.titleId,
              sizeMb: s.sizeMb,
              downloadUrl: s.downloadUrl || '',
            })),
          },
          null,
          2
        ),
      },
    ];
    if (includeSaves) {
      files.push({
        path: 'dev_hdd0/home/00000001/savedata/SAVES_INDEX.json',
        data: JSON.stringify(saveSlots, null, 2),
      });
    }
    if (includeSettings) {
      files.push({
        path: 'dev_hdd0/tmp/NEXUS_CONSOLE_SETTINGS.json',
        data: JSON.stringify(consoleState, null, 2),
      });
    }
    if (includeMods) {
      files.push({
        path: 'dev_hdd0/tmp/NEXUS_CUSTOM_MODS.json',
        data: JSON.stringify(customMods, null, 2),
      });
    }

    const zipBytes = buildZipArchive(files);
    const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const url = URL.createObjectURL(new Blob([copy.buffer], { type: 'application/zip' }));
    const fileName = `NEXUS_Backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.zip`;
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    setLastBackupBytes(zipBytes.length);
    setLastBackupMs(elapsedMs);
    setProgress(100);
    setRecentBackups((prev) => [
      {
        id: `rb-${Date.now()}`,
        name: fileName,
        size: formatBytes(zipBytes.length),
        date: new Date().toLocaleDateString('en-GB'),
      },
      ...prev.slice(0, 9),
    ]);
    setBackupNotice(`Built & downloaded real ZIP archive (${fileName}, ${formatBytes(zipBytes.length)}) in ${elapsedMs} ms!`);
  };

  return (
    <div className="space-y-3">
      <input
        ref={restoreInputRef}
        type="file"
        accept=".zip,.json"
        onChange={handleRestoreFileChange}
        className="hidden"
      />
      {/* Top Tabs */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {BACKUP_TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
              }`}
            >
              {tab.includes('Restore') ? (
                <RotateCcw className="h-3.5 w-3.5 text-emerald-300" />
              ) : tab.includes('Saves') ? (
                <Save className="h-3.5 w-3.5 text-violet-300" />
              ) : (
                <Database className="h-3.5 w-3.5 text-cyan-300" />
              )}
              <span>{tab}</span>
            </button>
          );
        })}
      </div>

      {backupNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {backupNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          {(activeTab === 'Restore Backup' || activeTab === 'Restore Saves') && (
            <section className="nexus-panel-bright flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/50 p-3">
              <div>
                <div className="font-display text-sm font-bold text-white">
                  {activeTab}: Upload NEXUS .ZIP / .JSON Backup
                </div>
                <div className="text-xs text-slate-300">
                  Select a real backup archive exported from NEXUS to restore save slots &amp; settings.
                </div>
              </div>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Choose .ZIP / .JSON</span>
              </button>
            </section>
          )}

          <section className="nexus-panel-bright rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
              <h2 className="font-display text-sm font-bold text-white">Select Real Catalog Titles to Backup</h2>
              <span className="font-mono-tabular text-[11px] text-cyan-300">
                {checkedIds.size} / {selectableItems.length} Selected
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {selectableItems.map((game) => {
                const checked = checkedIds.has(game.id);
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => toggleItem(game.id)}
                    className={`nexus-card relative overflow-hidden rounded-xl p-1 text-left transition-all ${
                      checked ? 'ring-2 ring-cyan-400/75' : 'opacity-70'
                    }`}
                  >
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-lg">
                      <NexusPosterArt
                        artKey="galaxy"
                        customImage={game.coverImage}
                        titleId={game.titleId}
                        showPs3Bar={false}
                        fallbackTitle={game.title}
                        className="h-full w-full"
                      />
                      <span
                        className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded border text-xs font-bold ${
                          checked
                            ? 'border-white bg-sky-500 text-white shadow'
                            : 'border-white/50 bg-black/60 text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-1 truncate px-1 text-center font-display text-[11px] font-bold text-white">
                      {game.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Real Persisted Backup History */}
          <section className="nexus-panel rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between border-b border-cyan-500/25 pb-1.5">
              <h3 className="font-display text-sm font-bold text-white">Generated Backups History</h3>
              <span className="font-mono-tabular text-xs text-cyan-300">{recentBackups.length} Archives</span>
            </div>
            {recentBackups.length === 0 ? (
              <div className="rounded-lg border border-cyan-500/20 bg-[#030b22]/75 px-3 py-4 text-center text-xs text-slate-300">
                No backups generated yet. Click <span className="font-bold text-cyan-300">Start Backup</span> to package a real .ZIP archive.
              </div>
            ) : (
              <div className="space-y-1.5">
                {recentBackups.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-cyan-500/20 bg-[#030b22]/75 px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 truncate font-semibold text-white">
                      <Save className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                      <span className="truncate">{bk.name}</span>
                    </span>
                    <span className="font-mono-tabular text-slate-300 shrink-0">{bk.size}</span>
                    <span className="font-mono-tabular text-cyan-300 shrink-0">{bk.date}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-3 xl:col-span-5">
          <section className="nexus-panel-bright rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Archive className="h-4 w-4 text-cyan-300" />
              <h2 className="font-display text-sm font-bold text-white">Real ZIP Builder Status</h2>
            </div>

            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-5 flex justify-center">
                <div className="relative h-28 w-28">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(15,35,80,0.9)" strokeWidth="9" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={251.3}
                      strokeDashoffset={251.3 - (progress / 100) * 251.3}
                      style={{ filter: 'drop-shadow(0 0 8px rgba(34,197,94,0.75))' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono-tabular text-2xl font-extrabold text-white">
                    {progress}%
                  </div>
                </div>
              </div>

              <div className="col-span-7 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 text-slate-200">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{Object.keys(saveSlots).length} Save Slots Included</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-200">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{checkedIds.size} Catalog Entries</span>
                </div>
                <div className="pt-1 font-mono-tabular text-slate-200 space-y-0.5">
                  <div>Archive Size : <span className="font-bold text-white">{lastBackupBytes > 0 ? formatBytes(lastBackupBytes) : '--'}</span></div>
                  <div>Build Time : <span className="font-bold text-white">{lastBackupMs !== null ? `${lastBackupMs} ms` : '--'}</span></div>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <section className="nexus-panel rounded-xl p-3 sm:col-span-7 space-y-1.5">
              <h3 className="font-display text-xs font-bold text-white border-b border-cyan-500/25 pb-1">
                Backup Contents
              </h3>
              {[
                { label: 'Include Game Saves', val: includeSaves, set: setIncludeSaves },
                { label: 'Include Console Settings', val: includeSettings, set: setIncludeSettings },
                { label: 'Include Custom Mods', val: includeMods, set: setIncludeMods },
              ].map((opt) => (
                <label key={opt.label} className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={opt.val}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="h-3.5 w-3.5 accent-cyan-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </section>

            <button
              type="button"
              onClick={handleStartBackup}
              className="nexus-btn-blue sm:col-span-5 flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 font-display text-sm font-extrabold text-white"
            >
              <Download className="h-7 w-7" />
              <span>Start Backup</span>
            </button>
          </div>

          <section className="nexus-panel rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="h-7 w-7 text-cyan-300 shrink-0" />
              <div>
                <div className="font-display text-xs font-bold text-white">Restore Point</div>
                <div className="text-[11px] text-slate-300">Import any .ZIP or .JSON backup exported earlier.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="nexus-btn-purple inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Now</span>
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
