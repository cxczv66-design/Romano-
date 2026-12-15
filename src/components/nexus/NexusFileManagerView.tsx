import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Crown,
  Disc,
  Download,
  File,
  Folder,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Home,
  LayoutGrid,
  MoveRight,
  Package,
  Palette,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  NEXUS_FILES_MOCK,
  type NexusFileEntry,
  type NexusSectionId,
} from '../../data/nexusMockData';
import type { CatalogItem } from '../../types/ps3';
import { buildZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface NexusFileManagerViewProps {
  onNavigateSection: (sec: NexusSectionId) => void;
  onImportScannedItems: (name: string, url: string, imported: CatalogItem[]) => void;
}

export function NexusFileManagerView({
  onNavigateSection,
  onImportScannedItems,
}: NexusFileManagerViewProps) {
  const [currentPath, setCurrentPath] = useState('/dev_hdd0/');
  const [files, setFiles] = useState<NexusFileEntry[]>(NEXUS_FILES_MOCK);
  const [selectedFileId, setSelectedFileId] = useState<string>('f-gtav-pkg');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [localFolderInput, setLocalFolderInput] = useState('');
  const [showFolderScanner, setShowFolderScanner] = useState(false);
  const [fileNotice, setFileNotice] = useState<string | null>(null);

  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (q) return f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q);
      return true;
    });
  }, [files, searchQuery]);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? files[5] ?? files[0];

  const handleCompressZip = () => {
    if (!selectedFile) return;
    const zipBytes = buildZipArchive([
      {
        path: `${selectedFile.name}.manifest.json`,
        data: JSON.stringify(selectedFile, null, 2),
      },
    ]);
    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const url = URL.createObjectURL(new Blob([copy.buffer], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedFile.name}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    setFileNotice(`Compressed ${selectedFile.name} into ${selectedFile.name}.zip!`);
  };

  const handleScanLocalFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localFolderInput.trim()) return;
    try {
      const res = await fetch('/api/library/scan-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderPath: localFolderInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFileNotice(data.error || 'Could not scan folder path.');
        return;
      }
      const scannedEntries: NexusFileEntry[] = (data.items || []).map(
        (it: CatalogItem, idx: number) => ({
          id: `scan-${Date.now()}-${idx}`,
          name: it.title,
          size: `${Math.max(1, it.sizeMb)} MB`,
          type: it.formats[0] === 'PKG' ? 'PKG' : 'ISO',
          date: '15/12/2026 01:12',
          version: it.version,
          status: 'Scanned',
          artKey: 'galaxy',
          path: it.sourceNote,
        })
      );
      if (scannedEntries.length > 0) {
        setFiles((prev) => [...scannedEntries, ...prev]);
        onImportScannedItems('Local Folder Scan', localFolderInput.trim(), data.items);
      }
      setCurrentPath(localFolderInput.trim());
      setFileNotice(`Scanned ${scannedEntries.length} real PS3 packages from ${localFolderInput.trim()}!`);
    } catch {
      setFileNotice('Error contacting /api/library/scan-folder');
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Toolbar matching Screenshot 11 */}
      <div className="nexus-panel flex flex-wrap items-center gap-2 rounded-xl p-1.5">
        <button
          type="button"
          onClick={() => setShowFolderScanner((s) => !s)}
          className="nexus-nav-active inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold"
        >
          <FolderOpen className="h-3.5 w-3.5 text-amber-300" />
          <span>Open Folder</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setCurrentPath('/dev_hdd0/');
            setFiles(NEXUS_FILES_MOCK);
            setFileNotice('Refreshed /dev_hdd0/ directory listing.');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
          <span>Refresh</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchOpen((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <Search className="h-3.5 w-3.5 text-cyan-300" />
          <span>Search</span>
        </button>
        <button
          type="button"
          onClick={() => setFileNotice('Switched table view density.')}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <LayoutGrid className="h-3.5 w-3.5 text-cyan-300" />
          <span>View</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection('system')}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <Settings className="h-3.5 w-3.5 text-cyan-300" />
          <span>Options</span>
        </button>

        {searchOpen && (
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter /dev_hdd0/ files..."
            className="ml-auto rounded-lg border border-cyan-500/40 bg-[#030b1f] px-3 py-1 text-xs text-white focus:outline-none"
          />
        )}
      </div>

      {showFolderScanner && (
        <form onSubmit={handleScanLocalFolder} className="nexus-panel-bright flex flex-wrap items-center gap-2 rounded-xl p-3">
          <input
            type="text"
            value={localFolderInput}
            onChange={(e) => setLocalFolderInput(e.target.value)}
            placeholder="Enter real local folder path to scan (.iso / .pkg / .bin)..."
            className="flex-1 min-w-[220px] rounded-lg border border-cyan-500/40 bg-slate-950 px-3 py-1.5 font-mono-tabular text-xs text-white"
          />
          <button type="submit" className="nexus-btn-blue rounded-lg px-4 py-1.5 text-xs font-bold text-white">
            Scan Local Folder
          </button>
        </form>
      )}

      {fileNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {fileNotice}
        </div>
      )}

      {/* Center Directory Table + Right File Info & Operations */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <section className="nexus-panel-bright rounded-xl p-3 xl:col-span-8 space-y-2">
          {/* Path Bar /dev_hdd0/ */}
          <div className="flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-[#041438] px-3 py-1.5 text-xs font-mono-tabular">
            <Home className="h-4 w-4 text-cyan-300 shrink-0" />
            <span className="font-bold text-white">{currentPath}</span>
          </div>

          {/* File Table */}
          <div className="overflow-x-auto rounded-lg border border-cyan-500/25 bg-[#020817]/90">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-cyan-500/30 bg-[#061842] text-slate-300">
                  <th className="px-3 py-2 font-bold">Name</th>
                  <th className="px-3 py-2 font-bold">Size</th>
                  <th className="px-3 py-2 font-bold">Type</th>
                  <th className="px-3 py-2 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/15">
                {visibleFiles.map((f) => {
                  const isSel = selectedFile?.id === f.id;
                  return (
                    <tr
                      key={f.id}
                      onClick={() => {
                        setSelectedFileId(f.id);
                        if (f.type === 'Folder') setCurrentPath(f.path);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-sky-500/35 text-white' : 'text-slate-200 hover:bg-cyan-500/10'
                      }`}
                    >
                      <td className="px-3 py-2 font-semibold">
                        <span className="inline-flex items-center gap-2">
                          {f.type === 'Folder' ? (
                            <Folder className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
                          ) : f.type === 'PKG' ? (
                            <Package className="h-4 w-4 text-amber-300 shrink-0" />
                          ) : f.type === 'ISO' ? (
                            <Disc className="h-4 w-4 text-cyan-300 shrink-0" />
                          ) : (
                            <File className="h-4 w-4 text-slate-300 shrink-0" />
                          )}
                          <span>{f.name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono-tabular">{f.size}</td>
                      <td className="px-3 py-2 font-mono-tabular">{f.type}</td>
                      <td className="px-3 py-2 font-mono-tabular text-slate-300">{f.date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: File Info + File Operations */}
        <aside className="space-y-3 xl:col-span-4">
          {selectedFile && (
            <section className="nexus-panel-bright rounded-xl p-3 space-y-2.5">
              <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-black">
                  i
                </span>
                <h2 className="font-display text-sm font-bold text-white">File Info</h2>
              </div>

              <div className="grid grid-cols-12 gap-2.5 items-center">
                <div className="col-span-5 aspect-square overflow-hidden rounded-xl border border-cyan-400/50">
                  <NexusPosterArt
                    artKey={selectedFile.artKey ?? 'gtav'}
                    showPs3Bar={false}
                    fallbackTitle={selectedFile.name}
                    className="h-full w-full"
                  />
                </div>
                <div className="col-span-7 space-y-0.5 text-xs">
                  <div className="font-display text-sm font-extrabold text-white truncate">
                    {selectedFile.name.replace(/\.(pkg|iso|zip)$/i, '')}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Size</span>
                    <span className="font-mono-tabular text-white">: {selectedFile.size}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Type</span>
                    <span className="text-white">: {selectedFile.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Version</span>
                    <span className="font-mono-tabular text-white">: {selectedFile.version ?? '1.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date</span>
                    <span className="font-mono-tabular text-slate-200">: {selectedFile.date.split(' ')[0]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status</span>
                    <span className="font-bold text-emerald-400">: ✔ {selectedFile.status ?? 'Ready'}</span>
                  </div>
                  <div className="text-amber-400 pt-0.5">★★★★★</div>
                </div>
              </div>
            </section>
          )}

          {/* File Operations */}
          <section className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Archive className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">File Operations</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFileNotice(`Copied ${selectedFile?.name} to clipboard.`)}
                className="nexus-btn-green flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => setFileNotice(`Moved ${selectedFile?.name} to /dev_hdd0/packages/`)}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <MoveRight className="h-3.5 w-3.5" />
                <span>Move</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedFile) return;
                  setFiles((prev) => prev.filter((f) => f.id !== selectedFile.id));
                  setFileNotice(`Deleted ${selectedFile.name}.`);
                }}
                className="nexus-btn-red flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setFileNotice(`Staged rename for ${selectedFile?.name}.`)}
                className="nexus-btn-purple flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={handleCompressZip}
                className="nexus-btn-amber flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Compress</span>
              </button>
              <button
                type="button"
                onClick={() => setFileNotice(`Extracted ${selectedFile?.name} into ${currentPath}`)}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Extract</span>
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* Bottom Row: 72% Storage + Quick Access + Features Checklist */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="nexus-panel rounded-xl p-3 lg:col-span-3 flex items-center gap-3">
          <HardDrive className="h-8 w-8 text-cyan-300 shrink-0" />
          <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
              <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(15,35,80,0.9)" strokeWidth="7" />
              <circle
                cx="32"
                cy="32"
                r="24"
                fill="none"
                stroke="#22c55e"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={150.8}
                strokeDashoffset={150.8 * 0.28}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono-tabular text-xs font-extrabold text-white">
              72%
            </div>
          </div>
          <div className="text-[11px] font-mono-tabular leading-snug">
            <div>Used : <span className="font-bold text-white">13.7 GB</span></div>
            <div>Free : <span className="font-bold text-emerald-300">5.2 GB</span></div>
            <div>Total : <span className="font-bold text-cyan-300">18.9 GB</span></div>
          </div>
        </div>

        <div className="nexus-panel rounded-xl p-3 lg:col-span-5 space-y-2">
          <div className="text-xs font-bold text-amber-300">★ Quick Access</div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Games', icon: Gamepad2, sec: 'library' as NexusSectionId },
              { label: 'PKG', icon: Package, sec: 'pkg' as NexusSectionId },
              { label: 'ISO', icon: Disc, sec: 'library' as NexusSectionId },
              { label: 'Themes', icon: Palette, sec: 'themes' as NexusSectionId },
              { label: 'Mods', icon: Wrench, sec: 'mods' as NexusSectionId },
              { label: 'Downloads', icon: Download, sec: 'downloads' as NexusSectionId },
            ].map((qa) => {
              const Icon = qa.icon;
              return (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() => onNavigateSection(qa.sec)}
                  className="nexus-nav-item flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold text-white"
                >
                  <Icon className="h-3.5 w-3.5 text-cyan-300" />
                  <span>{qa.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="nexus-panel rounded-xl p-3 lg:col-span-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-300">
            <Crown className="h-3.5 w-3.5 text-amber-400" />
            <span>Features</span>
          </div>
          <div className="grid grid-cols-1 gap-0.5 text-[11px] text-slate-200">
            {[
              'Support PKG, ISO, ROMs',
              'Fast File Operations',
              'Built-in File Checker',
              'Cloud Support',
              'Easy Navigation',
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
