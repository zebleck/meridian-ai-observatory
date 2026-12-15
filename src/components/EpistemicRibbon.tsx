import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Pause,
  Play,
} from 'lucide-react';
import { EPISTEMIC_MILESTONES } from '../engine/data';
import { formatQuarterLabel } from '../engine/simulation';
import { useMeridian } from '../state/MeridianContext';

const COMPARE_OPTIONS: Array<{ label: string; quarter: number | null }> = [
  { label: 'Off', quarter: null },
  { label: '2024 Q4 (o1)', quarter: 2024.75 },
  { label: '2025 Q4 (Kernels)', quarter: 2025.95 },
  { label: '2026 Q3 (24h Peak)', quarter: 2026.65 },
];

export const EpistemicRibbon: React.FC = () => {
  const {
    epistemicQuarter,
    setEpistemicQuarter,
    compareQuarter,
    setCompareQuarter,
    isReplaying,
    toggleReplay,
    baselineResult,
    activeResult,
    hasActiveInterventions,
    setActiveTab,
    setSelectedObservable,
    inspectNodeEvidence,
    inspectorOpen,
  } = useMeridian();

  const currentIdx = Math.max(
    0,
    EPISTEMIC_MILESTONES.findIndex((m) => Math.abs(m.quarter - epistemicQuarter) < 0.02)
  );
  const activeMilestone =
    EPISTEMIC_MILESTONES[currentIdx] ?? EPISTEMIC_MILESTONES[EPISTEMIC_MILESTONES.length - 1];
  const isHistoricalMode = epistemicQuarter < 2026.94;

  const stepMilestone = (dir: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(EPISTEMIC_MILESTONES.length - 1, currentIdx + dir));
    setEpistemicQuarter(EPISTEMIC_MILESTONES[nextIdx].quarter);
  };

  // Live deltas between counterfactual and baseline
  const p30Active = activeResult.probRsiBy2030.p50 * 100;
  const p30Base = baselineResult.probRsiBy2030.p50 * 100;
  const p30Delta = p30Active - p30Base;

  const ctrlActive = activeResult.controlMargin2029;
  const ctrlBase = baselineResult.controlMargin2029;
  const ctrlDelta = ctrlActive - ctrlBase;

  const rEffCur = activeResult.currentREff.p50;
  const regimeLabel =
    rEffCur >= 1.0
      ? 'Supercritical RSI'
      : rEffCur >= 0.75
        ? 'Near-Critical'
        : rEffCur >= 0.45
          ? 'Subcritical Assisted'
          : 'Human-Led Scaling';

  const regimeColor =
    rEffCur >= 1.0
      ? 'text-[#C23B2B]'
      : rEffCur >= 0.75
        ? 'text-[#B86B11]'
        : 'text-[#1B4D89]';

  return (
    <div
      className={`border-b transition-colors ${
        isHistoricalMode
          ? 'border-[#B86B11]/35 bg-[#FDF7EC]'
          : 'border-[#E2DFD7] bg-[#F5F3EE]'
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 transition-all duration-200 ${
          inspectorOpen ? 'lg:pr-[456px]' : ''
        }`}
      >
        {/* Left: Epistemic Time Machine ("Belief Replay") */}
        <div className="flex min-w-[300px] flex-1 items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={toggleReplay}
              className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                isReplaying
                  ? 'border-[#1B4D89] bg-[#1B4D89] text-white'
                  : 'border-[#D5D0C5] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/60 hover:text-[#1B4D89]'
              }`}
              title={isReplaying ? 'Pause belief replay' : 'Replay how consensus evolved (2023 Q4 → 2026 Q4)'}
            >
              {isReplaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
            </button>
            <button
              onClick={() => stepMilestone(-1)}
              disabled={currentIdx <= 0}
              className="flex h-7 w-6 items-center justify-center rounded border border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:text-[#16181D] disabled:opacity-35"
              title="Previous epistemic milestone"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => stepMilestone(1)}
              disabled={currentIdx >= EPISTEMIC_MILESTONES.length - 1}
              className="flex h-7 w-6 items-center justify-center rounded border border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:text-[#16181D] disabled:opacity-35"
              title="Next epistemic milestone"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex min-w-[200px] flex-1 flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                <Clock className={`h-3 w-3 ${isHistoricalMode ? 'text-[#B86B11]' : 'text-[#1B4D89]'}`} />
                <span className="font-mono-sci font-semibold uppercase tracking-wider text-[#525866]">
                  Epistemic State:
                </span>
                <span
                  className={`rounded px-1.5 py-0.2 font-mono-sci text-[11px] font-semibold ${
                    isHistoricalMode
                      ? 'bg-[#B86B11]/15 text-[#8E5108]'
                      : 'bg-[#1B4D89]/12 text-[#1B4D89]'
                  }`}
                >
                  {formatQuarterLabel(epistemicQuarter)}
                </span>
                <span className="hidden truncate text-[11px] text-[#525866] xl:inline">
                  — {activeMilestone.headlineEvent}
                </span>
              </div>
              {isHistoricalMode && (
                <button
                  onClick={() => setEpistemicQuarter(2026.95)}
                  className="font-mono-sci text-[10.5px] font-medium text-[#1B4D89] underline-offset-2 hover:underline"
                >
                  Return to Live
                </button>
              )}
            </div>

            {/* Clickable milestone dots + continuous track */}
            <div className="relative flex h-4 items-center">
              <div className="h-[2px] w-full rounded bg-[#D5D0C5]" />
              <div
                className={`absolute left-0 h-[2px] rounded transition-all duration-300 ${
                  isHistoricalMode ? 'bg-[#B86B11]' : 'bg-[#1B4D89]'
                }`}
                style={{
                  width: `${(currentIdx / (EPISTEMIC_MILESTONES.length - 1)) * 100}%`,
                }}
              />
              {EPISTEMIC_MILESTONES.map((ms, idx) => {
                const pct = (idx / (EPISTEMIC_MILESTONES.length - 1)) * 100;
                const isSelected = idx === currentIdx;
                const isPast = idx < currentIdx;
                return (
                  <button
                    key={ms.quarter}
                    onClick={() => setEpistemicQuarter(ms.quarter)}
                    style={{ left: `${pct}%` }}
                    className="group absolute -translate-x-1/2 p-1 focus:outline-none"
                    title={`${ms.label}: ${ms.headlineEvent}`}
                  >
                    <span
                      className={`block rounded-full transition-all ${
                        isSelected
                          ? `h-3 w-3 ring-2 ring-white ${
                              isHistoricalMode ? 'bg-[#B86B11]' : 'bg-[#1B4D89]'
                            }`
                          : isPast
                            ? 'h-2 w-2 bg-[#1B4D89]/55 group-hover:scale-125 group-hover:bg-[#1B4D89]'
                            : 'h-2 w-2 bg-[#C8C2B5] group-hover:scale-125 group-hover:bg-[#525866]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ghost Snapshot Overlay Picker */}
          <div className="hidden items-center gap-1.5 border-l border-[#DCD8CE] pl-3 2xl:flex">
            <Layers className="h-3.5 w-3.5 text-[#7B8190]" />
            <span className="text-[10.5px] font-medium text-[#7B8190]">Ghost:</span>
            <select
              value={compareQuarter === null ? '' : String(compareQuarter)}
              onChange={(e) =>
                setCompareQuarter(e.target.value === '' ? null : Number(e.target.value))
              }
              className="rounded border border-[#DCD8CE] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-sci text-[10.5px] text-[#16181D] focus:border-[#1B4D89] focus:outline-none"
            >
              {COMPARE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.quarter === null ? '' : String(opt.quarter)}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: 4 Coupled Live Telemetry Readouts */}
        <div className="flex flex-wrap items-center divide-x divide-[#DCD8CE] rounded-md border border-[#E2DFD7] bg-[#FFFFFF]/90 px-1 py-0.5 shadow-[0_1px_2px_rgba(22,24,29,0.03)]">
          {/* 1. Current R_eff */}
          <button
            onClick={() => {
              setSelectedObservable('rEff');
              inspectNodeEvidence('rsi_gain');
            }}
            className="flex items-baseline gap-2 px-3 py-0.5 text-left transition-colors hover:bg-[#F5F3EE]"
            title="Current estimated Recursive Loop Gain R_eff (click to inspect supporting evidence)"
          >
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#7B8190]">
              R_eff
            </span>
            <span className={`font-mono-sci text-[14px] font-semibold ${regimeColor}`}>
              {rEffCur.toFixed(2)}
            </span>
            <span className="hidden font-mono-sci text-[10px] text-[#7B8190] sm:inline">
              [{activeResult.currentREff.p10.toFixed(2)}–{activeResult.currentREff.p90.toFixed(2)}]
            </span>
            <span className={`hidden text-[10px] font-medium xl:inline ${regimeColor}`}>
              {regimeLabel}
            </span>
          </button>

          {/* 2. P(RSI <= 2030) */}
          <button
            onClick={() => {
              setSelectedObservable('rEff');
              setActiveTab('disagreement');
            }}
            className="flex items-baseline gap-1.5 px-3 py-0.5 text-left transition-colors hover:bg-[#F5F3EE]"
            title="Bayesian ensemble probability that R_eff reaches ≥ 1.0 by 2030 (click to inspect model disagreement)"
          >
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#7B8190]">
              P(RSI≤2030)
            </span>
            <span className="font-mono-sci text-[14px] font-semibold text-[#16181D]">
              {p30Active.toFixed(0)}%
            </span>
            {hasActiveInterventions && Math.abs(p30Delta) >= 0.4 ? (
              <span className="rounded bg-[#0D7A6F]/12 px-1 font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                {p30Delta > 0 ? `+${p30Delta.toFixed(0)}` : p30Delta.toFixed(0)}pp
              </span>
            ) : (
              <span className="hidden font-mono-sci text-[10px] text-[#7B8190] md:inline">
                ({(activeResult.probRsiBy2030.p10 * 100).toFixed(0)}–
                {(activeResult.probRsiBy2030.p90 * 100).toFixed(0)}%)
              </span>
            )}
          </button>

          {/* 3. Capability Doubling Time 2029 */}
          <button
            onClick={() => {
              setSelectedObservable('capabilityIndex');
              setActiveTab('observatory');
            }}
            className="hidden items-baseline gap-1.5 px-3 py-0.5 text-left transition-colors hover:bg-[#F5F3EE] md:flex"
            title="Projected capability doubling time in 2029 (months)"
          >
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#7B8190]">
              τ_cap 2029
            </span>
            <span className="font-mono-sci text-[13.5px] font-semibold text-[#16181D]">
              {activeResult.capDoublingMonths2029.toFixed(1)} mo
            </span>
          </button>

          {/* 4. Control Margin 2029 */}
          <button
            onClick={() => {
              setSelectedObservable('controlMargin');
              setActiveTab('interventions');
            }}
            className="flex items-baseline gap-1.5 px-3 py-0.5 text-left transition-colors hover:bg-[#F5F3EE]"
            title="Epistemic Control Margin Δ_ctrl = log2(τ_cap / τ_verify) in 2029. Negative = Oversight Deficit."
          >
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#7B8190]">
              Δ_ctrl 2029
            </span>
            <span
              className={`font-mono-sci text-[14px] font-semibold ${
                ctrlActive < -0.15
                  ? 'text-[#C23B2B]'
                  : ctrlActive > 0.1
                    ? 'text-[#0D7A6F]'
                    : 'text-[#B86B11]'
              }`}
            >
              {ctrlActive >= 0 ? `+${ctrlActive.toFixed(2)}` : ctrlActive.toFixed(2)}
            </span>
            {hasActiveInterventions && Math.abs(ctrlDelta) >= 0.04 && (
              <span className="rounded bg-[#0D7A6F]/12 px-1 font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                {ctrlDelta > 0 ? `+${ctrlDelta.toFixed(2)}` : ctrlDelta.toFixed(2)}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
