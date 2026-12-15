import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  GitBranch,
  RotateCcw,
  Sigma,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { CAUSAL_NODES, EVIDENCE_ITEMS, FEEDBACK_LOOPS } from '../engine/data';
import { FeedbackLoopId } from '../engine/types';
import { useMeridian } from '../state/MeridianContext';
import { CausalMechanismGraph } from '../viz/CausalMechanismGraph';

export const MechanismsView: React.FC = () => {
  const {
    baselineResult,
    activeResult,
    hasActiveInterventions,
    selectedNodeId,
    setSelectedNodeId,
    mechanisms,
    updateMechanisms,
    resetMechanisms,
    hasMechanismPerturbations,
    inspectNodeEvidence,
    epistemicQuarter,
    technicalMode,
    setTechnicalMode,
  } = useMeridian();

  const [pinnedLoop, setPinnedLoop] = useState<FeedbackLoopId | null>(null);
  const [hoveredLoop, setHoveredLoop] = useState<FeedbackLoopId | null>(null);
  const activeLoopId = hoveredLoop ?? pinnedLoop;

  const selectedNode = useMemo(
    () => CAUSAL_NODES.find((n) => n.id === selectedNodeId) ?? CAUSAL_NODES[6],
    [selectedNodeId]
  );

  const nodeEvidenceCount = useMemo(
    () =>
      EVIDENCE_ITEMS.filter(
        (ev) => ev.quarter <= epistemicQuarter + 1e-6 && ev.nodes.includes(selectedNode.id)
      ).length,
    [selectedNode.id, epistemicQuarter]
  );

  const amdahlCurve = useMemo(() => {
    const alphaEff = Math.max(0.45, Math.min(0.95, 0.72 + mechanisms.alphaDelta));
    const verFric = Math.max(0.03, Math.min(0.48, 0.16 + mechanisms.verificationFrictionDelta));
    const maxAsymptote = 1 / ((1 - alphaEff) * (1 + verFric));
    const pts: Array<{ labor: number; mult: number }> = [];
    for (let i = 0; i <= 24; i++) {
      const labor = Math.pow(10, (i / 24) * 2) - 1;
      const mult = 1 / ((1 - alphaEff) * (1 + verFric) + alphaEff / (1 + labor));
      pts.push({ labor, mult });
    }
    return { pts, alphaEff, verFric, maxAsymptote };
  }, [mechanisms.alphaDelta, mechanisms.verificationFrictionDelta]);

  const idx2030 = activeResult.ensembleMedian.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const pt30 = activeResult.ensembleMedian[idx2030] ?? activeResult.ensembleMedian[35];

  return (
    <div className="space-y-5">
      {/* Header + 6 Interactive Loop Cards */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#1B4D89]">
              <GitBranch className="h-3.5 w-3.5" />
              <span>
                {technicalMode
                  ? 'Causal Feedback Architecture & Live ODE Dissector'
                  : 'How It Works · Cause-and-Effect Map'}
              </span>
            </div>
            <h1 className="mt-1 font-serif-editorial text-[22px] font-medium text-[#16181D]">
              Why AI Could Snowball — and What Real-World Limits Push Back
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#525866]">
              Click any box to see how it works and which studies support it. Hover or click any of the 6 feedback loops below to trace its path, or adjust the sliders on the right to test tipping points.
            </p>
          </div>
          {hasMechanismPerturbations && (
            <button
              onClick={resetMechanisms}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B4D89]/35 bg-[#1B4D89]/10 px-3 py-1.5 font-mono-sci text-[11px] font-semibold text-[#1B4D89] hover:bg-[#1B4D89]/18"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Sliders</span>
            </button>
          )}
        </div>

        {/* 6 Feedback Loop Chips */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {FEEDBACK_LOOPS.map((loop) => {
            const isPinned = pinnedLoop === loop.id;
            const isActive = activeLoopId === loop.id;
            return (
              <button
                key={loop.id}
                onMouseEnter={() => setHoveredLoop(loop.id)}
                onMouseLeave={() => setHoveredLoop(null)}
                onClick={() => setPinnedLoop(isPinned ? null : loop.id)}
                className={`rounded-lg border p-2 text-left transition-all ${
                  isPinned
                    ? 'border-[#16181D] bg-[#FAF9F6] ring-1 ring-[#16181D]'
                    : isActive
                      ? 'border-[#1B4D89]/50 bg-[#FAF9F6]'
                      : 'border-[#ECE9E1] bg-[#FFFFFF] hover:border-[#CCC7BA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded px-1.5 py-0.2 font-mono-sci text-[10px] font-semibold text-white"
                    style={{ backgroundColor: loop.color }}
                  >
                    {loop.code}
                  </span>
                  <span className="font-mono-sci text-[9.5px] uppercase text-[#7B8190]">
                    {loop.type === 'reinforcing' ? 'Speeds Up' : 'Slows Down'}
                  </span>
                </div>
                <div className="mt-1 text-[11.5px] font-semibold leading-tight text-[#16181D]">
                  {technicalMode ? loop.techName : loop.name}
                </div>
              </button>
            );
          })}
        </div>

        {activeLoopId && (
          <div className="mt-2.5 flex items-center justify-between rounded-md bg-[#F5F3EE] px-3 py-2 text-[12px] text-[#353A44]">
            <span>
              <strong className="font-semibold text-[#16181D]">
                {FEEDBACK_LOOPS.find((l) => l.id === activeLoopId)?.code}:{' '}
              </strong>
              {FEEDBACK_LOOPS.find((l) => l.id === activeLoopId)?.summary}
            </span>
            {pinnedLoop && (
              <button
                onClick={() => setPinnedLoop(null)}
                className="ml-3 shrink-0 font-mono-sci text-[10.5px] font-semibold text-[#1B4D89] hover:underline"
              >
                Unpin
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <CausalMechanismGraph
            baseline={baselineResult}
            active={activeResult}
            hasCounterfactual={hasActiveInterventions}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            highlightedLoopId={activeLoopId}
            technicalMode={technicalMode}
          />

          {/* Selected Node Plain-English Explanation (+ Exact Math Equation in Technical Mode) */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  {technicalMode && (
                    <span className="rounded bg-[#16181D] px-2 py-0.5 font-mono-sci text-[10.5px] font-semibold text-white">
                      {selectedNode.symbol}
                    </span>
                  )}
                  <h2 className="text-[15.5px] font-semibold text-[#16181D]">
                    {technicalMode ? selectedNode.techLabel : selectedNode.label}
                  </h2>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-[#474D59]">
                  {selectedNode.description}
                </p>
              </div>
              <button
                onClick={() => inspectNodeEvidence(selectedNode.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#1B4D89]/40 bg-[#1B4D89]/8 px-3 py-1.5 text-[12px] font-medium text-[#1B4D89] hover:bg-[#1B4D89]/15"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  See {nodeEvidenceCount} {nodeEvidenceCount === 1 ? 'Study' : 'Studies'}
                </span>
              </button>
            </div>

            <div className="mt-3 rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-sci text-[10px] font-semibold uppercase tracking-wider text-[#7B8190]">
                  {technicalMode ? 'Active Structural Transfer Equation' : 'How the Model Calculates This'}
                </span>
                <button
                  onClick={() => setTechnicalMode(!technicalMode)}
                  className="inline-flex items-center gap-1 font-mono-sci text-[10px] font-medium text-[#1B4D89] hover:underline"
                >
                  <Sigma className="h-3 w-3" />
                  <span>{technicalMode ? 'Plain English' : 'Show math equation'}</span>
                </button>
              </div>
              {technicalMode ? (
                <div className="mt-1 overflow-x-auto font-mono-sci text-[12.5px] font-medium text-[#16181D]">
                  {selectedNode.equation}
                </div>
              ) : (
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#16181D]">
                  {selectedNode.plainRule}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Direct Assumption Sliders + Speed-Limit Bottleneck Curve */}
        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-[#525866]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#1B4D89]" />
                <span>{technicalMode ? 'Perturb Structural Parameters' : 'Test Real-World Assumptions'}</span>
              </h2>
              <span className="font-mono-sci text-[11px] font-semibold text-[#1B4D89]">
                2030: {pt30.rEff.toFixed(2)}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-[#7B8190]">
              Adjust the physical and software forces below to see what tips AI over the 1.0 self-improvement threshold.
            </p>

            <div className="mt-3.5 space-y-3.5">
              {/* 1. Automatable Share */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Automatable R&D Share (Δα)' : 'Share of research AI can automate'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#1B4D89]">
                    {mechanisms.alphaDelta >= 0 ? '+' : ''}
                    {(mechanisms.alphaDelta * 100).toFixed(0)} pts
                  </span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  step={1}
                  value={Math.round(mechanisms.alphaDelta * 100)}
                  onChange={(e) => updateMechanisms({ alphaDelta: Number(e.target.value) / 100 })}
                  className="sci-slider mt-1 w-full"
                />
                <div className="flex justify-between font-mono-sci text-[9.5px] text-[#7B8190]">
                  <span>Needs more human work</span>
                  <span>Mostly automated</span>
                </div>
              </div>

              {/* 2. Verification / Shortcut Tax */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Serial Verification Tax (Δφ)' : 'Testing delays & AI shortcut tax'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#2E7D5B]">
                    {mechanisms.verificationFrictionDelta >= 0 ? '+' : ''}
                    {(mechanisms.verificationFrictionDelta * 100).toFixed(0)} pts
                  </span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={20}
                  step={1}
                  value={Math.round(mechanisms.verificationFrictionDelta * 100)}
                  onChange={(e) =>
                    updateMechanisms({ verificationFrictionDelta: Number(e.target.value) / 100 })
                  }
                  className="sci-slider mt-1 w-full"
                />
                <div className="flex justify-between font-mono-sci text-[9.5px] text-[#7B8190]">
                  <span>Fast reliable auto-checks</span>
                  <span>Heavy manual checking</span>
                </div>
              </div>

              {/* 3. Idea Depletion */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Idea Depletion Exponent (Δβ)' : 'How fast easy ideas run out'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#6D4C9A]">
                    {mechanisms.ideaBetaDelta >= 0 ? '+' : ''}
                    {mechanisms.ideaBetaDelta.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={1}
                  value={Math.round(mechanisms.ideaBetaDelta * 100)}
                  onChange={(e) =>
                    updateMechanisms({ ideaBetaDelta: Number(e.target.value) / 100 })
                  }
                  className="sci-slider mt-1 w-full"
                />
                <div className="flex justify-between font-mono-sci text-[9.5px] text-[#7B8190]">
                  <span>Many breakthroughs left</span>
                  <span>Harder to find wins</span>
                </div>
              </div>

              {/* 4. Chip & Power Buildout */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Physical Compute CapEx Pace' : 'Chip & datacenter growth speed'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#16181D]">
                    {mechanisms.computeGrowthMultiplier.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  step={5}
                  value={Math.round(mechanisms.computeGrowthMultiplier * 100)}
                  onChange={(e) =>
                    updateMechanisms({ computeGrowthMultiplier: Number(e.target.value) / 100 })
                  }
                  className="sci-slider mt-1 w-full"
                />
              </div>

              {/* 5. Self-Practice Transfer */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Synthetic Self-Play Transfer' : 'How far self-practice works'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#B84A27]">
                    {mechanisms.syntheticRlMultiplier.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={180}
                  step={5}
                  value={Math.round(mechanisms.syntheticRlMultiplier * 100)}
                  onChange={(e) =>
                    updateMechanisms({ syntheticRlMultiplier: Number(e.target.value) / 100 })
                  }
                  className="sci-slider mt-1 w-full"
                />
              </div>

              {/* 6. Safety Share */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">
                    {technicalMode ? 'Frontier Alignment Allocation' : 'Share of AI power on safety'}
                  </span>
                  <span className="font-mono-sci font-semibold text-[#0D7A6F]">
                    {mechanisms.alignmentAllocationPct}%{' '}
                    <span className="font-normal text-[#7B8190]">(today 12%)</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={45}
                  step={1}
                  value={mechanisms.alignmentAllocationPct}
                  onChange={(e) =>
                    updateMechanisms({ alignmentAllocationPct: Number(e.target.value) })
                  }
                  className="sci-slider sci-slider-teal mt-1 w-full"
                />
              </div>
            </div>
          </div>

          {/* Live Bottleneck Speed-Limit Curve */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#525866]">
                <TrendingUp className="h-3.5 w-3.5 text-[#2E7D5B]" />
                <span>
                  {technicalMode ? 'Amdahl R&D Bottleneck Curve' : 'Why Bottlenecks Cap AI Speedups'}
                </span>
              </h3>
              <span className="font-mono-sci text-[11px] font-semibold text-[#2E7D5B]">
                Max: {amdahlCurve.maxAsymptote.toFixed(1)}×
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-[#525866]">
              Even 100× more AI coding assistants hit a speed limit if{' '}
              <strong className="font-mono-sci text-[#16181D]">
                {((1 - amdahlCurve.alphaEff) * 100).toFixed(0)}%
              </strong>{' '}
              of research still waits on physical computer runs and human checks.
            </p>

            <svg viewBox="0 0 320 128" className="mt-2 w-full">
              {[2, 6, 10, 14].map((v) => {
                const y = 104 - (Math.min(16, v) / 16) * 88;
                return (
                  <g key={v}>
                    <line x1={32} x2={306} y1={y} y2={y} stroke="#EFECE5" strokeWidth={1} />
                    <text x={27} y={y + 3} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                      {v}×
                    </text>
                  </g>
                );
              })}

              {amdahlCurve.maxAsymptote <= 16 && (
                <g>
                  <line
                    x1={32}
                    x2={306}
                    y1={104 - (amdahlCurve.maxAsymptote / 16) * 88}
                    y2={104 - (amdahlCurve.maxAsymptote / 16) * 88}
                    stroke="#C23B2B"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                  <text
                    x={304}
                    y={104 - (amdahlCurve.maxAsymptote / 16) * 88 - 4}
                    textAnchor="end"
                    className="fill-[#C23B2B] font-mono-sci text-[8.5px] font-semibold"
                  >
                    Speed Limit ({amdahlCurve.maxAsymptote.toFixed(1)}×)
                  </text>
                </g>
              )}

              <path
                d={amdahlCurve.pts
                  .map((p, i) => {
                    const x = 32 + (i / 24) * 274;
                    const y = 104 - (Math.min(16, p.mult) / 16) * 88;
                    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#1B4D89"
                strokeWidth={2.2}
              />

              <text x={32} y={120} className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                Human only
              </text>
              <text x={169} y={120} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                10× AI helpers
              </text>
              <text x={306} y={120} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                100× AI helpers
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
