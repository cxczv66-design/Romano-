import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileDown,
  FolderPlus,
  Gamepad2,
  Globe,
  ListChecks,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type { NexusSectionId } from '../../data/nexusMockData';
import {
  formatBytes,
  formatEtaSeconds,
  formatSpeedBps,
  SUPPORTED_DOWNLOAD_FORMATS,
  type AdvancedDownloadJob,
  type DownloadFormat,
} from '../../utils/downloadEngine';

interface NexusDownloadManagerViewProps {
  downloads: AdvancedDownloadJob[];
  autoResume: boolean;
  defaultThreads: 1 | 2 | 4;
  onToggleAutoResume: () => void;
  onChangeDefaultThreads: (threads: 1 | 2 | 4) => void;
  onStartUrlDownload: (url: string, format: DownloadFormat | 'AUTO', threads: 1 | 2 | 4) => void;
  onTogglePauseResume: (jobId: string) => void;
  onRetryDownload: (jobId: string) => void;
  onRemoveDownload: (jobId: string) => void;
  onClearCompleted: () => void;
  onSaveToDisk: (job: AdvancedDownloadJob) => void;
  onSendToFileManager?: (job: AdvancedDownloadJob) => void;
  onNavigateSection: (section: NexusSectionId) => void;
}

export function NexusDownloadManagerView({
  downloads,
  autoResume,
  defaultThreads,
  onToggleAutoResume,
  onChangeDefaultThreads,
  onStartUrlDownload,
  onTogglePauseResume,
  onRetryDownload,
  onRemoveDownload,
  onClearCompleted,
  onSaveToDisk,
  onSendToFileManager,
  onNavigateSection,
}: NexusDownloadManagerViewProps) {
  const [activeTab, setActiveTab] = useState<'Downloads' | 'Queue' | 'Completed' | 'Settings'>('Downloads');
  const [urlInput, setUrlInput] = useState('');
  const [formatPick, setFormatPick] = useState<DownloadFormat | 'AUTO'>('AUTO');
  const [threadPick, setThreadPick] = useState<1 | 2 | 4>(defaultThreads);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeJobs = downloads.filter((j) =>
    j.status === 'downloading' || j.status === 'probing' || j.status === 'queued' || j.status === 'retrying'
  );
  const completedJobs = downloads.filter((j) => j.status === 'verified');
  const totalLiveSpeedBps = activeJobs.reduce((sum, j) => sum + (j.speedBps || 0), 0);
  const peakRecordedBps = downloads.reduce((max, j) => Math.max(max, j.peakSpeedBps || 0), 0);
  const totalDownloadedBytes = downloads.reduce((sum, j) => sum + (j.downloadedBytes || 0), 0);

  const visibleJobs = downloads.filter((j) => {
    if (activeTab === 'Completed') return j.status === 'verified';
    if (activeTab === 'Queue') return j.status !== 'verified';
    return true;
  });

  const handleSubmitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setStatusNote('Enter a direct public HTTP/HTTPS download link (.pkg, .iso, .zip, .p3t, .pup, .rom, .bin).');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setStatusNote('URL must start with https:// or http://');
      return;
    }
    onStartUrlDownload(trimmed, formatPick, threadPick);
    setUrlInput('');
    setStatusNote(`Started resumable ${threadPick}x stream for ${trimmed}`);
  };

  const progressBarGradient = (job: AdvancedDownloadJob) => {
    if (job.status === 'verified') {
      return 'bg-gradient-to-r from-emerald-500 to-lime-400 shadow-[0_0_12px_rgba(34,197,94,0.75)]';
    }
    if (job.status === 'error' || job.status === 'retrying') {
      return 'bg-gradient-to-r from-amber-500 to-rose-500 shadow-[0_0_10px_rgba(245,158,11,0.65)]';
    }
    if (job.status === 'paused') {
      return 'bg-gradient-to-r from-amber-400 to-yellow-300';
    }
    return 'bg-gradient-to-r from-blue-500 to-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.75)]';
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {(
          [
            { id: 'Downloads', label: 'All Downloads', icon: Download },
            { id: 'Queue', label: `Active & Queue (${downloads.length - completedJobs.length})`, icon: ListChecks },
            { id: 'Completed', label: `Verified (${completedJobs.length})`, icon: CheckCircle2 },
            { id: 'Settings', label: 'Engine Settings', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Real Speed & Resume Banner */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
        <div className="nexus-panel-bright flex items-center justify-between rounded-xl px-4 py-2.5 lg:col-span-4">
          <div className="flex items-center gap-3">
            <Zap className="h-7 w-7 text-amber-400 fill-amber-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.75)]" />
            <div>
              <div className="text-xs font-semibold text-slate-200">Real Transfer Speed</div>
              <div className="font-display font-mono-tabular text-xl font-black text-emerald-400">
                {activeJobs.length > 0 ? formatSpeedBps(totalLiveSpeedBps) : formatSpeedBps(peakRecordedBps)}
              </div>
            </div>
          </div>
          <div className="text-right text-[10px] font-mono-tabular text-cyan-200">
            <div>Active: {activeJobs.length}</div>
            <div>Threads: {defaultThreads}x</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleAutoResume}
          className="nexus-panel flex items-center justify-between rounded-xl px-4 py-2.5 text-left lg:col-span-4 hover:border-cyan-400"
        >
          <div>
            <div className="text-xs font-bold text-white">Auto-Resume on Disconnect</div>
            <div className="text-[10px] text-slate-300">HTTP Range byte-offset continuation</div>
          </div>
          <span
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              autoResume
                ? 'border-emerald-400 bg-emerald-500 text-black'
                : 'border-slate-600 bg-slate-900 text-slate-500'
            }`}
          >
            ✓
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('library')}
          className="nexus-panel-bright flex items-center justify-between rounded-xl px-4 py-2.5 text-left lg:col-span-4 hover:border-cyan-300"
        >
          <Rocket className="h-7 w-7 text-rose-400 shrink-0" />
          <div className="text-center">
            <div className="text-xs font-bold text-white">Download in Background</div>
            <div className="text-[11px] font-semibold text-cyan-300">Click to Play While Downloading</div>
          </div>
          <Gamepad2 className="h-6 w-6 text-slate-300 shrink-0" />
        </button>
      </div>

      {/* Add Direct URL / Multi-Format Stream Form */}
      <form onSubmit={handleSubmitUrl} className="nexus-panel-bright flex flex-wrap items-center gap-2 rounded-xl p-2.5">
        <div className="relative flex-1 min-w-[230px]">
          <Globe className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
          <input
            type="url"
            dir="ltr"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste direct URL (.pkg, .iso, .zip, .p3t, .pup, .rom, .bin, .sfo)..."
            className="w-full rounded-lg border border-cyan-500/40 bg-[#030b1f] py-2 pl-8 pr-3 font-mono-tabular text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <select
          value={formatPick}
          onChange={(e) => setFormatPick(e.target.value as DownloadFormat | 'AUTO')}
          className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-2 text-xs font-bold text-white"
        >
          <option value="AUTO">Format: Auto-Detect</option>
          {SUPPORTED_DOWNLOAD_FORMATS.map((fmt) => (
            <option key={fmt} value={fmt}>
              .{fmt}
            </option>
          ))}
        </select>

        <select
          value={threadPick}
          onChange={(e) => setThreadPick(Number(e.target.value) as 1 | 2 | 4)}
          className="rounded-lg border border-cyan-500/40 bg-[#061840] px-2.5 py-2 text-xs font-bold text-cyan-200"
        >
          <option value={1}>1x Stream</option>
          <option value={2}>2x Multi-Thread</option>
          <option value={4}>4x Ultra-Thread</option>
        </select>

        <button
          type="submit"
          className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Start Download</span>
        </button>
      </form>

      {statusNote && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {statusNote}
        </div>
      )}

      {/* Main Queue + Right Stats Sidebar */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-2 xl:col-span-9">
          {activeTab === 'Settings' ? (
            <div className="nexus-panel rounded-xl p-4 space-y-3 text-xs">
              <h3 className="font-display text-sm font-bold text-white">Multi-Format Download Engine Settings</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3 space-y-2">
                  <div className="font-bold text-cyan-200">Parallel HTTP Range Connections</div>
                  <div className="flex gap-2">
                    {([1, 2, 4] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          onChangeDefaultThreads(t);
                          setThreadPick(t);
                        }}
                        className={`rounded px-3 py-1.5 font-mono-tabular font-bold ${
                          defaultThreads === t ? 'nexus-nav-active' : 'border border-cyan-500/30 text-slate-300'
                        }`}
                      >
                        {t}x Thread{t > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3">
                  <div className="font-bold text-cyan-200">Cryptographic Integrity Verification</div>
                  <div className="mt-1 text-emerald-300">
                    SHA-1 (WebCrypto) + IEEE 802.3 CRC32 auto-checked on completion
                  </div>
                </div>
                <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3 sm:col-span-2">
                  <div className="font-bold text-cyan-200">Supported Formats ({SUPPORTED_DOWNLOAD_FORMATS.length})</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SUPPORTED_DOWNLOAD_FORMATS.map((fmt) => (
                      <span
                        key={fmt}
                        className="rounded border border-cyan-500/35 bg-[#061840] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-cyan-200"
                      >
                        .{fmt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="nexus-panel-bright rounded-xl p-8 text-center space-y-3">
              <Download className="mx-auto h-10 w-10 text-cyan-300 opacity-80" />
              <div className="font-display text-base font-bold text-white">
                No Download Tasks Yet
              </div>
              <p className="mx-auto max-w-md text-xs text-slate-300">
                Paste any direct package URL above (.pkg, .iso, .zip, .p3t, .pup, .rom, .bin), or click Download / Install on any item in Game Library, App Center, PKG Center, Mod Center, or Theme Engine.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateSection('apps')}
                  className="nexus-btn-blue rounded-lg px-4 py-2 text-xs font-bold text-white"
                >
                  Browse App Center
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('pkg')}
                  className="nexus-btn-purple rounded-lg px-4 py-2 text-xs font-bold text-white"
                >
                  Browse PKG Center
                </button>
              </div>
            </div>
          ) : (
            visibleJobs.map((job) => (
              <div
                key={job.id}
                className="nexus-panel-bright flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-[220px] max-w-[320px]">
                  <div className="flex h-12 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-cyan-400/50 bg-[#041436] font-mono-tabular">
                    <span className="text-xs font-black text-cyan-300">{job.format}</span>
                    <span className="text-[9px] text-slate-300">{job.threads}x</span>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">{job.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10px] text-slate-300">
                      <span>{job.titleId}</span>
                      <span>·</span>
                      <span>
                        {formatBytes(job.downloadedBytes)} / {job.totalBytes > 0 ? formatBytes(job.totalBytes) : 'Stream'}
                      </span>
                      {job.supportsRange && (
                        <span className="rounded bg-emerald-500/20 px-1 text-emerald-300 border border-emerald-400/30">
                          Range Resume
                        </span>
                      )}
                    </div>
                    {job.sha1 && job.sha1 !== 'PENDING' && (
                      <div className="mt-0.5 truncate font-mono-tabular text-[10px] text-cyan-300">
                        SHA1: {job.sha1.slice(0, 16)}... · CRC32: {job.crc32Hex}
                      </div>
                    )}
                    {job.errorMessage && (
                      <div className="mt-0.5 text-[10px] text-amber-300">{job.errorMessage}</div>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-w-[190px] space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="h-3 flex-1 overflow-hidden rounded-full border border-cyan-500/35 bg-[#020817] p-0.5">
                      <div
                        className={`h-full rounded-full transition-all ${progressBarGradient(job)}`}
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono-tabular text-xs font-bold text-white">
                      {job.progress}%
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] font-mono-tabular text-slate-300">
                    <span>
                      {job.status === 'verified' ? (
                        <span className="text-emerald-400 font-bold">✓ Verified & Ready</span>
                      ) : job.status === 'probing' ? (
                        <span className="text-cyan-300">Probing URL & Ranges...</span>
                      ) : job.status === 'paused' ? (
                        <span className="text-amber-300">Paused at {formatBytes(job.downloadedBytes)}</span>
                      ) : job.status === 'retrying' ? (
                        <span className="text-amber-300">Waiting for connection to resume...</span>
                      ) : job.status === 'error' ? (
                        <span className="text-rose-400">Interrupted — Click Retry</span>
                      ) : (
                        <span>
                          Speed: {formatSpeedBps(job.speedBps)} · ETA: {formatEtaSeconds(job.etaSeconds)}
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {job.status === 'verified' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onSaveToDisk(job)}
                        className="nexus-btn-green inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>Save</span>
                      </button>
                      {onSendToFileManager && (
                        <button
                          type="button"
                          onClick={() => {
                            onSendToFileManager(job);
                            setStatusNote(`Added "${job.fileName}" to File Manager!`);
                          }}
                          title="Send to File Manager"
                          className="nexus-btn-blue rounded-lg p-1.5 text-white"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  ) : job.status === 'error' ? (
                    <button
                      type="button"
                      onClick={() => onRetryDownload(job.id)}
                      className="nexus-btn-amber inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTogglePauseResume(job.id)}
                      className="nexus-btn-blue inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                    >
                      {job.status === 'paused' || job.status === 'retrying' ? (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemoveDownload(job.id)}
                    className="nexus-btn-red rounded-lg p-1.5 text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Sidebar: Engine Capabilities + Real Stats */}
        <aside className="space-y-3 xl:col-span-3">
          <div className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Engine Capabilities</h3>
            </div>
            {[
              { label: 'HTTP Range Byte Resume', active: true },
              { label: 'Auto-Resume on Reconnect', active: autoResume },
              { label: `${defaultThreads}x Segmented Threads`, active: true },
              { label: 'SHA-1 & CRC32 Verification', active: true },
              { label: '13 Package & ROM Formats', active: true },
              { label: 'IndexedDB Chunk Persistence', active: true },
            ].map((feat) => (
              <div key={feat.label} className="flex items-center gap-2 text-xs text-slate-100 py-0.5">
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded text-[10px] font-black ${
                    feat.active ? 'bg-emerald-500 text-black' : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  ✓
                </span>
                <span>{feat.label}</span>
              </div>
            ))}
          </div>

          <div className="nexus-panel-bright rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Wifi className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Real Transfer Stats</h3>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Total Tasks</span>
              <span className="font-mono-tabular font-bold text-white">: {downloads.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Verified Complete</span>
              <span className="font-mono-tabular font-bold text-emerald-300">: {completedJobs.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Data Transferred</span>
              <span className="font-mono-tabular font-bold text-white">: {formatBytes(totalDownloadedBytes)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Peak Speed</span>
              <span className="font-mono-tabular font-bold text-emerald-400">: {formatSpeedBps(peakRecordedBps)}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Quick Action Bar */}
      <div className="nexus-panel-bright flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateSection('library')}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Gamepad2 className="h-4 w-4 text-cyan-300" />
            <span>Play While Downloading</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Queue')}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Rocket className="h-4 w-4 text-cyan-300" />
            <span>Active Queue ({downloads.length - completedJobs.length})</span>
          </button>
          <button
            type="button"
            onClick={onClearCompleted}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Trash2 className="h-4 w-4 text-rose-300" />
            <span>Clear Completed</span>
          </button>
        </div>

        <div className="text-right hidden md:block">
          <div className="font-display text-xs font-black text-white">NEXUS</div>
          <div className="text-[10px] font-semibold text-amber-300">Resumable Multi-Format Engine</div>
        </div>
      </div>
    </div>
  );
}
