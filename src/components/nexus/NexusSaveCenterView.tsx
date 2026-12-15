import { useMemo, useState } from 'react';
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
  Wrench,
} from 'lucide-react';
import { NEXUS_SAVES_MOCK, type NexusSaveMock } from '../../data/nexusMockData';
import type { CatalogItem, SaveProgressSlot } from '../../types/ps3';
import { buildZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface NexusSaveCenterViewProps {
  saveSlots: Record<string, SaveProgressSlot>;
  items: CatalogItem[];
}

const SAVE_TABS = ['My Saves', 'Games', 'Favorites', 'Recent', 'Backup List'] as const;

export function NexusSaveCenterView({ saveSlots, items }: NexusSaveCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof SAVE_TABS)[number]>('My Saves');
  const [saves, setSaves] = useState<NexusSaveMock[]>(NEXUS_SAVES_MOCK);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set([NEXUS_SAVES_MOCK[0].id]));
  const [activeSaveId, setActiveSaveId] = useState<string>(NEXUS_SAVES_MOCK[0].id);
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const combinedSaves = useMemo(() => {
    const liveEntries: NexusSaveMock[] = Object.values(saveSlots).map((slot, idx) => {
      const matched = items.find((i) => i.id === slot.itemId);
      return {
        id: `live-${slot.itemId}`,
        title: matched?.title || slot.titleId,
        titleId: slot.titleId,
        slot: idx + 2,
        progress: slot.progressPercent,
        sizeLabel: '8.4 MB',
        lastModified: slot.lastPlayedAt.slice(0, 16).replace('T', ' '),
        region: matched?.region || 'ALL',
        artKey: 'galaxy',
      };
    });
    return [...saves, ...liveEntries];
  }, [saves, saveSlots, items]);

  const activeSave = combinedSaves.find((s) => s.id === activeSaveId) ?? combinedSaves[0];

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
    setSaveNotice(`Exported save backup ${activeSave.titleId}_SAVE_BACKUP.zip!`);
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs matching Screenshot 10 */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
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

      {saveNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {saveNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Left: Save List matching Screenshot 10 */}
        <section className="nexus-panel-bright flex flex-col justify-between rounded-xl p-3 xl:col-span-7 space-y-2">
          <div className="space-y-2">
            {combinedSaves.map((sv) => {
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
                        Save {sv.slot}: {sv.progress}% | {sv.sizeLabel}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-slate-400">
                        Last Modified: {sv.lastModified}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded border border-cyan-400/50 bg-[#041436] px-2 py-0.5 font-display text-[10px] font-bold text-white">
                      PS3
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

          <div className="flex items-center justify-between border-t border-cyan-500/25 pt-2 text-xs font-mono-tabular text-slate-200">
            <span>Total Saves: {combinedSaves.length}</span>
            <span>Selected: {selectedIds.size}</span>
          </div>
        </section>

        {/* Right: Save Information + Quick Tools matching Screenshot 10 */}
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
                    className="h-full w-full"
                  />
                </div>
                <div className="col-span-7 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Game</span>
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
                  <div className="flex justify-between">
                    <span className="text-slate-400">Region</span>
                    <span className="font-bold text-white">: {activeSave.region}</span>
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
                        setSaves((prev) =>
                          prev.map((s) => (s.id === activeSave.id ? { ...s, title: renameText.trim() } : s))
                        );
                        setSaveNotice(`Renamed save to "${renameText.trim()}"`);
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

          {/* Quick Tools 6-button grid */}
          <section className="nexus-panel-bright rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Wrench className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Quick Tools</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!activeSave) return;
                  const copyItem: NexusSaveMock = {
                    ...activeSave,
                    id: `copy-${Date.now()}`,
                    slot: activeSave.slot + 1,
                  };
                  setSaves((prev) => [copyItem, ...prev]);
                  setSaveNotice(`Copied ${activeSave.title} to Save Slot #${copyItem.slot}`);
                }}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Save</span>
              </button>

              <button
                type="button"
                onClick={handleBackupSaveZip}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Backup Save</span>
              </button>

              <button
                type="button"
                onClick={() => setSaveNotice(`Restored ${activeSave?.title ?? 'Save'} to /dev_hdd0/savedata/`)}
                className="nexus-btn-green flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Save</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRenameText(activeSave?.title || '');
                  setRenaming(true);
                }}
                className="nexus-btn-purple flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Rename Save</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!activeSave) return;
                  if (activeSave.locked) {
                    setSaveNotice('Save is locked! Unlock before deleting.');
                    return;
                  }
                  setSaves((prev) => prev.filter((s) => s.id !== activeSave.id));
                  setSaveNotice(`Deleted save slot for ${activeSave.title}`);
                }}
                className="nexus-btn-red flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Save</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!activeSave) return;
                  setSaves((prev) =>
                    prev.map((s) => (s.id === activeSave.id ? { ...s, locked: !s.locked } : s))
                  );
                  setSaveNotice(`Toggled protection lock for ${activeSave.title}.`);
                }}
                className="nexus-btn-amber flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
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
