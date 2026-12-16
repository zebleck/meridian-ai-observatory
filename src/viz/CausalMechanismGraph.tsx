import React, { useMemo } from 'react';
import {
  CAUSAL_EDGES,
  CAUSAL_NODES,
  EVIDENCE_ITEMS,
  FEEDBACK_LOOPS,
  OBSERVABLES,
} from '../engine/data';
import { CausalNodeId, EnsembleResult, FeedbackLoopId } from '../engine/types';

interface CausalMechanismGraphProps {
  baseline: EnsembleResult;
  active: EnsembleResult;
  hasCounterfactual: boolean;
  selectedNodeId: CausalNodeId;
  onSelectNode: (id: CausalNodeId) => void;
  highlightedLoopId: FeedbackLoopId | null;
  technicalMode?: boolean;
}

const NODE_W = 148;
const NODE_H = 60;

export const CausalMechanismGraph: React.FC<CausalMechanismGraphProps> = React.memo(({
  baseline,
  active,
  hasCounterfactual,
  selectedNodeId,
  onSelectNode,
  highlightedLoopId,
  technicalMode = false,
}) => {
  const idx2030 = active.ensembleMedian.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const ptAct = active.ensembleMedian[idx2030] ?? active.ensembleMedian[35];
  const ptBase = baseline.ensembleMedian[idx2030] ?? baseline.ensembleMedian[35];

  const evidenceCountByNode = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ev of EVIDENCE_ITEMS) {
      if (ev.quarter > active.epistemicQuarter + 1e-6) continue;
      for (const n of ev.nodes) {
        counts[n] = (counts[n] ?? 0) + 1;
      }
    }
    return counts;
  }, [active.epistemicQuarter]);

  const nodeMap = useMemo(
    () => Object.fromEntries(CAUSAL_NODES.map((n) => [n.id, n])),
    []
  );

  const activeLoopDef = highlightedLoopId
    ? FEEDBACK_LOOPS.find((l) => l.id === highlightedLoopId)
    : null;

  const isSupercritical = ptAct.rEff >= 1.0;

  // Compute curved quadratic Bezier path between node borders
  const getEdgePath = (fromId: CausalNodeId, toId: CausalNodeId, curveOffset = 0) => {
    const a = nodeMap[fromId];
    const b = nodeMap[toId];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    // Trim endpoints cleanly outside node bounding box
    const startPad = Math.min(NODE_W * 0.48, Math.abs(ux) > 0.5 ? NODE_W * 0.52 : NODE_H * 0.55);
    const endPad = Math.min(NODE_W * 0.52, Math.abs(ux) > 0.5 ? NODE_W * 0.54 : NODE_H * 0.58);

    const sx = a.x + ux * startPad;
    const sy = a.y + uy * startPad;
    const ex = b.x - ux * endPad;
    const ey = b.y - uy * endPad;

    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2;
    // Perpendicular vector
    const px = -uy;
    const py = ux;
    const cx = mx + px * curveOffset;
    const cy = my + py * curveOffset;

    // Midpoint on quadratic curve at t=0.5 for label placement
    const lx = 0.25 * sx + 0.5 * cx + 0.25 * ex;
    const ly = 0.25 * sy + 0.5 * cy + 0.25 * ey;

    return {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      lx,
      ly,
    };
  };

  const getNodeLiveValue = (id: CausalNodeId): { text: string; sub?: string; alert?: boolean } => {
    switch (id) {
      case 'rsi_gain':
        return {
          text: technicalMode ? `R = ${ptAct.rEff.toFixed(2)}` : `${ptAct.rEff.toFixed(2)} / 1.00`,
          sub: ptAct.rEff >= 1.0 ? (technicalMode ? 'SUPERCRITICAL' : 'RUNAWAY') : technicalMode ? 'SUBCRITICAL' : 'CONTAINED',
          alert: ptAct.rEff >= 1.0,
        };
      case 'ai_capability':
        return {
          text: technicalMode ? `K = ${ptAct.capabilityIndex.toFixed(0)}` : `Score ${ptAct.capabilityIndex.toFixed(0)}`,
          sub: technicalMode ? `τ ${ptAct.capDoublingMonths.toFixed(1)}m` : `2× / ${ptAct.capDoublingMonths.toFixed(1)}m`,
        };
      case 'rd_automation':
        return { text: `${ptAct.aiRdMultiplier.toFixed(1)}× faster`, sub: '2030 est' };
      case 'alg_efficiency':
        return { text: `+${ptAct.algEfficiencyOOM.toFixed(1)} OOM`, sub: 'vs 2022' };
      case 'compute_hardware':
        return { text: `${ptAct.powerDemandGW.toFixed(0)} GW`, sub: '2030 power' };
      case 'synthetic_data':
        return { text: 'Active', sub: 'Self-practice' };
      case 'verification_bottleneck':
        return {
          text: technicalMode ? 'Amdahl Floor' : 'Slow Tests',
          sub: technicalMode ? 'Serial Tax' : '31% shortcuts',
        };
      case 'oversight_capacity':
        return {
          text: technicalMode ? `τ = ${ptAct.verifyCycleMonths.toFixed(1)} mo` : `${ptAct.verifyCycleMonths.toFixed(1)} mo`,
          sub: 'full audit',
        };
      case 'control_margin':
        return {
          text: `${ptAct.controlMargin >= 0 ? '+' : ''}${ptAct.controlMargin.toFixed(2)}`,
          sub: ptAct.controlMargin < -0.15 ? 'BEHIND' : 'KEEPING UP',
          alert: ptAct.controlMargin < -0.15,
        };
      case 'scientific_uplift':
        return { text: `${ptAct.scientificUplift.toFixed(1)}× Sci`, sub: `${ptAct.laborAutomationPct.toFixed(0)}% work` };
      case 'dual_use_risk':
        return {
          text: `${ptAct.dualUseRisk.toFixed(0)}/100`,
          sub: ptAct.dualUseRisk >= 60 ? 'HIGH RISK' : 'MODERATE',
          alert: ptAct.dualUseRisk >= 60,
        };
    }
  };

  return (
    <div className="relative w-full overflow-x-auto rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] bg-sci-grid p-3">
      <svg viewBox="0 0 940 535" className="min-w-[740px] w-full select-none">
        <defs>
          <marker
            id="arrow-pos"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1B4D89" />
          </marker>
          <marker
            id="arrow-rsi"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C23B2B" />
          </marker>
          <marker
            id="arrow-neg"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2E7D5B" />
          </marker>
          <marker
            id="arrow-teal"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0D7A6F" />
          </marker>
          <marker
            id="arrow-muted"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C7C2B6" />
          </marker>
        </defs>

        {/* Subtle Architectural Zone Backdrop for Core RSI Loop */}
        <ellipse
          cx={428}
          cy={218}
          rx={196}
          ry={156}
          fill={isSupercritical ? '#C23B2B' : '#1B4D89'}
          fillOpacity={isSupercritical ? 0.05 : 0.03}
          stroke={isSupercritical ? '#C23B2B' : '#1B4D89'}
          strokeOpacity={0.22}
          strokeDasharray="4 4"
          strokeWidth={1.2}
        />
        <text
          x={428}
          y={44}
          textAnchor="middle"
          className={`font-mono-sci text-[9.5px] font-semibold uppercase tracking-[0.11em] ${
            isSupercritical ? 'fill-[#C23B2B]' : 'fill-[#1B4D89]/80'
          }`}
        >
          {technicalMode ? 'Core RSI Feedback Circuit (R1) · 2030 R_eff =' : 'Core Self-Improvement Loop · 2030 Momentum ='}{' '}
          {ptAct.rEff.toFixed(2)}
          {hasCounterfactual ? ` (Base ${ptBase.rEff.toFixed(2)})` : ''}
        </text>

        {/* Zone Column Labels */}
        <text x={118} y={24} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[9.5px] uppercase tracking-widest">
          {technicalMode ? 'Exogenous & Input Drivers' : 'Inputs Fueling AI'}
        </text>
        <text x={425} y={24} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[9.5px] uppercase tracking-widest">
          {technicalMode ? 'Endogenous Amplification & Damping' : 'Self-Improvement Loop vs. Real-World Brakes'}
        </text>
        <text x={812} y={24} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[9.5px] uppercase tracking-widest">
          {technicalMode ? 'Oversight & Consequences' : 'Safety & Real-World Impact'}
        </text>

        {/* Causal Edges */}
        {CAUSAL_EDGES.map((edge) => {
          const { d, lx, ly } = getEdgePath(edge.from, edge.to, edge.curveOffset ?? 0);
          const inActiveLoop = highlightedLoopId ? edge.loops.includes(highlightedLoopId) : true;
          const touchesSelected =
            edge.from === selectedNodeId || edge.to === selectedNodeId;
          const emphasized =
            (highlightedLoopId && inActiveLoop) ||
            (!highlightedLoopId && (edge.isPrimaryRsi || touchesSelected));
          const dimmed = highlightedLoopId !== null && !inActiveLoop;

          const strokeColor = dimmed
            ? '#D2CEC4'
            : activeLoopDef && inActiveLoop
              ? activeLoopDef.color
              : edge.isPrimaryRsi
                ? isSupercritical
                  ? '#C23B2B'
                  : '#B84A27'
                : edge.polarity === '-'
                  ? '#2E7D5B'
                  : '#1B4D89';

          const markerId = dimmed
            ? 'url(#arrow-muted)'
            : edge.isPrimaryRsi || (activeLoopDef?.id === 'R1_rsi_software' && inActiveLoop)
              ? 'url(#arrow-rsi)'
              : edge.polarity === '-'
                ? 'url(#arrow-neg)'
                : activeLoopDef?.id === 'B3_oversight_governance' && inActiveLoop
                  ? 'url(#arrow-teal)'
                  : 'url(#arrow-pos)';

          // Scale stroke width gently by live R&D velocity on primary loop
          const baseWidth = edge.isPrimaryRsi
            ? Math.min(3.6, 1.8 + ptAct.rEff * 1.1)
            : emphasized
              ? 2.0
              : 1.3;

          return (
            <g key={edge.id} style={{ transition: 'opacity 0.2s ease' }} opacity={dimmed ? 0.32 : 1}>
              <path
                d={d}
                fill="none"
                stroke={strokeColor}
                strokeWidth={baseWidth}
                strokeOpacity={emphasized ? 0.92 : 0.55}
                markerEnd={markerId}
              />

              {/* Animated flow particles on highlighted or primary RSI loop */}
              {(edge.isPrimaryRsi || (highlightedLoopId && inActiveLoop)) && !dimmed && (
                <path
                  d={d}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={Math.max(1.2, baseWidth - 1)}
                  strokeDasharray="4 24"
                  strokeLinecap="round"
                  strokeOpacity={0.85}
                  className={isSupercritical ? 'animate-flow-fast' : 'animate-flow-slow'}
                />
              )}

              {/* Polarity & Edge Label Pill (shown when emphasized or loop active) */}
              {(emphasized || touchesSelected) && !dimmed && (() => {
                const edgeText = technicalMode ? edge.techLabel : edge.label;
                const txt = `(${edge.polarity}) ${edgeText}`;
                const pillW = Math.max(68, txt.length * 5.2 + 12);
                const xNudge = edge.id === 'e_alg_rsi' ? -6 : 0;
                const yNudge = edge.id === 'e_alg_rsi' ? -15 : edge.id === 'e_rd_alg' ? -4 : 0;
                return (
                  <g transform={`translate(${lx + xNudge}, ${ly + yNudge})`}>
                    <rect
                      x={-pillW / 2}
                      y={-8.5}
                      width={pillW}
                      height={16}
                      rx={8}
                      fill="#FFFFFF"
                      fillOpacity={0.96}
                      stroke={strokeColor}
                      strokeOpacity={0.35}
                      strokeWidth={0.9}
                    />
                    <text
                      textAnchor="middle"
                      y={2.8}
                      fill={strokeColor}
                      className="font-mono-sci text-[8.2px] font-semibold"
                    >
                      {txt}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}

        {/* Causal Nodes */}
        {CAUSAL_NODES.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const inLoop = activeLoopDef ? activeLoopDef.nodes.includes(node.id) : true;
          const dimmed = activeLoopDef !== null && !inLoop;
          const live = getNodeLiveValue(node.id);
          const evCount = evidenceCountByNode[node.id] ?? 0;

          const borderColor = isSelected
            ? '#16181D'
            : live.alert
              ? '#C23B2B'
              : node.category === 'core_loop'
                ? '#1B4D89'
                : node.category === 'brake'
                  ? '#2E7D5B'
                  : node.category === 'consequence'
                    ? '#0D7A6F'
                    : '#7B8190';

          return (
            <g
              key={node.id}
              transform={`translate(${node.x - NODE_W / 2}, ${node.y - NODE_H / 2})`}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
              opacity={dimmed ? 0.35 : 1}
              style={{ transition: 'opacity 0.2s ease' }}
            >
              {/* Selection halo */}
              {isSelected && (
                <rect
                  x={-4}
                  y={-4}
                  width={NODE_W + 8}
                  height={NODE_H + 8}
                  rx={11}
                  fill="none"
                  stroke="#1B4D89"
                  strokeWidth={2}
                  strokeOpacity={0.35}
                />
              )}

              {/* Card Body */}
              <rect
                width={NODE_W}
                height={NODE_H}
                rx={8}
                fill={isSelected ? '#FFFFFF' : live.alert ? '#FDF5F4' : '#FFFFFF'}
                stroke={borderColor}
                strokeWidth={isSelected ? 2.2 : 1.3}
              />

              {/* Left color indicator bar */}
              <rect
                x={0}
                y={0}
                width={4.5}
                height={NODE_H}
                rx={2}
                fill={borderColor}
              />

              {/* Symbol / Category Tag & Study Count */}
              <text
                x={11}
                y={15}
                className="fill-[#7B8190] font-mono-sci text-[8.8px] font-semibold uppercase"
              >
                {technicalMode
                  ? node.symbol
                  : node.category === 'core_loop'
                    ? 'Core Loop'
                    : node.category === 'brake'
                      ? 'Brake'
                      : node.category === 'consequence'
                        ? 'Outcome'
                        : 'Input'}
              </text>
              {evCount > 0 && (
                <g transform={`translate(${NODE_W - 44}, 5)`}>
                  <rect width={38} height={13} rx={6.5} fill="#F3F1EC" />
                  <text
                    x={19}
                    y={9.5}
                    textAnchor="middle"
                    className="fill-[#525866] font-mono-sci text-[8px] font-medium"
                  >
                    {evCount} {evCount === 1 ? 'study' : 'studies'}
                  </text>
                </g>
              )}

              {/* Node Title */}
              <text
                x={11}
                y={32}
                className="fill-[#16181D] text-[11px] font-semibold"
              >
                {node.shortLabel}
              </text>

              {/* Live simulated metric readout */}
              <text
                x={11}
                y={49}
                fill={live.alert ? '#C23B2B' : '#1B4D89'}
                className="font-mono-sci text-[10.5px] font-semibold"
              >
                {live.text}
              </text>
              {live.sub && (
                <text
                  x={NODE_W - 8}
                  y={49}
                  textAnchor="end"
                  fill={live.alert ? '#C23B2B' : '#7B8190'}
                  className="font-mono-sci text-[8.5px] font-medium"
                >
                  {live.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
});
