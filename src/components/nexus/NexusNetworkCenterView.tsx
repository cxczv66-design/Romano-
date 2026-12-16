import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  Gauge,
  Globe,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatEtaSeconds,
  formatSpeedBps,
  type AdvancedDownloadJob,
} from '../../utils/downloadEngine';

interface NexusNetworkCenterViewProps {
  ps3Ip: string;
  liveDownloads: AdvancedDownloadJob[];
  onTogglePauseResume: (jobId: string) => void;
  onRemoveDownload: (jobId: string) => void;
}

const NET_TABS = [
  'Connection Monitor',
  'Speed Benchmark',
  'PS3 LAN Bridge',
  'Download Monitor',
] as const;

export function NexusNetworkCenterView({
  ps3Ip,
  liveDownloads,
  onTogglePauseResume,
  onRemoveDownload,
}: NexusNetworkCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof NET_TABS)[number]>('Connection Monitor');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [downloadMbps, setDownloadMbps] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [testingSpeed, setTestingSpeed] = useState(false);
  const [selectedTool, setSelectedTool] = useState<'API Health' | 'PS3 webMAN Ping' | 'Speed Benchmark' | 'GitHub Reachability'>('API Health');
  const [toolOutput, setToolOutput] = useState<string | null>(null);

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const conn =
    typeof navigator !== 'undefined' && 'connection' in navigator
      ? (navigator as { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection
      : undefined;

  const runRealSpeedTest = async () => {
    setTestingSpeed(true);
    setToolOutput(null);
    try {
      const tPing = performance.now();
      await fetch('/api/health', { cache: 'no-store' });
      const rtt = Math.max(1, Math.round(performance.now() - tPing));
      setLatencyMs(rtt);

      const bytesTarget = 2 * 1024 * 1024;
      const tStart = performance.now();
      const resp = await fetch(`/api/download/speedtest?bytes=${bytesTarget}`, { cache: 'no-store' });
      const buf = await resp.arrayBuffer();
      const elapsedSec = Math.max(0.01, (performance.now() - tStart) / 1000);
      const mbps = Number((((buf.byteLength * 8) / 1_000_000) / elapsedSec).toFixed(2));
      setDownloadMbps(mbps);
      setToolOutput(
        `Real Transfer Benchmark: ${formatBytes(buf.byteLength)} in ${elapsedSec.toFixed(2)}s = ${mbps} Mbps · API Latency: ${rtt} ms`
      );
    } catch {
      setToolOutput('Speed benchmark failed: server unreachable.');
    } finally {
      setTestingSpeed(false);
    }
  };

  const runSelectedNetworkTool = async () => {
    setToolOutput(null);
    if (selectedTool === 'Speed Benchmark') {
      await runRealSpeedTest();
      return;
    }
    if (selectedTool === 'PS3 webMAN Ping') {
      try {
        const t0 = performance.now();
        const res = await fetch('/api/ps3/webman', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ip: ps3Ip, path: '/cpursx.ps3' }),
        });
        const data = await res.json();
        const ms = Math.max(1, Math.round(performance.now() - t0));
        if (res.ok && data.reachable) {
          setLatencyMs(ms);
          setToolOutput(`PS3 (${ps3Ip}) responded in ${ms} ms via webMAN MOD!`);
        } else {
          setToolOutput(`PS3 (${ps3Ip}) unreachable: ${data.error || 'Timeout'}`);
        }
      } catch {
        setToolOutput(`Failed contacting /api/ps3/webman for ${ps3Ip}.`);
      }
      return;
    }
    if (selectedTool === 'GitHub Reachability') {
      try {
        const t0 = performance.now();
        const res = await fetch('/api/download/probe?url=' + encodeURIComponent('https://api.github.com/repos/aldostools/webMAN-MOD/releases/latest'));
        const data = await res.json();
        const ms = Math.max(1, Math.round(performance.now() - t0));
        setToolOutput(
          data.ok
            ? `GitHub API reachable in ${ms} ms (Range Support: ${data.acceptRanges ? 'Yes' : 'No'}).`
            : `GitHub probe returned error: ${data.error || 'Blocked'}`
        );
      } catch {
        setToolOutput('GitHub probe failed.');
      }
      return;
    }

    try {
      const t0 = performance.now();
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      setLatencyMs(ms);
      setToolOutput(`Local API Health: ${data.status ?? 'ok'} (${ms} ms) · Target PS3: ${ps3Ip}`);
    } catch {
      setToolOutput('Local API /api/health unreachable.');
    }
  };

  const activeDownload = liveDownloads[0];

  return (
    <div className="space-y-3">
      <div className="nexus-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
        {NET_TABS.map((tab) => {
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
              {tab === 'Connection Monitor' && <Wifi className="h-3.5 w-3.5 text-cyan-300" />}
              {tab === 'Speed Benchmark' && <Gauge className="h-3.5 w-3.5 text-cyan-300" />}
              {tab === 'PS3 LAN Bridge' && <Shield className="h-3.5 w-3.5 text-amber-300" />}
              {tab === 'Download Monitor' && <Download className="h-3.5 w-3.5 text-emerald-300" />}
              <span>{tab}</span>
            </button>
          );
        })}
      </div>

      {toolOutput && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-mono-tabular text-xs font-semibold text-emerald-200">
          {toolOutput}
        </div>
      )}

      {/* Top Row: Real Connection Status + LAN Target Details + Signal Card */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <section className="nexus-panel-bright rounded-xl p-3.5 xl:col-span-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
            {isOnline ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <WifiOff className="h-4 w-4 text-rose-400" />}
            <h2 className="font-display text-sm font-bold text-white">Live Browser Network Status</h2>
          </div>

          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 flex flex-col items-center text-center">
              <div
                className={`flex h-20 w-20 items-center justify-center rounded-full border-4 ${
                  isOnline
                    ? 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_20px_rgba(34,197,94,0.45)]'
                    : 'border-rose-400 bg-rose-500/15'
                }`}
              >
                {isOnline ? <CheckCircle2 className="h-11 w-11 text-emerald-400" /> : <WifiOff className="h-11 w-11 text-rose-400" />}
              </div>
              <div className={`mt-2 font-display text-base font-extrabold ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </div>
              <div className="text-xs text-slate-300">Auto-Resume Ready</div>
            </div>

            <div className="col-span-7 space-y-1 text-xs font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-slate-300">Origin Host</span>
                <span className="font-bold text-white truncate max-w-[140px]">: {typeof window !== 'undefined' ? window.location.host : 'localhost'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">PS3 Target IP</span>
                <span className="text-cyan-300 font-bold">: {ps3Ip}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Effective Type</span>
                <span className="text-white">: {conn?.effectiveType?.toUpperCase() || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Est. Downlink</span>
                <span className="text-cyan-300">: {conn?.downlink ? `${conn.downlink} Mbps` : 'Run Test'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Measured RTT</span>
                <span className="font-bold text-emerald-300">: {latencyMs !== null ? `${latencyMs} ms` : (conn?.rtt ? `${conn.rtt} ms` : '--')}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="nexus-panel-bright rounded-xl p-3.5 xl:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
            <Globe className="h-4 w-4 text-cyan-300" />
            <h2 className="font-display text-sm font-bold text-white">Real Endpoints &amp; Range Proxy</h2>
          </div>

          <div className="space-y-1.5 text-xs font-mono-tabular">
            {[
              { name: 'HTTP Range Stream Proxy', endpoint: '/api/download/stream', status: 'Active (206)' },
              { name: 'URL Probe & Headers', endpoint: '/api/download/probe', status: 'SSRF Protected' },
              { name: 'GitHub Releases Sync', endpoint: '/api/library/mega-sync', status: 'Live JSON' },
              { name: 'PS3 webMAN Bridge', endpoint: `http://${ps3Ip}`, status: 'LAN Relay' },
            ].map((ep) => (
              <div
                key={ep.name}
                className="flex items-center justify-between rounded-lg border border-cyan-500/25 bg-[#030b22]/80 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <div className="font-sans font-bold text-white truncate">{ep.name}</div>
                  <div className="text-[10px] text-cyan-300 truncate">{ep.endpoint}</div>
                </div>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 shrink-0">
                  {ep.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="nexus-panel-bright hidden xl:flex xl:col-span-2 flex-col items-center justify-center rounded-xl p-3 text-center">
          <Radio className="h-16 w-16 text-cyan-300 drop-shadow-[0_0_20px_rgba(0,180,255,0.7)]" />
          <div className="mt-2 font-display text-xs font-bold text-cyan-200">{ps3Ip}</div>
          <div className="text-[10px] text-emerald-400 font-mono-tabular">
            {latencyMs !== null ? `Ping: ${latencyMs} ms` : 'Ready for Probe'}
          </div>
        </div>
      </div>

      {/* Bottom Row: Real Speed Benchmark + Network Tools + Live Download Monitor */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <Gauge className="h-4 w-4 text-cyan-300" />
            <span>Real Speed Benchmark (2 MB Stream)</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col items-center">
              <svg viewBox="0 0 120 70" className="h-20 w-32">
                <path
                  d="M12 60 A48 48 0 0 1 108 60"
                  fill="none"
                  stroke="url(#speedArc)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="speedArc" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#22c55e" />
                    <stop offset="55%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#ef4444" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="font-mono-tabular text-base font-extrabold text-white -mt-2">
                {downloadMbps !== null ? `${downloadMbps} Mbps` : '-- Mbps'}
              </div>
              <div className="text-[10px] text-slate-300">Measured Throughput</div>
            </div>

            <div className="space-y-2 text-right">
              <div>
                <div className="font-mono-tabular text-sm font-extrabold text-emerald-400">
                  {latencyMs !== null ? `${latencyMs} ms` : '-- ms'}
                </div>
                <div className="text-[11px] text-slate-300">API Latency</div>
              </div>
              <button
                type="button"
                disabled={testingSpeed}
                onClick={() => void runRealSpeedTest()}
                className="nexus-btn-blue inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testingSpeed ? 'animate-spin' : ''}`} />
                <span>{testingSpeed ? 'Measuring...' : 'Run Benchmark'}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <Activity className="h-4 w-4 text-cyan-300" />
            <span>Diagnostics</span>
          </div>
          <div className="space-y-1 text-xs">
            {(['API Health', 'PS3 webMAN Ping', 'Speed Benchmark', 'GitHub Reachability'] as const).map((tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => setSelectedTool(tool)}
                className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left transition-colors ${
                  selectedTool === tool ? 'bg-cyan-500/25 text-white font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <span className="text-cyan-300">▸</span>
                <span>{tool}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void runSelectedNetworkTool()}
            className="nexus-btn-blue w-full rounded-lg py-1.5 text-xs font-bold text-white"
          >
            ▶ Run Diagnostic
          </button>
        </section>

        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-cyan-300" />
              <span>Live Download Monitor</span>
            </div>
            <span className="font-mono-tabular text-cyan-300">{liveDownloads.length} Tasks</span>
          </div>

          {!activeDownload ? (
            <div className="rounded-lg border border-cyan-500/25 bg-[#030b22]/75 p-4 text-center text-xs text-slate-300">
              No active download streams. Start a download from Download Manager, App Center, or Game Library.
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-2.5 items-center">
              <div className="col-span-8 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="truncate text-white">{activeDownload.title}</span>
                  <span className="font-mono-tabular text-cyan-300">{activeDownload.progress}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-cyan-500/35">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                    style={{ width: `${activeDownload.progress}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono-tabular text-[11px] text-slate-300">
                  <span>
                    {formatBytes(activeDownload.downloadedBytes)} / {activeDownload.totalBytes > 0 ? formatBytes(activeDownload.totalBytes) : 'Stream'}
                  </span>
                  <span>{formatEtaSeconds(activeDownload.etaSeconds)}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                  <span className="text-emerald-400">↓ {formatSpeedBps(activeDownload.speedBps)}</span>
                  <span className="text-cyan-300">{activeDownload.format} ({activeDownload.threads}x)</span>
                </div>
              </div>

              <div className="col-span-4 space-y-1.5">
                {activeDownload.status !== 'verified' && (
                  <button
                    type="button"
                    onClick={() => onTogglePauseResume(activeDownload.id)}
                    className="nexus-btn-blue flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold text-white"
                  >
                    {activeDownload.status === 'paused' ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                    <span>{activeDownload.status === 'paused' ? 'Resume' : 'Pause'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveDownload(activeDownload.id)}
                  className="nexus-btn-red flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold text-white"
                >
                  <X className="h-3 w-3" />
                  <span>Remove</span>
                </button>
                <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  <Settings className="h-3 w-3" />
                  <span>{activeDownload.status}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
