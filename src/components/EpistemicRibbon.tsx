import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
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

/**
 * Progressive-disclosure context ribbon:
 * - Hidden by default on a clean fresh session so the user isn't overwhelmed by two dense headers!
 * - Appears smoothly when:
 *   1) User opens the Time Machine ("Dec 2026" button) or is on Epistemic History
 *   2) User has rewound epistemic time, activated interventions, knocked out evidence, or perturbed mechanisms
 */
export const EpistemicRibbon: React.FC = () => {
  const {
    activeTab,
    timeMachineOpen,
    setTimeMachineOpen,
    epistemicQuarter,
    setEpistemicQuarter,
    compareQuarter,
    setCompareQuarter,
    isReplaying,
    toggleReplay,
    inspectorOpen,
    hasActiveInterventions,
    activeInterventionCount,
    resetInterventions,
    reweightedCount,
    knockedOutCount,
    resetEvidenceWeights,
    hasMechanismPerturbations,
    resetMechanisms,
    customModelWeights,
    setCustomModelWeights,
  } = useMeridian();

  const isHistoricalMode = epistemicQuarter < 2026.94;
  // Never auto-open based on activeTab so scrolling into Chapter 5 never causes layout jump
  const showTimeScrubber = timeMachineOpen || isHistoricalMode || isReplaying;
  const hasAnyModification =
    hasActiveInterventions ||
    reweightedCount > 0 ||
    hasMechanismPerturbations ||
    customModelWeights !== null ||
    compareQuarter !== null;

  if (!showTimeScrubber && !hasAnyModification) {
    return null;
  }

  const currentIdx = Math.max(
    0,
    EPISTEMIC_MILESTONES.findIndex((m) => Math.abs(m.quarter - epistemicQuarter) < 0.02)
  );
  const activeMilestone =
    EPISTEMIC_MILESTONES[currentIdx] ?? EPISTEMIC_MILESTONES[EPISTEMIC_MILESTONES.length - 1];

  const stepMilestone = (dir: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(EPISTEMIC_MILESTONES.length - 1, currentIdx + dir));
    setEpistemicQuarter(EPISTEMIC_MILESTONES[nextIdx].quarter);
  };

  return (
    <div
      className={`border-b transition-colors ${
        isHistoricalMode
          ? 'border-[#B86B11]/35 bg-[#FDF7EC]'
          : hasActiveInterventions
            ? 'border-[#0D7A6F]/25 bg-[#F1F8F7]'
            : 'border-[#E2DFD7] bg-[#F5F3EE]'
      }`}
    >
      <div
        className={`mx-auto max-w-[1440px] space-y-2 px-4 py-2 transition-all duration-200 ${
          inspectorOpen ? 'lg:pr-[456px]' : ''
        }`}
      >
        {/* Active Modifications Bar (only when user has changed scenarios/evidence/params) */}
        {hasAnyModification && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-sci text-[10px] font-semibold uppercase tracking-wider text-[#7B8190]">
                Active Sandbox Changes:
              </span>

              {hasActiveInterventions && (
                <button
                  onClick={resetInterventions}
                  className="inline-flex items-center gap-1 rounded-full border border-[#0D7A6F]/35 bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#0D7A6F] hover:bg-[#0D7A6F]/10"
                  title="Clear active policy interventions"
                >
                  <FlaskConical className="h-3 w-3" />
                  <span>
                    {activeInterventionCount} {activeInterventionCount === 1 ? 'Policy' : 'Policies'} Active
                  </span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}

              {reweightedCount > 0 && (
                <button
                  onClick={resetEvidenceWeights}
                  className="inline-flex items-center gap-1 rounded-full border border-[#B86B11]/35 bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#8E5108] hover:bg-[#B86B11]/10"
                  title="Restore all excluded or reweighted evidence"
                >
                  <span>
                    {knockedOutCount > 0
                      ? `${knockedOutCount} Study Excluded`
                      : `${reweightedCount} Evidence Reweighted`}
                  </span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}

              {(hasMechanismPerturbations || customModelWeights !== null) && (
                <button
                  onClick={() => {
                    resetMechanisms();
                    setCustomModelWeights(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1B4D89]/35 bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#1B4D89] hover:bg-[#1B4D89]/10"
                  title="Reset custom mechanism or model weights"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>Custom Parameters</span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}

              {compareQuarter !== null && (
                <button
                  onClick={() => setCompareQuarter(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#B86B11]/35 bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#8E5108] hover:bg-[#B86B11]/10"
                >
                  <Layers className="h-3 w-3" />
                  <span>Comparing vs {formatQuarterLabel(compareQuarter)}</span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}
            </div>

            <button
              onClick={() => {
                resetInterventions();
                resetEvidenceWeights();
                resetMechanisms();
                setCustomModelWeights(null);
                setCompareQuarter(null);
                setEpistemicQuarter(2026.95);
              }}
              className="inline-flex items-center gap-1 font-mono-sci text-[10.5px] font-medium text-[#525866] hover:text-[#16181D]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset All</span>
            </button>
          </div>
        )}

        {/* Expandable Epistemic Time Machine Scrubber */}
        {showTimeScrubber && (
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <div className="flex min-w-[260px] flex-1 items-center gap-3">
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleReplay}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                    isReplaying
                      ? 'border-[#1B4D89] bg-[#1B4D89] text-white'
                      : 'border-[#D5D0C5] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/60 hover:text-[#1B4D89]'
                  }`}
                  title={isReplaying ? 'Pause replay' : 'Replay belief evolution (2023–2026)'}
                >
                  {isReplaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="ml-0.5 h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={() => stepMilestone(-1)}
                  disabled={currentIdx <= 0}
                  className="flex h-7 w-6 items-center justify-center rounded border border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:text-[#16181D] disabled:opacity-35"
                  title="Previous milestone"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => stepMilestone(1)}
                  disabled={currentIdx >= EPISTEMIC_MILESTONES.length - 1}
                  className="flex h-7 w-6 items-center justify-center rounded border border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:text-[#16181D] disabled:opacity-35"
                  title="Next milestone"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex min-w-[180px] flex-1 flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <div className="flex items-center gap-1.5">
                    <Clock
                      className={`h-3.5 w-3.5 ${
                        isHistoricalMode ? 'text-[#B86B11]' : 'text-[#1B4D89]'
                      }`}
                    />
                    <span className="font-medium text-[#525866]">Knowledge as of</span>
                    <span
                      className={`rounded px-1.5 py-0.2 font-mono-sci text-[11px] font-semibold ${
                        isHistoricalMode
                          ? 'bg-[#B86B11]/15 text-[#8E5108]'
                          : 'bg-[#1B4D89]/12 text-[#1B4D89]'
                      }`}
                    >
                      {formatQuarterLabel(epistemicQuarter)}
                    </span>
                    <span className="hidden truncate text-[#525866] md:inline">
                      — {activeMilestone.headlineEvent}
                    </span>
                  </div>
                  {isHistoricalMode && (
                    <button
                      onClick={() => setEpistemicQuarter(2026.95)}
                      className="shrink-0 font-mono-sci text-[10.5px] font-semibold text-[#1B4D89] hover:underline"
                    >
                      Back to Present
                    </button>
                  )}
                </div>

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
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-[11px]">
                <Layers className="h-3.5 w-3.5 text-[#7B8190]" />
                <span className="text-[#7B8190]">Compare past:</span>
                <select
                  value={compareQuarter === null ? '' : String(compareQuarter)}
                  onChange={(e) =>
                    setCompareQuarter(e.target.value === '' ? null : Number(e.target.value))
                  }
                  className="rounded border border-[#DCD8CE] bg-[#FFFFFF] px-2 py-0.5 font-mono-sci text-[10.5px] text-[#16181D] focus:border-[#1B4D89] focus:outline-none"
                >
                  {COMPARE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.quarter === null ? '' : String(opt.quarter)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {!isHistoricalMode && (
                <button
                  onClick={() => setTimeMachineOpen(false)}
                  className="rounded p-1 text-[#7B8190] hover:bg-[#E7E3DA] hover:text-[#16181D]"
                  title="Hide time scrubber"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
