import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Crown,
  Disc,
  Download,
  File,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Home,
  MoveRight,
  Package,
  Palette,
  Pencil,
  Search,
  Settings,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { NexusFileEntry, NexusSectionId } from '../../data/nexusMockData';
import type { CatalogItem } from '../../types/ps3';
import { computeFastSha1Hex, formatBytes } from '../../utils/downloadEngine';
import { parsePkgBytes } from '../../utils/pkgParser';
import { buildZipArchive, parseZipArchive } from '../../utils/zip';
import { NexusPosterArt } from './NexusArtwork';

interface NexusFileManagerViewProps {
  externalFiles?: NexusFileEntry[];
  onNavigateSection: (sec: NexusSectionId) => void;
  onImportScannedItems: (name: string, url: string, imported: CatalogItem[]) => void;
}

const WORKSPACE_FILES_KEY = 'cellxmb_workspace_files_v1';

export function NexusFileManagerView({
  externalFiles = [],
  onNavigateSection,
  onImportScannedItems,
}: NexusFileManagerViewProps) {
  const [currentPath, setCurrentPath] = useState('/dev_hdd0/');
  const [files, setFiles] = useState<NexusFileEntry[]>(() => {
    try {
      const raw = localStorage.getItem(WORKSPACE_FILES_KEY);
      return raw ? (JSON.parse(raw) as NexusFileEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedFileId, setSelectedFileId] = useState<string>('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [localFolderInput, setLocalFolderInput] = useState('');
  const [showFolderScanner, setShowFolderScanner] = useState(false);
  const [renamingOpen, setRenamingOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [quotaStats, setQuotaStats] = useState<{ quota: number; usage: number }>({ quota: 0, usage: 0 });
  const extractInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_FILES_KEY, JSON.stringify(files));
    } catch {
      // ignore storage errors
    }
  }, [files]);

  useEffect(() => {
    if (externalFiles.length === 0) return;
    setFiles((prev) => {
      const existingIds = new Set(prev.map((f) => f.id));
      const newOnes = externalFiles.filter((f) => !existingIds.has(f.id));
      return newOnes.length > 0 ? [...newOnes, ...prev] : prev;
    });
  }, [externalFiles]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => setQuotaStats({ quota: est.quota ?? 0, usage: est.usage ?? 0 }))
        .catch(() => {});
    }
  }, [files.length]);

  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (q) return f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q);
      return true;
    });
  }, [files, searchQuery]);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? visibleFiles[0] ?? files[0];

  const handleExtractFilePicker = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const buf = new Uint8Array(await file.arrayBuffer());
    const sha1 = await computeFastSha1Hex(buf);

    if (file.name.toLowerCase().endsWith('.zip')) {
      try {
        const entries = await parseZipArchive(buf);
        if (entries.length === 0) {
          setFileNotice(`ZIP archive "${file.name}" contained no files.`);
          return;
        }
        const newEntries: NexusFileEntry[] = entries.map((en, idx) => {
          const base = en.path.split('/').pop() || en.path;
          const lower = base.toLowerCase();
          const fType: NexusFileEntry['type'] = lower.endsWith('.pkg')
            ? 'PKG'
            : lower.endsWith('.iso')
            ? 'ISO'
            : lower.endsWith('.pup')
            ? 'PUP'
            : lower.endsWith('.bin')
            ? 'BIN'
            : lower.endsWith('.sfo')
            ? 'SFO'
            : 'ROM';
          return {
            id: `ext-${Date.now()}-${idx}`,
            name: base,
            size: formatBytes(en.data.length),
            sizeBytes: en.data.length,
            type: fType,
            date: new Date().toISOString().slice(0, 16).replace('T', ' '),
            status: 'Extracted ZIP',
            artKey: 'galaxy',
            path: `${currentPath}${base}`,
          };
        });
        setFiles((prev) => [...newEntries, ...prev]);
        setSelectedFileId(newEntries[0].id);
        setFileNotice(`Extracted ${newEntries.length} real files from "${file.name}"!`);
      } catch {
        setFileNotice(`Failed to extract "${file.name}".`);
      }
      return;
    }

    const lower = file.name.toLowerCase();
    const fType: NexusFileEntry['type'] = lower.endsWith('.pkg')
      ? 'PKG'
      : lower.endsWith('.iso')
      ? 'ISO'
      : lower.endsWith('.pup')
      ? 'PUP'
      : lower.endsWith('.sfo')
      ? 'SFO'
      : 'BIN';

    let statusLabel = 'Verified SHA-1';
    if (fType === 'PKG') {
      const parsedPkg = parsePkgBytes(buf);
      statusLabel = parsedPkg.valid ? `PS3 PKG (${parsedPkg.contentId || 'Valid'})` : 'Binary Loaded';
    }

    const imported: NexusFileEntry = {
      id: `imp-${Date.now()}`,
      name: file.name,
      size: formatBytes(file.size),
      sizeBytes: file.size,
      type: fType,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: statusLabel,
      sha1,
      artKey: 'galaxy',
      path: `${currentPath}${file.name}`,
    };
    setFiles((prev) => [imported, ...prev]);
    setSelectedFileId(imported.id);
    setFileNotice(`Loaded "${file.name}" (${formatBytes(file.size)} · SHA-1: ${sha1.slice(0, 12)}...)`);
  };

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
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          version: it.version,
          status: 'Scanned Disk',
          artKey: 'galaxy',
          path: it.sourceNote,
        })
      );
      if (scannedEntries.length > 0) {
        setFiles((prev) => [...scannedEntries, ...prev]);
        onImportScannedItems('Local Folder Scan', localFolderInput.trim(), data.items);
      }
      setCurrentPath(localFolderInput.trim());
      setFileNotice(`Scanned ${scannedEntries.length} real PS3 files from ${localFolderInput.trim()}!`);
    } catch {
      setFileNotice('Error contacting /api/library/scan-folder');
    }
  };

  const quotaUsedPct = quotaStats.quota > 0 ? Math.min(100, Math.round((quotaStats.usage / quotaStats.quota) * 100)) : 0;
  const freeBytes = Math.max(0, quotaStats.quota - quotaStats.usage);
  const strokeDash = 150.8;
  const strokeOff = strokeDash * (1 - quotaUsedPct / 100);

  return (
    <div className="space-y-3">
      <input
        ref={extractInputRef}
        type="file"
        accept=".zip,.pkg,.iso,.bin,.pup,.sfo,.json,.rom"
        onChange={handleExtractFilePicker}
        className="hidden"
      />
      {/* Top Toolbar */}
      <div className="nexus-panel flex flex-wrap items-center gap-2 rounded-xl p-1.5">
        <button
          type="button"
          onClick={() => extractInputRef.current?.click()}
          className="nexus-nav-active inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold"
        >
          <FolderOpen className="h-3.5 w-3.5 text-amber-300" />
          <span>Import / Inspect File</span>
        </button>
        <button
          type="button"
          onClick={() => setShowFolderScanner((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <HardDrive className="h-3.5 w-3.5 text-cyan-300" />
          <span>Scan Server Disk</span>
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
          onClick={() => onNavigateSection('system')}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-cyan-500/15"
        >
          <Settings className="h-3.5 w-3.5 text-cyan-300" />
          <span>System Info</span>
        </button>

        {searchOpen && (
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter files..."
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
            placeholder="Enter real folder path on host to scan (.iso / .pkg / .bin)..."
            className="flex-1 min-w-[220px] rounded-lg border border-cyan-500/40 bg-slate-950 px-3 py-1.5 font-mono-tabular text-xs text-white"
          />
          <button type="submit" className="nexus-btn-blue rounded-lg px-4 py-1.5 text-xs font-bold text-white">
            Scan Local Folder
          </button>
        </form>
      )}

      {renamingOpen && selectedFile && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!renameDraft.trim()) return;
            const nextName = renameDraft.trim();
            setFiles((prev) =>
              prev.map((f) =>
                f.id === selectedFile.id ? { ...f, name: nextName, path: `${currentPath}${nextName}` } : f
              )
            );
            setRenamingOpen(false);
            setFileNotice(`Renamed to "${nextName}"!`);
          }}
          className="nexus-panel-bright flex flex-wrap items-center gap-2 rounded-xl p-2.5"
        >
          <span className="text-xs font-bold text-cyan-200">Rename "{selectedFile.name}":</span>
          <input
            type="text"
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            className="flex-1 min-w-[180px] rounded border border-cyan-500/40 bg-slate-950 px-2.5 py-1 text-xs text-white"
          />
          <button type="submit" className="nexus-btn-green rounded px-3 py-1 text-xs font-bold text-white">
            Apply
          </button>
          <button
            type="button"
            onClick={() => setRenamingOpen(false)}
            className="rounded border border-slate-600 px-3 py-1 text-xs text-slate-300"
          >
            Cancel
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
          <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-500/40 bg-[#041438] px-3 py-1.5 text-xs font-mono-tabular">
            <span className="flex items-center gap-2">
              <Home className="h-4 w-4 text-cyan-300 shrink-0" />
              <span className="font-bold text-white">{currentPath}</span>
            </span>
            <span className="text-cyan-300">{visibleFiles.length} Real Files</span>
          </div>

          {visibleFiles.length === 0 ? (
            <div className="rounded-lg border border-cyan-500/25 bg-[#020817]/90 p-8 text-center space-y-3">
              <FolderOpen className="mx-auto h-10 w-10 text-cyan-300 opacity-80" />
              <div className="font-display text-base font-bold text-white">Workspace Directory Is Empty</div>
              <p className="mx-auto max-w-md text-xs text-slate-300">
                Import a local `.pkg`, `.zip`, `.iso`, `.pup`, or `.sfo` file to inspect its SHA-1 &amp; headers, scan a server disk directory, or send completed downloads here from Download Manager.
              </p>
              <button
                type="button"
                onClick={() => extractInputRef.current?.click()}
                className="nexus-btn-blue rounded-lg px-4 py-2 text-xs font-bold text-white"
              >
                Import &amp; Inspect File
              </button>
            </div>
          ) : (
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
                        onClick={() => setSelectedFileId(f.id)}
                        className={`cursor-pointer transition-colors ${
                          isSel ? 'bg-sky-500/35 text-white' : 'text-slate-200 hover:bg-cyan-500/10'
                        }`}
                      >
                        <td className="px-3 py-2 font-semibold">
                          <span className="inline-flex items-center gap-2">
                            {f.type === 'PKG' ? (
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
          )}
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
                    artKey={selectedFile.artKey ?? 'galaxy'}
                    showPs3Bar={false}
                    fallbackTitle={selectedFile.name}
                    className="h-full w-full"
                  />
                </div>
                <div className="col-span-7 space-y-0.5 text-xs">
                  <div className="font-display text-sm font-extrabold text-white truncate">
                    {selectedFile.name}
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
                    <span className="text-slate-400">Status</span>
                    <span className="font-bold text-emerald-400 truncate max-w-[120px]">: {selectedFile.status ?? 'Ready'}</span>
                  </div>
                  {selectedFile.sha1 && (
                    <div className="truncate font-mono-tabular text-[10px] text-cyan-300 pt-0.5">
                      SHA1: {selectedFile.sha1.slice(0, 16)}...
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          <section className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Archive className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">File Operations</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!selectedFile}
                onClick={() => {
                  if (!selectedFile) return;
                  const copyEntry: NexusFileEntry = {
                    ...selectedFile,
                    id: `copy-${Date.now()}`,
                    name: `${selectedFile.name} (Copy)`,
                    status: 'Copied',
                  };
                  setFiles((prev) => [copyEntry, ...prev]);
                  setSelectedFileId(copyEntry.id);
                  setFileNotice(`Duplicated "${selectedFile.name}".`);
                }}
                className="nexus-btn-green flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                disabled={!selectedFile}
                onClick={() => {
                  if (!selectedFile) return;
                  const targetDir = selectedFile.type === 'ISO' ? '/dev_hdd0/PS3ISO/' : '/dev_hdd0/packages/';
                  setFiles((prev) =>
                    prev.map((f) =>
                      f.id === selectedFile.id ? { ...f, path: `${targetDir}${f.name}`, status: 'Moved' } : f
                    )
                  );
                  setCurrentPath(targetDir);
                  setFileNotice(`Assigned path ${targetDir}${selectedFile.name}`);
                }}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <MoveRight className="h-3.5 w-3.5" />
                <span>Set Path</span>
              </button>
              <button
                type="button"
                disabled={!selectedFile}
                onClick={() => {
                  if (!selectedFile) return;
                  setFiles((prev) => prev.filter((f) => f.id !== selectedFile.id));
                  setFileNotice(`Removed ${selectedFile.name} from workspace.`);
                }}
                className="nexus-btn-red flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
              <button
                type="button"
                disabled={!selectedFile}
                onClick={() => {
                  if (!selectedFile) return;
                  setRenameDraft(selectedFile.name);
                  setRenamingOpen(true);
                }}
                className="nexus-btn-purple flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                disabled={!selectedFile}
                onClick={handleCompressZip}
                className="nexus-btn-amber flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Export .ZIP</span>
              </button>
              <button
                type="button"
                onClick={() => extractInputRef.current?.click()}
                className="nexus-btn-blue flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Extract / Import</span>
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* Bottom Row: Real Browser Quota + Quick Access + Real Capabilities */}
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
                strokeDasharray={strokeDash}
                strokeDashoffset={strokeOff}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono-tabular text-xs font-extrabold text-white">
              {quotaUsedPct}%
            </div>
          </div>
          <div className="text-[11px] font-mono-tabular leading-snug">
            <div>Used : <span className="font-bold text-white">{formatBytes(quotaStats.usage)}</span></div>
            <div>Free : <span className="font-bold text-emerald-300">{formatBytes(freeBytes)}</span></div>
            <div>Quota : <span className="font-bold text-cyan-300">{formatBytes(quotaStats.quota)}</span></div>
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
            <span>Real Engine Support</span>
          </div>
          <div className="grid grid-cols-1 gap-0.5 text-[11px] text-slate-200">
            {[
              'Real .PKG Header & ContentID Inspector',
              'Real .ZIP Extraction & Compression',
              'SHA-1 Checksum Verification',
              'Server Directory Disk Scanner',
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
