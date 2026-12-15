import { useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Save,
} from 'lucide-react';
import { NEXUS_BACKUP_GAMES, NEXUS_RECENT_BACKUPS } from '../../data/nexusMockData';
import type { ConsoleState, SaveProgressSlot } from '../../types/ps3';
import { buildZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface NexusBackupRestoreViewProps {
  consoleState: ConsoleState;
  saveSlots: Record<string, SaveProgressSlot>;
}

const BACKUP_TABS = ['Backup Games', 'Restore Games', 'Backup Saves', 'Restore Saves'] as const;

export function NexusBackupRestoreView({ consoleState, saveSlots }: NexusBackupRestoreViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof BACKUP_TABS)[number]>('Backup Games');
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(NEXUS_BACKUP_GAMES.map((g) => g.id))
  );
  const [recentBackups, setRecentBackups] = useState(NEXUS_RECENT_BACKUPS);
  const [includeSaves, setIncludeSaves] = useState(true);
  const [includeSettings, setIncludeSettings] = useState(true);
  const [compressZip, setCompressZip] = useState(true);
  const [encryptBackup, setEncryptBackup] = useState(false);
  const [progress, setProgress] = useState(100);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const toggleGame = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleStartBackup = () => {
    const selected = NEXUS_BACKUP_GAMES.filter((g) => checkedIds.has(g.id));
    if (selected.length === 0) {
      setBackupNotice('Select at least one game or save slot to back up.');
      return;
    }

    setProgress(45);
    const files: { path: string; data: string }[] = [
      {
        path: 'NEXUS_BACKUP_MANIFEST.json',
        data: JSON.stringify(
          {
            createdAt: new Date().toISOString(),
            games: selected.map((s) => s.title),
            includeSaves,
            includeSettings,
            compressZip,
            encryptBackup,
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

    const zipBytes = buildZipArchive(files);
    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const url = URL.createObjectURL(new Blob([copy.buffer], { type: 'application/zip' }));
    const fileName = `NEXUS - Backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.zip`;
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    setProgress(100);
    setRecentBackups((prev) => [
      {
        id: `rb-${Date.now()}`,
        name: fileName,
        size: `${selected.reduce((sum, g) => sum + g.sizeGb, 0).toFixed(1)} GB`,
        date: '15/12/2026',
      },
      ...prev.slice(0, 4),
    ]);
    setBackupNotice(`Downloaded real ZIP archive (${fileName}) for ${selected.length} titles!`);
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs matching Screenshot 6 */}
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
        {/* Left/Center: Select Games to Backup + Recent Backups */}
        <div className="space-y-3 xl:col-span-7">
          <section className="nexus-panel-bright rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
              <h2 className="font-display text-sm font-bold text-white">Select Games to Backup</h2>
              <span className="font-mono-tabular text-[11px] text-cyan-300">
                {checkedIds.size} / {NEXUS_BACKUP_GAMES.length} Selected
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {NEXUS_BACKUP_GAMES.map((game) => {
                const checked = checkedIds.has(game.id);
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => toggleGame(game.id)}
                    className={`nexus-card relative overflow-hidden rounded-xl p-1 text-left transition-all ${
                      checked ? 'ring-2 ring-cyan-400/75' : 'opacity-70'
                    }`}
                  >
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-lg">
                      <NexusPosterArt
                        artKey={game.artKey}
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

          {/* Recent Backups */}
          <section className="nexus-panel rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between border-b border-cyan-500/25 pb-1.5">
              <h3 className="font-display text-sm font-bold text-white">Recent Backups</h3>
              <button
                type="button"
                onClick={() => setBackupNotice(`Showing ${recentBackups.length} verified archives.`)}
                className="nexus-btn-blue rounded-full px-3 py-0.5 text-[11px] font-bold text-white"
              >
                View All Backups »
              </button>
            </div>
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
          </section>
        </div>

        {/* Right: Backup Progress 100% + Options + Start Backup + Restore Point */}
        <aside className="space-y-3 xl:col-span-5">
          <section className="nexus-panel-bright rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Archive className="h-4 w-4 text-cyan-300" />
              <h2 className="font-display text-sm font-bold text-white">Backup Progress</h2>
            </div>

            <div className="grid grid-cols-12 gap-3 items-center">
              {/* 100% Ring */}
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
                {['Compressing Files...', 'Creating Backup...', 'Verifying Data...', 'Backup Complete!'].map((step) => (
                  <div key={step} className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{step}</span>
                  </div>
                ))}
                <div className="pt-1 font-mono-tabular text-slate-200 space-y-0.5">
                  <div>Backup Size : <span className="font-bold text-white">12.8 GB</span></div>
                  <div>Time : <span className="font-bold text-white">02:15</span></div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 rounded-full border border-emerald-400/70 bg-gradient-to-r from-emerald-600/80 to-green-500/80 py-1.5 text-xs font-extrabold text-white shadow-[0_0_14px_rgba(34,197,94,0.45)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Backup Completed Successfully!</span>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <section className="nexus-panel rounded-xl p-3 sm:col-span-7 space-y-1.5">
              <h3 className="font-display text-xs font-bold text-white border-b border-cyan-500/25 pb-1">
                Backup Options
              </h3>
              {[
                { label: 'Include Game Saves', val: includeSaves, set: setIncludeSaves },
                { label: 'Include Settings', val: includeSettings, set: setIncludeSettings },
                { label: 'Compress Files (ZIP)', val: compressZip, set: setCompressZip },
                { label: 'Encrypt Backup', val: encryptBackup, set: setEncryptBackup },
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
                <div className="text-[11px] text-slate-300">Restore your system from a previous backup.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBackupNotice('System restore point 15/12/2026 verified & staged!')}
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
