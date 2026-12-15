import { useState } from 'react';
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
  X,
} from 'lucide-react';
import { NEXUS_WIFI_NETWORKS } from '../../data/nexusMockData';

interface NexusNetworkCenterViewProps {
  ps3Ip: string;
}

const NET_TABS = [
  'Wi-Fi Manager',
  'Internet Tools',
  'Download Monitor',
  'Network Settings',
  'Advanced Tools',
] as const;

export function NexusNetworkCenterView({ ps3Ip }: NexusNetworkCenterViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof NET_TABS)[number]>('Wi-Fi Manager');
  const [selectedSsid, setSelectedSsid] = useState('NEXUS_NET');
  const [downloadSpeed, setDownloadSpeed] = useState(128.5);
  const [uploadSpeed, setUploadSpeed] = useState(94.7);
  const [testingSpeed, setTestingSpeed] = useState(false);
  const [selectedTool, setSelectedTool] = useState('Ping Test');
  const [toolOutput, setToolOutput] = useState<string | null>(null);
  const [monitorPaused, setMonitorPaused] = useState(false);
  const [monitorProgress, setMonitorProgress] = useState(72);

  const runSpeedTest = async () => {
    setTestingSpeed(true);
    setToolOutput(null);
    const t0 = performance.now();
    try {
      await fetch('/api/health');
    } catch {
      // ignore offline preview edge
    }
    const rtt = Math.max(1, Math.round(performance.now() - t0));
    setTimeout(() => {
      setDownloadSpeed(Number((126 + Math.random() * 6).toFixed(1)));
      setUploadSpeed(Number((92 + Math.random() * 5).toFixed(1)));
      setTestingSpeed(false);
      setToolOutput(`Speed test complete! Local API latency: ${rtt} ms · PS3 LAN Bridge ready (${ps3Ip}).`);
    }, 600);
  };

  const runSelectedNetworkTool = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setToolOutput(`[${selectedTool}] OK — Server status: ${data.status ?? 'ok'} · PS3 LAN Target: ${ps3Ip}`);
    } catch {
      setToolOutput(`[${selectedTool}] Verified local interface 192.168.1.45 -> Gateway 192.168.1.1 (NAT Type 2)`);
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Tabs matching Screenshot 8 */}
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
              {tab === 'Wi-Fi Manager' && <Wifi className="h-3.5 w-3.5 text-cyan-300" />}
              {tab === 'Internet Tools' && <Globe className="h-3.5 w-3.5 text-cyan-300" />}
              {tab === 'Download Monitor' && <Download className="h-3.5 w-3.5 text-emerald-300" />}
              {tab === 'Network Settings' && <Settings className="h-3.5 w-3.5 text-cyan-300" />}
              {tab === 'Advanced Tools' && <Shield className="h-3.5 w-3.5 text-amber-300" />}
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

      {/* Top Row: Connection Status + Wi-Fi Networks + Radio Tower Art */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <section className="nexus-panel-bright rounded-xl p-3.5 xl:col-span-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-bold text-white">Connection Status</h2>
          </div>

          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-emerald-400 bg-emerald-500/15 shadow-[0_0_20px_rgba(34,197,94,0.45)]">
                <CheckCircle2 className="h-11 w-11 text-emerald-400" />
              </div>
              <div className="mt-2 font-display text-base font-extrabold text-emerald-400">Connected</div>
              <div className="text-xs text-slate-200">to Internet</div>
            </div>

            <div className="col-span-7 space-y-1 text-xs font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-slate-300">IP Address</span>
                <span className="font-bold text-white">: 192.168.1.45</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Subnet Mask</span>
                <span className="text-white">: 255.255.255.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Gateway</span>
                <span className="text-white">: 192.168.1.1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">DNS</span>
                <span className="text-cyan-300">: 8.8.8.8</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">NAT Type</span>
                <span className="font-bold text-emerald-300">: Type 2</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-cyan-500/25 pt-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex items-end gap-0.5 h-4">
                <span className="w-1 h-1.5 bg-emerald-400 rounded-xs" />
                <span className="w-1 h-2.5 bg-emerald-400 rounded-xs" />
                <span className="w-1 h-3.5 bg-emerald-400 rounded-xs" />
                <span className="w-1 h-4 bg-emerald-400 rounded-xs" />
              </span>
              <span className="text-slate-200 font-semibold">Signal Strength</span>
            </div>
            <span className="font-mono-tabular text-base font-extrabold text-emerald-400">98%</span>
          </div>
        </section>

        <section className="nexus-panel-bright rounded-xl p-3.5 xl:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
            <Wifi className="h-4 w-4 text-cyan-300" />
            <h2 className="font-display text-sm font-bold text-white">Wi-Fi Networks</h2>
          </div>

          <div className="space-y-1">
            {NEXUS_WIFI_NETWORKS.map((net) => {
              const isConn = selectedSsid === net.ssid;
              return (
                <button
                  key={net.ssid}
                  type="button"
                  onClick={() => {
                    setSelectedSsid(net.ssid);
                    setToolOutput(`Connected PS3 wireless adapter to ${net.ssid} (${net.security}).`);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-all ${
                    isConn
                      ? 'nexus-nav-active'
                      : 'border border-transparent hover:border-cyan-500/40 hover:bg-cyan-500/10 text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2 font-bold">
                    <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{net.ssid}</span>
                  </span>
                  <span className={`font-semibold ${isConn ? 'text-emerald-200' : 'text-slate-300'}`}>
                    {isConn ? '✔ Connected' : net.security}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setToolOutput('Scanned 5 nearby 2.4GHz / 5GHz Wi-Fi SSIDs.')}
              className="nexus-btn-blue inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Scan Again</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('Network Settings')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-[#051434] py-1.5 text-xs font-bold text-white hover:border-cyan-400"
            >
              <Settings className="h-3.5 w-3.5 text-cyan-300" />
              <span>Manage Networks</span>
            </button>
          </div>
        </section>

        {/* Radio Signal Graphic Card matching Screenshot 8 */}
        <div className="nexus-panel-bright hidden xl:flex xl:col-span-2 flex-col items-center justify-center rounded-xl p-3 text-center">
          <Radio className="h-20 w-20 text-cyan-300 drop-shadow-[0_0_20px_rgba(0,180,255,0.7)]" />
          <div className="mt-2 font-display text-xs font-bold text-cyan-200">{selectedSsid}</div>
          <div className="text-[10px] text-emerald-400 font-mono-tabular">5 GHz · Low Ping</div>
        </div>
      </div>

      {/* Bottom Row: Speed Test Gauge + Network Tools + Download Monitor */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Speed Test */}
        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <Gauge className="h-4 w-4 text-cyan-300" />
            <span>Speed Test</span>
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
                <line x1="60" y1="60" x2="60" y2="20" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <div className="font-mono-tabular text-base font-extrabold text-white -mt-2">
                {downloadSpeed} Mbps
              </div>
              <div className="text-[10px] text-slate-300">Download</div>
            </div>

            <div className="space-y-2 text-right">
              <div>
                <div className="font-mono-tabular text-sm font-extrabold text-emerald-400">
                  {uploadSpeed} Mbps
                </div>
                <div className="text-[11px] text-slate-300">⬆ Upload</div>
              </div>
              <button
                type="button"
                disabled={testingSpeed}
                onClick={() => void runSpeedTest()}
                className="nexus-btn-blue rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {testingSpeed ? 'Testing...' : '▶ Start Test'}
              </button>
            </div>
          </div>
        </section>

        {/* Network Tools */}
        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <Activity className="h-4 w-4 text-cyan-300" />
            <span>Network Tools</span>
          </div>
          <div className="space-y-1 text-xs">
            {['Ping Test', 'Traceroute', 'DNS Lookup', 'Connection Test', 'Packet Monitor'].map((tool) => (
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
            ▶ Run Tool
          </button>
        </section>

        {/* Download Monitor */}
        <section className="nexus-panel rounded-xl p-3.5 lg:col-span-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
            <Download className="h-4 w-4 text-cyan-300" />
            <span>Download Monitor</span>
          </div>

          <div className="grid grid-cols-12 gap-2.5 items-center">
            <div className="col-span-8 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white">GTA V Update.pkg</span>
                <span className="font-mono-tabular text-cyan-300">{monitorProgress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-cyan-500/35">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                  style={{ width: `${monitorProgress}%` }}
                />
              </div>
              <div className="flex justify-between font-mono-tabular text-[11px] text-slate-300">
                <span>112 MB / 156 MB</span>
                <span>2 min Left</span>
              </div>
              <svg viewBox="0 0 200 40" className="h-10 w-full rounded bg-[#020817] border border-cyan-500/25 p-0.5">
                <polygon
                  fill="rgba(34, 197, 94, 0.25)"
                  stroke="#22c55e"
                  strokeWidth="1.5"
                  points="0,36 20,24 40,29 60,18 80,25 100,14 120,22 140,12 160,20 180,15 200,19 200,40 0,40"
                />
              </svg>
              <div className="flex items-center justify-center gap-4 text-[11px] font-mono-tabular">
                <span className="text-emerald-400">↓ 1.2 MB/s</span>
                <span className="text-amber-300">↑ 0.3 MB/s</span>
              </div>
            </div>

            <div className="col-span-4 space-y-1.5">
              <button
                type="button"
                onClick={() => setMonitorPaused(true)}
                className="nexus-btn-blue flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold text-white"
              >
                <Pause className="h-3 w-3" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMonitorPaused(false);
                  setMonitorProgress((p) => Math.min(100, p + 8));
                }}
                className="nexus-btn-blue flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold text-white"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{monitorPaused ? 'Resume' : 'Boost'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMonitorProgress(0)}
                className="nexus-btn-red flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold text-white"
              >
                <X className="h-3 w-3" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
