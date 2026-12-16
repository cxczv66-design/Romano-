import { useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  Fan,
  Gamepad2,
  HardDrive,
  Info,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Thermometer,
  Trash2,
  Wifi,
  Wrench,
} from 'lucide-react';
import type { ConsoleState } from '../../types/ps3';
import { formatBytes } from '../../utils/downloadEngine';
import { ConsoleControlView } from '../ConsoleControlView';

interface NexusSystemControlViewProps {
  consoleState: ConsoleState;
  accentBtnClass: string;
  onUpdateConsole: (patch: Partial<ConsoleState>) => void;
  onCleanTmpCache: () => void;
}

type FanLevel = 'Auto' | 'Low' | 'Medium' | 'High' | 'Max';

const FAN_LEVEL_MAP: Record<FanLevel, number> = {
  Auto: 42,
  Low: 28,
  Medium: 50,
  High: 70,
  Max: 90,
};

function CircularGauge({
  label,
  valueLabel,
  percent,
  sublabel,
  strokeColor,
}: {
  label: string;
  valueLabel: string;
  percent: number;
  sublabel: string;
  strokeColor: string;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-24 w-24">
        <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
          <circle cx="48" cy="48" r={radius} fill="none" stroke="rgba(15, 35, 80, 0.9)" strokeWidth="8" />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ filter: `drop-shadow(0 0 6px ${strokeColor})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-bold text-slate-300">{label}</span>
          <span className="font-mono-tabular text-base font-extrabold text-white leading-none">{valueLabel}</span>
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1 text-[11px] font-bold font-mono-tabular text-white">
        {sublabel}
      </div>
    </div>
  );
}

export function NexusSystemControlView({
  consoleState,
  accentBtnClass,
  onUpdateConsole,
  onCleanTmpCache,
}: NexusSystemControlViewProps) {
  const [subMode, setSubMode] = useState<'dashboard' | 'webman'>('dashboard');
  const [fanLevel, setFanLevel] = useState<FanLevel>('Auto');
  const [toolNotice, setToolNotice] = useState<string | null>(null);
  const [quotaStats, setQuotaStats] = useState<{ quota: number; usage: number }>({ quota: 0, usage: 0 });
  const [uptimeSec, setUptimeSec] = useState(0);
  const [pollingWebman, setPollingWebman] = useState(false);
  const [webmanReachable, setWebmanReachable] = useState<'untested' | 'connected' | 'unreachable'>('untested');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => setQuotaStats({ quota: est.quota ?? 0, usage: est.usage ?? 0 }))
        .catch(() => {});
    }
    const timer = setInterval(() => {
      setUptimeSec(Math.floor(performance.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fanSpeedPct = consoleState.manualFanPercent;
  const hwThreads = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 1 : 1;
  const devMemGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? (navigator as { deviceMemory?: number }).deviceMemory ?? null
      : null;

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const connInfo =
    typeof navigator !== 'undefined' && 'connection' in navigator
      ? (navigator as { connection?: { effectiveType?: string; downlink?: number } }).connection
      : undefined;

  const quotaPct = quotaStats.quota > 0 ? Math.min(100, Math.round((quotaStats.usage / quotaStats.quota) * 100)) : 0;
  const freeQuota = Math.max(0, quotaStats.quota - quotaStats.usage);

  const uptimeFormatted = `${String(Math.floor(uptimeSec / 3600)).padStart(2, '0')}:${String(
    Math.floor((uptimeSec % 3600) / 60)
  ).padStart(2, '0')}:${String(uptimeSec % 60).padStart(2, '0')}`;

  const pollRealWebman = async () => {
    setPollingWebman(true);
    try {
      const resp = await fetch('/api/ps3/webman', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: consoleState.ps3Ip, path: '/cpursx.ps3' }),
      });
      const data = await resp.json();
      if (resp.ok && data.reachable) {
        setWebmanReachable('connected');
        const bodyText = String(data.preview || '');
        const cpuMatch = bodyText.match(/CPU:\s*(\d+)/i);
        const rsxMatch = bodyText.match(/RSX:\s*(\d+)/i);
        if (cpuMatch || rsxMatch) {
          onUpdateConsole({
            cpuTempC: cpuMatch ? Number(cpuMatch[1]) : consoleState.cpuTempC,
            rsxTempC: rsxMatch ? Number(rsxMatch[1]) : consoleState.rsxTempC,
          });
        }
        setToolNotice(`Synced live telemetry from PS3 (${consoleState.ps3Ip})!`);
      } else {
        setWebmanReachable('unreachable');
        setToolNotice(data.error || `PS3 (${consoleState.ps3Ip}) is unreachable from this host.`);
      }
    } catch {
      setWebmanReachable('unreachable');
      setToolNotice(`Could not reach webMAN MOD at ${consoleState.ps3Ip}.`);
    } finally {
      setPollingWebman(false);
    }
  };

  const handleFanSelect = async (lvl: FanLevel) => {
    setFanLevel(lvl);
    const pct = FAN_LEVEL_MAP[lvl];
    onUpdateConsole({
      fanMode: lvl === 'Auto' ? 'auto-temp' : 'manual',
      manualFanPercent: pct,
    });
    setToolNotice(`Target fan preset set to ${lvl} (${pct}%). Use Poll webMAN or LAN Bridge to dispatch to ${consoleState.ps3Ip}.`);
  };

  const runQuickTool = (name: string) => {
    if (name === 'Clean Cache') {
      onCleanTmpCache();
      setToolNotice('Cleared local cache counters & staged /dev_hdd0/tmp cleanup.');
    } else if (name === 'Restore Defaults') {
      setFanLevel('Auto');
      onUpdateConsole({ fanMode: 'auto-temp', manualFanPercent: 42, targetTempC: 65 });
      setToolNotice('Restored default cooling profile (Auto @ 65°C).');
    } else if (name === 'Poll PS3 Telemetry') {
      void pollRealWebman();
    } else {
      setSubMode('webman');
    }
  };

  return (
    <div className="space-y-3">
      <div className="nexus-panel flex flex-wrap items-center justify-between gap-2 rounded-xl p-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('dashboard')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              subMode === 'dashboard' ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>System &amp; Device Telemetry</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('webman')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              subMode === 'webman' ? 'nexus-nav-active' : 'text-slate-200 hover:bg-cyan-500/15'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 text-amber-300" />
            <span>webMAN MOD Live Bridge &amp; XMB Pad</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-2">
          <span className="font-mono-tabular text-[11px] text-cyan-200">
            Target PS3: {consoleState.ps3Ip}:{consoleState.netsrvPort}
          </span>
          <button
            type="button"
            disabled={pollingWebman}
            onClick={() => void pollRealWebman()}
            className="nexus-btn-blue inline-flex items-center gap-1 rounded px-2.5 py-1 text-[10px] font-bold text-white"
          >
            <RefreshCw className={`h-3 w-3 ${pollingWebman ? 'animate-spin' : ''}`} />
            <span>Poll webMAN</span>
          </button>
        </div>
      </div>

      {toolNotice && (
        <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          {toolNotice}
        </div>
      )}

      {subMode === 'webman' ? (
        <div className="nexus-panel rounded-xl p-4" dir="rtl">
          <ConsoleControlView
            consoleState={consoleState}
            accentBtnClass={accentBtnClass}
            onUpdateConsole={onUpdateConsole}
            onCleanTmpCache={onCleanTmpCache}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {/* Top Row: Real Telemetry Rings + Browser Quota + Fan Control */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <section className="nexus-panel-bright rounded-xl p-3 xl:col-span-8 space-y-3">
              <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-300" />
                  <h2 className="font-display text-sm font-bold text-white">Real Hardware &amp; Console Target</h2>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    webmanReachable === 'connected'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : webmanReachable === 'unreachable'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  webMAN: {webmanReachable === 'connected' ? 'Live Connected' : webmanReachable === 'unreachable' ? 'LAN Unreachable' : 'Target Profile'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-center">
                <CircularGauge
                  label="CELL Target"
                  valueLabel={`${consoleState.cpuTempC}°C`}
                  percent={Math.min(100, Math.round((consoleState.cpuTempC / 85) * 100))}
                  sublabel={`Target ≤ ${consoleState.targetTempC}°C`}
                  strokeColor="#00b4ff"
                />
                <CircularGauge
                  label="Host Cores"
                  valueLabel={`${hwThreads}T`}
                  percent={Math.min(100, hwThreads * 10)}
                  sublabel={devMemGb ? `${devMemGb} GB RAM` : 'Browser Host'}
                  strokeColor="#22c55e"
                />
                <CircularGauge
                  label="RSX Target"
                  valueLabel={`${consoleState.rsxTempC}°C`}
                  percent={Math.min(100, Math.round((consoleState.rsxTempC / 85) * 100))}
                  sublabel={`Fan: ${fanSpeedPct}%`}
                  strokeColor="#f59e0b"
                />

                {/* Real Browser Storage Quota Box */}
                <div className="rounded-xl border border-cyan-500/35 bg-[#030b22]/85 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <HardDrive className="h-4 w-4 text-cyan-300" />
                    <span>App Storage Quota</span>
                  </div>
                  <div className="space-y-0.5 text-[11px] font-mono-tabular">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Quota</span>
                      <span className="font-bold text-white">: {formatBytes(quotaStats.quota)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Used</span>
                      <span className="font-bold text-white">: {formatBytes(quotaStats.usage)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Free</span>
                      <span className="font-bold text-emerald-300">: {formatBytes(freeQuota)}</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-cyan-500/30">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                      style={{ width: `${Math.max(2, quotaPct)}%` }}
                    />
                  </div>
                  <div className="text-center font-mono-tabular text-xs font-extrabold text-cyan-300">{quotaPct}% Used</div>
                </div>
              </div>
            </section>

            {/* Fan Control */}
            <section className="nexus-panel-bright rounded-xl p-3 xl:col-span-4 space-y-2.5">
              <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                <Fan className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-bold text-white">PS3 Fan Profile</h2>
              </div>

              <div className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-5 space-y-1.5">
                  {(['Auto', 'Low', 'Medium', 'High', 'Max'] as FanLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => void handleFanSelect(lvl)}
                      className={`flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-bold transition-all ${
                        fanLevel === lvl
                          ? 'nexus-nav-active'
                          : 'border border-cyan-500/30 bg-[#051434] text-slate-200 hover:border-cyan-400'
                      }`}
                    >
                      {fanLevel === lvl && <span>✔</span>}
                      <span>{lvl}</span>
                    </button>
                  ))}
                </div>

                <div className="col-span-7 flex flex-col items-center justify-center text-center">
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-cyan-400/70 bg-[#03102b] shadow-[0_0_24px_rgba(0,180,255,0.45)]">
                    <svg viewBox="0 0 64 64" className="nexus-fan-spin h-16 w-16 text-cyan-300">
                      <circle cx="32" cy="32" r="5" fill="currentColor" />
                      <path
                        fill="currentColor"
                        opacity="0.85"
                        d="M32 6c5 0 9 7 7 15-1 3-3 5-5 6 4-1 10-1 14 4 4 4 1 11-6 12-4 1-7-1-9-3 1 4 3 10-1 15-4 4-11 2-13-5-1-4 1-7 3-9-4 1-10 2-15-2-4-4-2-11 5-13 4-1 7 1 9 3-1-4-2-10 2-15 3-3 6-8 9-8z"
                      />
                    </svg>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-300">Configured Speed</div>
                  <div className="font-mono-tabular text-xl font-extrabold text-emerald-400">{fanSpeedPct}%</div>
                </div>
              </div>
            </section>
          </div>

          {/* Middle Row: Real Status Cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            <div className="nexus-panel rounded-xl p-3 xl:col-span-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Cpu className="h-4 w-4 text-cyan-300" />
                <span>Console Bridge Config</span>
              </div>
              <div className="space-y-1 font-mono-tabular">
                <div className="flex justify-between">
                  <span className="text-slate-300">Firmware Profile</span>
                  <span className="font-bold text-cyan-200">{consoleState.firmwareMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Cobra Payload</span>
                  <span className="font-bold text-emerald-300">{consoleState.cobraEnabled ? 'Enabled' : 'Disabled'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">ps3netsrv Port</span>
                  <span className="font-bold text-white">{consoleState.netsrvPort}</span>
                </div>
              </div>
            </div>

            <div className="nexus-panel rounded-xl p-3 xl:col-span-3 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Thermometer className="h-4 w-4 text-rose-400" />
                <span>Thermal Thresholds</span>
              </div>
              <div className="space-y-1 font-mono-tabular">
                <div className="flex justify-between">
                  <span className="text-slate-300">CELL Temp</span>
                  <span className="font-bold text-cyan-300">{consoleState.cpuTempC}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">RSX Temp</span>
                  <span className="font-bold text-amber-300">{consoleState.rsxTempC}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Auto Target</span>
                  <span className="font-bold text-emerald-300">{consoleState.targetTempC}°C</span>
                </div>
              </div>
            </div>

            <div className="nexus-panel rounded-xl p-3 xl:col-span-2 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Wifi className="h-4 w-4 text-cyan-300" />
                <span>Network Status</span>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-300">Status</span>
                  <span className={`font-bold ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Link</span>
                  <span className="font-semibold text-white">{connInfo?.effectiveType?.toUpperCase() || 'HTTP'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Downlink</span>
                  <span className="font-mono-tabular font-bold text-cyan-300">
                    {connInfo?.downlink ? `${connInfo.downlink} Mbps` : 'Measure in Net'}
                  </span>
                </div>
              </div>
            </div>

            <div className="nexus-panel rounded-xl p-3 xl:col-span-3 space-y-1 text-xs">
              <div className="flex items-center gap-2 font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Info className="h-4 w-4 text-cyan-300" />
                <span>Session Info</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] font-mono-tabular">
                <span className="text-slate-300">Host Cores :</span>
                <span className="font-bold text-cyan-200">{hwThreads} Logical</span>
                <span className="text-slate-300">PS3 IP :</span>
                <span className="font-bold text-white">{consoleState.ps3Ip}</span>
                <span className="text-slate-300">Session Up :</span>
                <span className="text-white">{uptimeFormatted}</span>
                <span className="text-slate-300">Tmp Cache :</span>
                <span className="font-bold text-emerald-400">{consoleState.tmpCacheMb} MB</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: Real Quick Tools */}
          <section className="nexus-panel rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Real System Actions</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {[
                { label: 'Poll PS3 Telemetry', icon: RefreshCw },
                { label: 'Clean Cache', icon: Trash2 },
                { label: 'webMAN Bridge', icon: Wrench },
                { label: 'Mount ISO/PKG', icon: Gamepad2 },
                { label: 'Storage Check', icon: Database },
                { label: 'Restore Defaults', icon: RotateCcw },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => runQuickTool(t.label)}
                    className="nexus-nav-item flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-center text-xs font-bold text-white"
                  >
                    <Icon className="h-5 w-5 text-cyan-300" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
