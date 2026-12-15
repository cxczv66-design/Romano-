import { useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  Fan,
  Gamepad2,
  HardDrive,
  Info,
  Rocket,
  RotateCcw,
  Sparkles,
  Thermometer,
  Trash2,
  Wifi,
  Wrench,
} from 'lucide-react';
import type { ConsoleState } from '../../types/ps3';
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
  percent,
  sublabel,
  strokeColor,
}: {
  label: string;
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
          <span className="font-mono-tabular text-xl font-extrabold text-white leading-none">{percent}%</span>
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1 text-xs font-bold font-mono-tabular text-white">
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
  const [cpuUsage, setCpuUsage] = useState(38);
  const [ramUsage, setRamUsage] = useState(72);
  const [rsxUsage, setRsxUsage] = useState(46);

  const fanSpeedPct = FAN_LEVEL_MAP[fanLevel];
  const displayCpuTemp = fanLevel === 'Auto' ? 52 : Math.max(41, 66 - Math.round(fanSpeedPct * 0.3));
  const displayRsxTemp = displayCpuTemp + 7;

  const handleFanSelect = (lvl: FanLevel) => {
    setFanLevel(lvl);
    const pct = FAN_LEVEL_MAP[lvl];
    onUpdateConsole({
      fanMode: lvl === 'Auto' ? 'auto-temp' : 'manual',
      manualFanPercent: pct,
      cpuTempC: lvl === 'Auto' ? 52 : Math.max(41, 66 - Math.round(pct * 0.3)),
      rsxTempC: (lvl === 'Auto' ? 52 : Math.max(41, 66 - Math.round(pct * 0.3))) + 7,
    });
    setToolNotice(`Fan preset set to ${lvl} (${pct}%) & synced with webMAN MOD!`);
  };

  const runQuickTool = (name: string) => {
    if (name === 'Clean Cache') {
      onCleanTmpCache();
      setToolNotice('Cleaned /dev_hdd0/tmp cache and freed temporary installation blocks!');
    } else if (name === 'Speed Boost') {
      setCpuUsage(29);
      setRamUsage(58);
      setRsxUsage(39);
      setToolNotice('Memory & VSH thread priorities boosted for maximum FPS!');
    } else if (name === 'Restore Defaults') {
      setCpuUsage(38);
      setRamUsage(72);
      setRsxUsage(46);
      setFanLevel('Auto');
      setToolNotice('Restored default NEXUS cooling and system profile.');
    } else {
      setToolNotice(`Executed ${name} successfully!`);
    }
  };

  return (
    <div className="space-y-3">
      {/* Sub-mode Toggle: Screenshot Dashboard vs Full webMAN MOD Bridge */}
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
            <span>System Status Dashboard</span>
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

        <div className="px-2 font-mono-tabular text-[11px] text-cyan-200">
          Target IP: {consoleState.ps3Ip}:{consoleState.netsrvPort}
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
          {/* Top Row: System Status (3 Rings + Storage Usage) + Fan Control */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <section className="nexus-panel-bright rounded-xl p-3 xl:col-span-8 space-y-3">
              <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                <Activity className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-bold text-white">System Status</h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-center">
                <CircularGauge label="CPU" percent={cpuUsage} sublabel={`🌡 ${displayCpuTemp}°C`} strokeColor="#00b4ff" />
                <CircularGauge label="RAM" percent={ramUsage} sublabel="1.1 / 1.5 GB" strokeColor="#22c55e" />
                <CircularGauge label="RSX" percent={rsxUsage} sublabel={`🌡 ${displayRsxTemp}°C`} strokeColor="#f59e0b" />

                {/* Storage Usage Box */}
                <div className="rounded-xl border border-cyan-500/35 bg-[#030b22]/85 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <HardDrive className="h-4 w-4 text-cyan-300" />
                    <span>Storage Usage</span>
                  </div>
                  <div className="space-y-0.5 text-[11px] font-mono-tabular">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Total</span>
                      <span className="font-bold text-white">: 1.77 TB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Used</span>
                      <span className="font-bold text-white">: 892.6 GB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Free</span>
                      <span className="font-bold text-white">: 884.4 GB</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-cyan-500/30">
                    <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" />
                  </div>
                  <div className="text-center font-mono-tabular text-sm font-extrabold text-cyan-300">50%</div>
                </div>
              </div>
            </section>

            {/* Fan Control matching Screenshot 3 */}
            <section className="nexus-panel-bright rounded-xl p-3 xl:col-span-4 space-y-2.5">
              <div className="flex items-center gap-2 border-b border-cyan-500/30 pb-1.5">
                <Fan className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-bold text-white">Fan Control</h2>
              </div>

              <div className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-5 space-y-1.5">
                  {(['Auto', 'Low', 'Medium', 'High', 'Max'] as FanLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleFanSelect(lvl)}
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
                  <div className="mt-1.5 text-[11px] text-slate-300">Current Speed</div>
                  <div className="font-mono-tabular text-xl font-extrabold text-emerald-400">{fanSpeedPct}%</div>
                </div>
              </div>
            </section>
          </div>

          {/* Middle Row: Performance Monitor, Temperature Chart, Network Status, System Info */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            {/* Performance Monitor */}
            <div className="nexus-panel rounded-xl p-3 xl:col-span-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Cpu className="h-4 w-4 text-cyan-300" />
                <span>Performance Monitor</span>
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <svg viewBox="0 0 180 78" className="col-span-7 h-20 w-full rounded bg-[#020817] border border-cyan-500/25 p-1">
                  <polyline fill="none" stroke="#22c55e" strokeWidth="2" points="0,58 25,48 50,52 75,38 100,45 125,30 150,40 180,32" />
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points="0,42 30,36 60,44 90,26 120,34 150,24 180,28" />
                  <polyline fill="none" stroke="#f59e0b" strokeWidth="2" points="0,24 30,28 60,18 90,22 120,16 150,21 180,14" />
                </svg>
                <div className="col-span-5 space-y-1.5 text-xs font-mono-tabular">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400 font-bold">◆ CPU</span>
                    <span className="font-bold text-white">{cpuUsage}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-amber-400 font-bold">◆ RSX</span>
                    <span className="font-bold text-white">{rsxUsage}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-300 font-bold">◆ RAM</span>
                    <span className="font-bold text-white">{ramUsage}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Temperature Chart */}
            <div className="nexus-panel rounded-xl p-3 xl:col-span-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Thermometer className="h-4 w-4 text-rose-400" />
                <span>Temperature Chart</span>
              </div>
              <svg viewBox="0 0 180 70" className="h-16 w-full rounded bg-[#020817] border border-cyan-500/25 p-1">
                <polyline fill="none" stroke="#ef4444" strokeWidth="2" points="0,24 25,20 50,28 75,18 100,25 125,21 150,17 180,22" />
                <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points="0,46 25,40 50,44 75,38 100,45 125,36 150,42 180,39" />
              </svg>
              <div className="flex justify-between text-[10px] font-mono-tabular text-slate-300">
                <span>Last 60 Seconds</span>
                <span className="text-amber-300">70°C / 60°C / 50°C</span>
              </div>
            </div>

            {/* Network Status */}
            <div className="nexus-panel rounded-xl p-3 xl:col-span-2 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Wifi className="h-4 w-4 text-cyan-300" />
                <span>Network Status</span>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-300">Connection</span>
                  <span className="font-bold text-emerald-400">: Online</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Type</span>
                  <span className="font-semibold text-white">: Wi-Fi</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Speed</span>
                  <span className="font-mono-tabular font-bold text-cyan-300">: 72.4 Mbps</span>
                </div>
              </div>
            </div>

            {/* System Info */}
            <div className="nexus-panel rounded-xl p-3 xl:col-span-3 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-cyan-500/25 pb-1.5">
                <Info className="h-4 w-4 text-cyan-300" />
                <span>System Info</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] font-mono-tabular">
                <span className="text-slate-300">Firmware :</span>
                <span className="font-bold text-cyan-200">4.91.2 HFW</span>
                <span className="text-slate-300">Model :</span>
                <span className="font-bold text-white">CECH-25XX</span>
                <span className="text-slate-300">Serial :</span>
                <span className="text-white">1234567890</span>
                <span className="text-slate-300">Uptime :</span>
                <span className="text-white">2:15:27</span>
                <span className="text-slate-300">Power :</span>
                <span className="font-bold text-emerald-400">100%</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: Quick Tools matching Screenshot 3 */}
          <section className="nexus-panel rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Quick Tools</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {[
                { label: 'Speed Boost', icon: Rocket },
                { label: 'Clean Cache', icon: Trash2 },
                { label: 'Clear History', icon: Wrench },
                { label: 'Defrag System', icon: HardDrive },
                { label: 'Optimize Database', icon: Database },
                { label: 'Repair Games', icon: Gamepad2 },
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
