import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  GitBranch,
  RotateCcw,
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

  // Mini live Amdahl's Law saturation curve showing how (1 - alpha) and verification friction cap M_R&D!
  const amdahlCurve = useMemo(() => {
    const alphaEff = Math.max(0.45, Math.min(0.95, 0.72 + mechanisms.alphaDelta));
    const verFric = Math.max(0.03, Math.min(0.48, 0.16 + mechanisms.verificationFrictionDelta));
    const maxAsymptote = 1 / ((1 - alphaEff) * (1 + verFric));
    const pts: Array<{ labor: number; mult: number }> = [];
    for (let i = 0; i <= 24; i++) {
      // log-spaced AI labor from 0 to 100x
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
      {/* Header + Feedback Loop Pill Ribbon */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#1B4D89]">
              <GitBranch className="h-3.5 w-3.5" />
              <span>Causal Feedback Architecture &amp; Live Loop Dissector</span>
            </div>
            <h1 className="mt-1 font-serif-editorial text-[21px] font-medium text-[#16181D]">
              How Recursive Self-Improvement Competes Against Physical &amp; Verification Brakes
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#525866]">
              Click any node to inspect its structural equation and evidence lineage. Hover or pin a feedback loop below to isolate its circuit, then perturb mechanism parameters on the right.
            </p>
          </div>
          {hasMechanismPerturbations && (
            <button
              onClick={resetMechanisms}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B4D89]/35 bg-[#1B4D89]/10 px-3 py-1.5 font-mono-sci text-[11px] font-semibold text-[#1B4D89] hover:bg-[#1B4D89]/18"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Perturbations</span>
            </button>
          )}
        </div>

        {/* 6 Interactive Feedback Loop Chips */}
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
                    {loop.type === 'reinforcing' ? 'Reinforcing' : 'Balancing'}
                  </span>
                </div>
                <div className="mt-1 text-[11.5px] font-semibold leading-tight text-[#16181D]">
                  {loop.name}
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

      {/* Main 12-Col Layout: 8 Cols Interactive Causal Graph + 4 Cols Equation & Parameter Perturbation Lab */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <CausalMechanismGraph
            baseline={baselineResult}
            active={activeResult}
            hasCounterfactual={hasActiveInterventions}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            highlightedLoopId={activeLoopId}
          />

          {/* Selected Node Equation & Provenance Inspector Plate */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#16181D] px-2 py-0.5 font-mono-sci text-[10.5px] font-semibold text-white">
                    {selectedNode.symbol}
                  </span>
                  <h2 className="text-[15px] font-semibold text-[#16181D]">
                    {selectedNode.label}
                  </h2>
                  <span className="rounded-full bg-[#F3F1EC] px-2 py-0.5 font-mono-sci text-[10px] uppercase text-[#525866]">
                    {selectedNode.category.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#525866]">
                  {selectedNode.description}
                </p>
              </div>
              <button
                onClick={() => inspectNodeEvidence(selectedNode.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#1B4D89]/40 bg-[#1B4D89]/8 px-3 py-1.5 text-[12px] font-medium text-[#1B4D89] hover:bg-[#1B4D89]/15"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Inspect {nodeEvidenceCount} Evidence Records</span>
              </button>
            </div>

            <div className="mt-3 rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] px-3.5 py-2.5">
              <div className="font-mono-sci text-[10px] uppercase tracking-wider text-[#7B8190]">
                Active Structural Transfer Equation
              </div>
              <div className="mt-1 overflow-x-auto font-mono-sci text-[12.5px] font-medium text-[#16181D]">
                {selectedNode.equation}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Direct Structural Perturbation Sliders + Live Amdahl Bottleneck Plot */}
        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-[#525866]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#1B4D89]" />
                <span>Perturb Structural Mechanisms</span>
              </h2>
              <span className="font-mono-sci text-[11px] font-semibold text-[#1B4D89]">
                2030 R_eff = {pt30.rEff.toFixed(2)}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-[#7B8190]">
              Directly shift the ODE’s physical and software parameters to test tipping points across all 4 models.
            </p>

            <div className="mt-3.5 space-y-3.5">
              {/* 1. Automatable Share alpha */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Automatable R&amp;D Share (Δα)</span>
                  <span className="font-mono-sci font-semibold text-[#1B4D89]">
                    {mechanisms.alphaDelta >= 0 ? '+' : ''}
                    {(mechanisms.alphaDelta * 100).toFixed(0)} pp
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
                  <span>More physical-bound</span>
                  <span>More software-automatable</span>
                </div>
              </div>

              {/* 2. Verification / Reward-Hacking Friction */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Serial Verification Tax (Δφ)</span>
                  <span className="font-mono-sci font-semibold text-[#2E7D5B]">
                    {mechanisms.verificationFrictionDelta >= 0 ? '+' : ''}
                    {(mechanisms.verificationFrictionDelta * 100).toFixed(0)} pp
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
                  <span>Perfect surrogate evals</span>
                  <span>High proxy-hack friction</span>
                </div>
              </div>

              {/* 3. Idea Depletion beta */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Idea Depletion Exponent (Δβ)</span>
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
                  <span>Abundant alg. headroom</span>
                  <span>Steep diminishing returns</span>
                </div>
              </div>

              {/* 4. Compute CapEx Multiplier */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Physical Compute CapEx Pace</span>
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

              {/* 5. Synthetic RL Efficacy */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Synthetic Self-Play Transfer</span>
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

              {/* 6. Alignment Labor Share */}
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D]">Frontier Alignment Allocation</span>
                  <span className="font-mono-sci font-semibold text-[#0D7A6F]">
                    {mechanisms.alignmentAllocationPct}%{' '}
                    <span className="font-normal text-[#7B8190]">(base 12%)</span>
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

          {/* Live Amdahl Bottleneck Micro-Chart */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#525866]">
                <TrendingUp className="h-3.5 w-3.5 text-[#2E7D5B]" />
                <span>Amdahl R&amp;D Bottleneck Curve</span>
              </h3>
              <span className="font-mono-sci text-[11px] font-semibold text-[#2E7D5B]">
                Ceiling: {amdahlCurve.maxAsymptote.toFixed(1)}×
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#7B8190]">
              Shows why scaling AI cognitive labor (1× → 100×) saturates unless serial fraction{' '}
              <span className="font-mono-sci text-[#16181D]">
                1−α = {((1 - amdahlCurve.alphaEff) * 100).toFixed(0)}%
              </span>{' '}
              and verification tax are compressed.
            </p>

            <svg viewBox="0 0 320 128" className="mt-2 w-full">
              {/* Grid */}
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

              {/* Asymptote line */}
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
                    Amdahl Ceiling ({amdahlCurve.maxAsymptote.toFixed(1)}×)
                  </text>
                </g>
              )}

              {/* Curve */}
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

              {/* X labels */}
              <text x={32} y={120} className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                0× AI Labor
              </text>
              <text x={169} y={120} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                10× AI Labor
              </text>
              <text x={306} y={120} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[8.5px]">
                100× AI Labor
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
