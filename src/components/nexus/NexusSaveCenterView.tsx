import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Gamepad2,
  Lock,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import type { NexusSaveEntry } from '../../data/nexusMockData';
import type { CatalogItem, SaveProgressSlot } from '../../types/ps3';
import { buildZipArchive, parseZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface NexusSaveCenterViewProps {
  saveSlots: Record<string, SaveProgressSlot>;
  items: CatalogItem[];
  favoriteIds?: string[];
  onRestoreSaveSlot?: (slot: SaveProgressSlot) => void;
  onBrowseGames?: () => void;
}

const SAVE_TABS = ['My Saves', 'Favorites', 'Recent', 'Locked / Backup'] as const;
const CUSTOM_SAVES_KEY = 'cellxmb_custom_saves_v1';

export function NexusSaveCenterView({
  saveSlots,
  items,
  favoriteIds = [],
  onRestoreSaveSlot,
  onBrowseGames,
}: NexusSaveCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof SAVE_TABS)[number]>('My Saves');
  const [importedSaves, setImportedSaves] = useState<NexusSaveEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SAVES_KEY);
      return raw ? (JSON.parse(raw) as NexusSaveEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeSaveId, setActiveSaveId] = useState<string>('');
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const restoreSaveInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SAVES_KEY, JSON.stringify(importedSaves));
    } catch {
      // ignore storage quota errors
    }
  }, [importedSaves]);

  const combinedSaves = useMemo<NexusSaveEntry[]>(() => {
    const liveEntries: NexusSaveEntry[] = Object.values(saveSlots).map((slot, idx) => {
      const matched = items.find((i) => i.id === slot.itemId);
      const byteSize = new TextEncoder().encode(JSON.stringify(slot)).length;
      return {
        id: `live-${slot.itemId}`,
        title: matched?.title || slot.titleId,
        titleId: slot.titleId,
        slot: idx + 1,
        progress: slot.progressPercent,
        sizeLabel: `${Math.max(1, Math.round(byteSize / 1024))} KB`,
        lastModified: slot.lastPlayedAt.slice(0, 16).replace('T', ' '),
        region: matched?.region || 'ALL',
        artKey: 'galaxy',
        checkpointLabel: slot.checkpointLabel,
      };
    });
    return [...importedSaves, ...liveEntries];
  }, [importedSaves, saveSlots, items]);

  const visibleSaves = useMemo(() => {
    if (activeTab === 'My Saves') return combinedSaves;
    if (activeTab === 'Favorites') {
      const favSet = new Set(favoriteIds);
      return combinedSaves.filter(
        (s) => favSet.has(s.id.replace(/^live-/, '')) || favSet.has(s.titleId)
      );
    }
    if (activeTab === 'Recent') {
      return [...combinedSaves].sort((a, b) => b.lastModified.localeCompare(a.lastModified));
    }
    return combinedSaves.filter((s) => s.locked || selectedIds.has(s.id));
  }, [activeTab, combinedSaves, favoriteIds, selectedIds]);

  const activeSave =
    combinedSaves.find((s) => s.id === activeSaveId) ?? visibleSaves[0] ?? combinedSaves[0];

  const toggleChecked = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBackupSaveZip = () => {
    if (!activeSave) return;
    const archive = buildZipArchive([
      {
        path: `${activeSave.titleId}-SAVE01/PARAM.SFO.json`,
        data: JSON.stringify(activeSave, null, 2),
      },
    ]);
    const copy = new Uint8Array(archive.length);
    copy.set(archive);
    const url = URL.createObjectURL(new Blob([copy.buffer], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSave.titleId}_SAVE_BACKUP.zip`;
    a.click();
    URL.revokeObjectURL(url);
    setSaveNotice(`Exported real save backup ${activeSave.titleId}_SAVE_BACKUP.zip!`);
  };

  const handleRestoreSaveFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      let jsonText = '';
      if (file.name.toLowerCase().endsWith('.json')) {
        jsonText = await file.text();
      } else {
        const entries = await parseZipArchive(new Uint8Array(await file.arrayBuffer()));
        const sfoEntry = entries.find((en) => en.path.endsWith('.json'));
        if (!sfoEntry) {
          setSaveNotice(`No readable save JSON metadata found in "${file.name}".`);
          return;
        }
        jsonText = sfoEntry.text;
      }

      const parsed = JSON.parse(jsonText) as Partial<NexusSaveEntry>;
      const titleId = String(parsed.titleId || 'RESTORED1').slice(0, 9);
      const restoredEntry: NexusSaveEntry = {
        id: `restored-${Date.now()}`,
        title: parsed.title || file.name.replace(/\.(zip|json)$/i, ''),
        titleId,
        slot: Number(parsed.slot) || 1,
        progress: Number(parsed.progress) || 50,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        lastModified: new Date().toISOString().slice(0, 16).replace('T', ' '),
        region: parsed.region || 'ALL',
        artKey: 'galaxy',
      };
      setImportedSaves((prev) => [restoredEntry, ...prev]);
      setActiveSaveId(restoredEntry.id);
      onRestoreSaveSlot?.({
        itemId: `restored-${titleId}`,
        titleId,
        progressPercent: restoredEntry.progress,
        lastPlayedAt: new Date().toISOString(),
        playMinutes: 15,
        checkpointLabel: `Restored from ${file.name}`,
      });
      setSaveNotice(`Restored save slot "${restoredEntry.title}" (${restoredEntry.progress}%) from ${file.name}!`);
    } catch {
      setSaveNotice(`Could not parse save archive "${file.name}".`);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={restoreSaveInputRef}
        type="file"
        accept=".zip,.json"
        onChange={handleRestoreSaveFile}
        className="hidden"
      />
      <div className="nexus-panel flex flex-wrap items-center justify-between gap-2 rounded-xl p-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {SAVE_TABS.map((tab) => {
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
                {tab === 'My Saves' || tab === 'Favorites' ? (
                  <Star className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Gamepad2 className="h-3.5 w-3.5 text-cyan-300" />
                )}
                <span>{tab}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => restoreSaveInputRef.current?.click()}
          className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Import Save (.ZIP/.JSON)</span>
        </button>
      </div>

      {saveNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {saveNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Left: Real Save List or Empty State */}
        <section className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-7 space-y-2">
          {visibleSaves.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <Gamepad2 className="mx-auto h-10 w-10 text-cyan-300 opacity-80" />
              <div className="font-display text-base font-bold text-white">No Saved Game Data Yet</div>
              <p className="mx-auto max-w-md text-xs text-slate-300">
                Launch any title in Game Library to auto-create real progress checkpoints, or import a .ZIP/.JSON PS3 save archive.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {onBrowseGames && (
                  <button
                    type="button"
                    onClick={onBrowseGames}
                    className="nexus-btn-blue rounded-lg px-4 py-2 text-xs font-bold text-white"
                  >
                    Open Game Library
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => restoreSaveInputRef.current?.click()}
                  className="nexus-btn-green rounded-lg px-4 py-2 text-xs font-bold text-white"
                >
                  Import Save File
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleSaves.map((sv) => {
                const isActive = activeSave?.id === sv.id;
                const isChecked = selectedIds.has(sv.id);
                return (
                  <div
                    key={sv.id}
                    onClick={() => setActiveSaveId(sv.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2 cursor-pointer transition-all ${
                      isActive
                        ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_14px_rgba(0,174,255,0.3)]'
                        : 'border-cyan-500/25 bg-[#030b22]/80 hover:border-cyan-400/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-14 w-20 overflow-hidden rounded-lg border border-cyan-500/35 shrink-0">
                        <NexusPosterArt
                          artKey={sv.artKey}
                          showPs3Bar={false}
                          fallbackTitle={sv.title}
                          titleId={sv.titleId}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-sm font-extrabold text-white">
                            {sv.title}
                          </span>
                          {sv.locked && <Lock className="h-3.5 w-3.5 text-amber-300 shrink-0" />}
                        </div>
                        <div className="text-xs font-mono-tabular text-cyan-200">
                          Slot {sv.slot}: {sv.progress}% | {sv.sizeLabel}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-slate-400">
                          Modified: {sv.lastModified}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded border border-cyan-400/50 bg-[#041436] px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                        {sv.titleId}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleChecked(sv.id);
                        }}
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
                          isChecked
                            ? 'border-white bg-sky-500 text-white'
                            : 'border-cyan-500/40 bg-slate-950 text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-cyan-500/25 pt-2 text-xs font-mono-tabular text-slate-200">
            <span>Total Real Saves: {combinedSaves.length}</span>
            <span>Selected: {selectedIds.size}</span>
          </div>
        </section>

        {/* Right: Save Information + Quick Tools */}
        <aside className="space-y-3 xl:col-span-5">
          {activeSave && (
            <section className="nexus-panel-bright rounded-xl p-3.5 space-y-3">
              <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                <Gamepad2 className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-bold text-white">Save Information</h2>
              </div>

              <div className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-5 aspect-square overflow-hidden rounded-xl border border-cyan-400/50">
                  <NexusPosterArt
                    artKey={activeSave.artKey}
                    showPs3Bar={false}
                    fallbackTitle={activeSave.title}
                    titleId={activeSave.titleId}
                    className="h-full w-full"
                  />
                </div>
                <div className="col-span-7 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Title</span>
                    <span className="font-bold text-white truncate max-w-[140px]">: {activeSave.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Save Slot</span>
                    <span className="font-mono-tabular text-white">: {activeSave.slot}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Progress</span>
                      <span className="font-mono-tabular font-bold text-emerald-400">: {activeSave.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900 border border-cyan-500/30">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500"
                        style={{ width: `${activeSave.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Size</span>
                    <span className="font-mono-tabular text-white">: {activeSave.sizeLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Modified</span>
                    <span className="font-mono-tabular text-cyan-200">: {activeSave.lastModified}</span>
                  </div>
                </div>
              </div>

              {renaming && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    placeholder="New save title..."
                    className="flex-1 rounded border border-cyan-500/40 bg-slate-950 px-2.5 py-1 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (renameText.trim()) {
                        setImportedSaves((prev) =>
                          prev.map((s) => (s.id === activeSave.id ? { ...s, title: renameText.trim() } : s))
                        );
                        setSaveNotice(`Renamed imported save to "${renameText.trim()}"`);
                      }
                      setRenaming(false);
                    }}
                    className="nexus-btn-green rounded px-3 py-1 text-xs font-bold text-white"
                  >
                    Save
                  </button>
                </div>
              )}
            </section>
          )}

          <section className="nexus-panel-bright rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Wrench className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Save Tools</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!activeSave}
                onClick={() => {
                  if (!activeSave) return;
                  const copyItem: NexusSaveEntry = {
                    ...activeSave,
                    id: `copy-${Date.now()}`,
                    slot: activeSave.slot + 1,
                  };
                  setImportedSaves((prev) => [copyItem, ...prev]);
                  setSaveNotice(`Duplicated ${activeSave.title} to Save Slot #${copyItem.slot}`);
                }}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Save</span>
              </button>

              <button
                type="button"
                disabled={!activeSave}
                onClick={handleBackupSaveZip}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Export .ZIP</span>
              </button>

              <button
                type="button"
                onClick={() => restoreSaveInputRef.current?.click()}
                className="nexus-btn-green flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Import Save</span>
              </button>

              <button
                type="button"
                disabled={!activeSave || activeSave.id.startsWith('live-')}
                onClick={() => {
                  setRenameText(activeSave?.title || '');
                  setRenaming(true);
                }}
                className="nexus-btn-purple flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Rename Save</span>
              </button>

              <button
                type="button"
                disabled={!activeSave || activeSave.id.startsWith('live-')}
                onClick={() => {
                  if (!activeSave) return;
                  if (activeSave.locked) {
                    setSaveNotice('Save is locked! Unlock before deleting.');
                    return;
                  }
                  setImportedSaves((prev) => prev.filter((s) => s.id !== activeSave.id));
                  setSaveNotice(`Deleted imported save slot for ${activeSave.title}`);
                }}
                className="nexus-btn-red flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Save</span>
              </button>

              <button
                type="button"
                disabled={!activeSave || activeSave.id.startsWith('live-')}
                onClick={() => {
                  if (!activeSave) return;
                  setImportedSaves((prev) =>
                    prev.map((s) => (s.id === activeSave.id ? { ...s, locked: !s.locked } : s))
                  );
                  setSaveNotice(`Toggled protection lock for ${activeSave.title}.`);
                }}
                className="nexus-btn-amber flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock Save</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
