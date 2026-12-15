import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Gamepad2,
  ListChecks,
  Pause,
  Play,
  Rocket,
  Settings,
  Star,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { NEXUS_DOWNLOADS_MOCK, type NexusDownloadMock, type NexusSectionId } from '../../data/nexusMockData';
import type { DownloadJob } from '../../types/ps3';
import { formatStorageMb } from '../../utils/libraryEngine';
import { NexusPosterArt } from './NexusArtwork';

interface NexusDownloadManagerViewProps {
  liveDownloads: DownloadJob[];
  onToggleLivePause: (jobId: string) => void;
  onRemoveLiveDownload: (jobId: string) => void;
  onNavigateSection: (section: NexusSectionId) => void;
}

export function NexusDownloadManagerView({
  liveDownloads,
  onToggleLivePause,
  onRemoveLiveDownload,
  onNavigateSection,
}: NexusDownloadManagerViewProps) {
  const [activeTab, setActiveTab] = useState<'Downloads' | 'Downloads Queue' | 'Completed' | 'Settings'>('Downloads');
  const [mockJobs, setMockJobs] = useState<NexusDownloadMock[]>(NEXUS_DOWNLOADS_MOCK);
  const [autoResume, setAutoResume] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const toggleMockPause = (id: string) => {
    setMockJobs((prev) =>
      prev.map((j) => {
        if (j.id !== id) return j;
        if (j.status === 'complete') return j;
        if (j.status === 'waiting' || j.status === 'paused') {
          return { ...j, status: 'downloading', progress: Math.max(12, j.progress), speedLabel: '104.2 MB/s', timeLeft: '00:08:15' };
        }
        return { ...j, status: 'paused', speedLabel: '0 MB/s' };
      })
    );
  };

  const removeMockJob = (id: string) => {
    setMockJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const visibleMockJobs = mockJobs.filter((j) => {
    if (activeTab === 'Completed') return j.status === 'complete';
    if (activeTab === 'Downloads Queue') return j.status !== 'complete';
    return true;
  });

  const barClass = (c: NexusDownloadMock['barColor']) => {
    switch (c) {
      case 'green':
        return 'bg-gradient-to-r from-emerald-500 to-lime-400 shadow-[0_0_12px_rgba(34,197,94,0.75)]';
      case 'cyan':
        return 'bg-gradient-to-r from-blue-500 to-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.75)]';
      case 'purple':
        return 'bg-gradient-to-r from-purple-600 to-fuchsia-400 shadow-[0_0_12px_rgba(192,132,252,0.75)]';
      case 'amber':
        return 'bg-gradient-to-r from-amber-500 to-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.75)]';
      default:
        return 'bg-slate-600';
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs */}
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {(
          [
            { id: 'Downloads', icon: Download },
            { id: 'Downloads Queue', icon: ListChecks },
            { id: 'Completed', icon: CheckCircle2 },
            { id: 'Settings', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                active ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.id}</span>
            </button>
          );
        })}
      </div>

      {/* Ultra Fast Download Speed Banner */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
        <div className="nexus-panel-bright flex items-center justify-between rounded-xl px-4 py-2.5 lg:col-span-5">
          <div className="flex items-center gap-3">
            <Zap className="h-7 w-7 text-amber-400 fill-amber-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.75)]" />
            <div>
              <div className="text-xs font-semibold text-slate-200">Ultra Fast Download Speed</div>
              <div className="font-display font-mono-tabular text-xl font-black text-emerald-400">
                128.5 MB/s
              </div>
            </div>
          </div>
          <div className="flex items-end gap-1 h-8">
            {[28, 42, 60, 78, 100].map((h, i) => (
              <span
                key={i}
                className="w-2.5 rounded-t bg-gradient-to-t from-emerald-600 to-lime-400"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAutoResume((v) => !v)}
          className="nexus-panel flex items-center justify-between rounded-xl px-4 py-2.5 text-left lg:col-span-4 hover:border-cyan-400"
        >
          <span className="text-xs font-bold text-white">Resume Download Automatically</span>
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

        <div className="nexus-panel-bright flex items-center justify-between rounded-xl px-4 py-2.5 lg:col-span-3">
          <Rocket className="h-7 w-7 text-rose-400 shrink-0" />
          <div className="text-center">
            <div className="text-xs font-bold text-white">Download in Background</div>
            <div className="text-[11px] font-semibold text-cyan-300">While You Play</div>
          </div>
          <Gamepad2 className="h-6 w-6 text-slate-300 shrink-0" />
        </div>
      </div>

      {statusNote && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {statusNote}
        </div>
      )}

      {/* Main List + Right Sidebar */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="space-y-2 xl:col-span-9">
          {activeTab === 'Settings' ? (
            <div className="nexus-panel rounded-xl p-4 space-y-3 text-xs">
              <h3 className="font-display text-sm font-bold text-white">Download Engine Configuration</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3">
                  <div className="font-bold text-cyan-200">Target PS3 Package Directory</div>
                  <div className="mt-1 font-mono-tabular text-slate-300">/dev_hdd0/packages/</div>
                </div>
                <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3">
                  <div className="font-bold text-cyan-200">SHA-1 Auto-Verification</div>
                  <div className="mt-1 text-emerald-300">Enabled (RFC 3174 Real-Time Check)</div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Live Queued Downloads from Project Engine */}
              {liveDownloads.map((job) => (
                <div
                  key={job.id}
                  className="nexus-panel-bright flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="flex h-12 w-20 items-center justify-center rounded-lg border border-emerald-400/50 bg-emerald-950/60 text-xs font-bold text-emerald-300">
                      {job.format}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{job.title}</div>
                      <div className="text-[11px] text-slate-300 font-mono-tabular">
                        {job.titleId} · Size: {formatStorageMb(job.sizeMb)} · SHA-1: {job.sha1.slice(0, 12)}
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 min-w-[180px] space-y-1">
                    <div className="flex justify-between text-xs font-mono-tabular">
                      <span className="text-emerald-300">
                        {job.status === 'verified' ? '✓ Verified & Downloaded' : 'Downloading...'}
                      </span>
                      <span className="font-bold text-white">{job.progress}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-cyan-500/30">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400"
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {job.status !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => onToggleLivePause(job.id)}
                        className="nexus-btn-blue rounded-lg p-2 text-white"
                      >
                        {job.status === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveLiveDownload(job.id)}
                      className="nexus-btn-red rounded-lg p-2 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Exact NEXUS Mock Download Rows matching Screenshot 2 */}
              {visibleMockJobs.map((job) => (
                <div
                  key={job.id}
                  className="nexus-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-3 min-w-[230px]">
                    <div className="h-12 w-24 overflow-hidden rounded-lg border border-cyan-400/50 shrink-0">
                      <NexusPosterArt artKey={job.artKey} showPs3Bar={false} className="h-full w-full" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{job.title}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {job.platform}
                        </span>
                        <span>Size: {job.sizeLabel}</span>
                        <span>• Source: {job.source}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-w-[200px] space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="h-3 flex-1 overflow-hidden rounded-full border border-cyan-500/35 bg-[#020817] p-0.5">
                        <div
                          className={`h-full rounded-full transition-all ${barClass(job.barColor)}`}
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono-tabular text-xs font-bold text-white">
                        {job.progress}%
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-300">
                      {job.status === 'complete' ? (
                        <span className="text-emerald-400 font-bold">✓ Download Complete!</span>
                      ) : job.status === 'waiting' ? (
                        <span className="text-slate-400">Waiting...</span>
                      ) : job.status === 'paused' ? (
                        <span className="text-amber-300">Paused</span>
                      ) : (
                        <span>
                          Speed: {job.speedLabel} • Time Left: {job.timeLeft}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {job.status === 'complete' ? (
                      <button
                        type="button"
                        onClick={() => setStatusNote(`Installing ${job.title} package to /dev_hdd0/packages/...`)}
                        className="nexus-btn-green inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Install</span>
                      </button>
                    ) : job.status === 'waiting' ? (
                      <button
                        type="button"
                        onClick={() => toggleMockPause(job.id)}
                        className="nexus-btn-blue inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Start</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleMockPause(job.id)}
                          className="nexus-btn-blue rounded-lg p-2 text-white"
                        >
                          {job.status === 'paused' ? (
                            <Play className="h-3.5 w-3.5" />
                          ) : (
                            <Pause className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMockJob(job.id)}
                          className="nexus-btn-red rounded-lg p-2 text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Right Sidebar: Download Features + Download Stats */}
        <aside className="space-y-3 xl:col-span-3">
          <div className="nexus-panel-bright rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Star className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Download Features</h3>
            </div>
            {[
              'Resume on Disconnect',
              'Multi-Thread Download',
              'Ultra Fast Speed',
              'Smart Verification',
              'Automatic Install',
              'Background Download',
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-xs text-slate-100 py-0.5">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-500 text-[10px] font-black text-black">
                  ✓
                </span>
                <span>{feat}</span>
              </div>
            ))}
          </div>

          <div className="nexus-panel-bright rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
              <Download className="h-4 w-4 text-cyan-300" />
              <h3 className="font-display text-sm font-bold text-white">Download Stats</h3>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Total Downloads</span>
              <span className="font-mono-tabular font-bold text-white">: {42 + liveDownloads.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Total Size</span>
              <span className="font-mono-tabular font-bold text-white">: 892.6 GB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Today</span>
              <span className="font-mono-tabular font-bold text-white">: 6.8 GB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Speed Peak</span>
              <span className="font-mono-tabular font-bold text-emerald-400">: 128.5 MB/s</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Quick Action Bar matching Screenshot 2 */}
      <div className="nexus-panel-bright flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateSection('library')}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Gamepad2 className="h-4 w-4 text-cyan-300" />
            <span>Quick Play (Installed Games)</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('library')}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span>Favorites (My Games)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Downloads Queue')}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Rocket className="h-4 w-4 text-cyan-300" />
            <span>Download Queue ({mockJobs.filter((j) => j.status !== 'complete').length} Files)</span>
          </button>
          <button
            type="button"
            onClick={() => setMockJobs((prev) => prev.filter((j) => j.status === 'downloading'))}
            className="nexus-nav-item inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
          >
            <Trash2 className="h-4 w-4 text-rose-300" />
            <span>Clear List</span>
          </button>
        </div>

        <div className="text-right hidden md:block">
          <div className="font-display text-xs font-black text-white">NEXUS</div>
          <div className="text-[10px] font-semibold text-amber-300">Download Manager · Smart • Fast • Reliable</div>
        </div>
      </div>
    </div>
  );
}
