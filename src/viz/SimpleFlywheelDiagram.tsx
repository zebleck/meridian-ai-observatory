import React, { useMemo } from 'react';
import { CausalNodeId, EnsembleResult, MechanismOverrides } from '../engine/types';

interface SimpleFlywheelDiagramProps {
  baseline: EnsembleResult;
  active: EnsembleResult;
  hasCounterfactual: boolean;
  mechanisms: MechanismOverrides;
  selectedNodeId: CausalNodeId;
  onSelectNode: (id: CausalNodeId) => void;
  technicalMode?: boolean;
}

export const SimpleFlywheelDiagram: React.FC<SimpleFlywheelDiagramProps> = React.memo(({
  baseline,
  active,
  hasCounterfactual,
  mechanisms,
  selectedNodeId,
  onSelectNode,
  technicalMode = false,
}) => {
  const idx2030 = active.ensembleMedian.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const ptAct = active.ensembleMedian[idx2030] ?? active.ensembleMedian[35];
  const ptBase = baseline.ensembleMedian[idx2030] ?? baseline.ensembleMedian[35];

  const isSupercritical = ptAct.rEff >= 1.0;
  const isNearEdge = ptAct.rEff >= 0.85 && ptAct.rEff < 1.0;

  const ringColor = isSupercritical
    ? '#C23B2B'
    : isNearEdge
      ? '#B86B11'
      : '#1B4D89';

  const statusText = isSupercritical
    ? technicalMode
      ? 'SUPERCRITICAL'
      : 'RUNAWAY LOOP'
    : isNearEdge
      ? 'NEAR TIPPING POINT'
      : technicalMode
        ? 'SUBCRITICAL'
        : 'STILL CONTAINED';

  // Live Push vs. Brake force breakdown derived directly from active state & sliders
  const forces = useMemo(() => {
    const pushRd = Math.max(
      12,
      Math.min(100, (ptAct.aiRdMultiplier / 6.0) * 62 + mechanisms.alphaDelta * 120)
    );
    const pushSyn = Math.max(10, Math.min(100, 44 * mechanisms.syntheticRlMultiplier));
    const pushChips = Math.max(10, Math.min(100, 38 * mechanisms.computeGrowthMultiplier));

    const brakeTests = Math.max(
      8,
      Math.min(100, 56 + mechanisms.verificationFrictionDelta * 180 - mechanisms.alphaDelta * 80)
    );
    const brakeIdeas = Math.max(8, Math.min(100, 46 + mechanisms.ideaBetaDelta * 140));
    const brakePolicy = hasCounterfactual
      ? Math.max(18, Math.min(100, Math.abs(ptBase.rEff - ptAct.rEff) * 180 + 20))
      : Math.max(8, (mechanisms.alignmentAllocationPct - 5) * 1.4);

    return {
      push: [
        {
          label: 'AI helping write AI code',
          value: pushRd,
          nodeId: 'rd_automation' as CausalNodeId,
        },
        {
          label: 'Self-practice & reasoning',
          value: pushSyn,
          nodeId: 'synthetic_data' as CausalNodeId,
        },
        {
          label: 'Bigger chip clusters',
          value: pushChips,
          nodeId: 'compute_hardware' as CausalNodeId,
        },
      ],
      brake: [
        {
          label: 'Slow tests & 31% shortcuts',
          value: brakeTests,
          nodeId: 'verification_bottleneck' as CausalNodeId,
        },
        {
          label: 'Good ideas get harder',
          value: brakeIdeas,
          nodeId: 'alg_efficiency' as CausalNodeId,
        },
        {
          label: hasCounterfactual ? 'Active policy & safety brakes' : 'Safety checks & audits',
          value: brakePolicy,
          nodeId: 'oversight_capacity' as CausalNodeId,
        },
      ],
    };
  }, [ptAct, ptBase, mechanisms, hasCounterfactual]);

  const cardStyle = (id: CausalNodeId, accent: string, alert = false) => {
    const selected = selectedNodeId === id;
    return {
      fill: selected ? '#FFFFFF' : alert ? '#FDF5F4' : '#FFFFFF',
      stroke: selected ? '#16181D' : alert ? '#C23B2B' : accent,
      strokeWidth: selected ? 2.2 : 1.35,
    };
  };

  return (
    <div className="space-y-4">
      {/* 1. CLEAN 3-STEP ANIMATED FLYWHEEL SVG */}
      <div className="overflow-x-auto rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] bg-sci-grid p-3">
        <svg viewBox="0 0 840 415" className="min-w-[660px] w-full select-none">
          <defs>
            <marker
              id="fw-arrow-ring"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={ringColor} />
            </marker>
            <marker
              id="fw-arrow-in"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#525866" />
            </marker>
            <marker
              id="fw-arrow-brake"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2E7D5B" />
            </marker>
          </defs>

          {/* Soft Center Ring Halo */}
          <circle
            cx={420}
            cy={186}
            r={114}
            fill={ringColor}
            fillOpacity={0.045}
            stroke={ringColor}
            strokeOpacity={0.22}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />

          {/* 3 Clockwise Flywheel Arcs (1. Better AI -> 2. Faster Research -> 3. Smarter Software -> 1. Better AI) */}
          {/* Arc 1: Top (Better AI) -> Bottom-Right (Faster Research) */}
          <path
            d="M 498 84 A 114 114 0 0 1 536 226"
            fill="none"
            stroke={ringColor}
            strokeWidth={3}
            markerEnd="url(#fw-arrow-ring)"
          />
          <path
            d="M 498 84 A 114 114 0 0 1 536 226"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeDasharray="5 23"
            strokeLinecap="round"
            className={isSupercritical ? 'animate-flow-fast' : 'animate-flow-slow'}
          />

          {/* Arc 2: Bottom-Right (Faster Research) -> Bottom-Left (Smarter Software) */}
          <path
            d="M 476 286 A 114 114 0 0 1 364 286"
            fill="none"
            stroke={ringColor}
            strokeWidth={3}
            markerEnd="url(#fw-arrow-ring)"
          />
          <path
            d="M 476 286 A 114 114 0 0 1 364 286"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeDasharray="5 23"
            strokeLinecap="round"
            className={isSupercritical ? 'animate-flow-fast' : 'animate-flow-slow'}
          />

          {/* Arc 3: Bottom-Left (Smarter Software) -> Top (Better AI) */}
          <path
            d="M 304 226 A 114 114 0 0 1 342 84"
            fill="none"
            stroke={ringColor}
            strokeWidth={3}
            markerEnd="url(#fw-arrow-ring)"
          />
          <path
            d="M 304 226 A 114 114 0 0 1 342 84"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeDasharray="5 23"
            strokeLinecap="round"
            className={isSupercritical ? 'animate-flow-fast' : 'animate-flow-slow'}
          />

          {/* Clean Center Momentum Dial (Clickable -> selects rsi_gain) */}
          <g
            transform="translate(420, 184)"
            onClick={() => onSelectNode('rsi_gain')}
            className="cursor-pointer"
          >
            <circle
              r={58}
              fill="#FFFFFF"
              stroke={selectedNodeId === 'rsi_gain' ? '#16181D' : ringColor}
              strokeWidth={selectedNodeId === 'rsi_gain' ? 2.4 : 1.5}
            />
            <text
              y={-22}
              textAnchor="middle"
              className="fill-[#7B8190] font-mono-sci text-[8.5px] font-semibold uppercase tracking-wider"
            >
              {technicalMode ? '2030 R_eff' : '2030 Momentum'}
            </text>
            <text
              y={8}
              textAnchor="middle"
              fill={ringColor}
              className="font-mono-sci text-[26px] font-semibold"
            >
              {ptAct.rEff.toFixed(2)}
            </text>
            <text
              y={23}
              textAnchor="middle"
              className="fill-[#7B8190] font-mono-sci text-[9px]"
            >
              / 1.00 tipping pt
            </text>
            <rect
              x={-44}
              y={30}
              width={88}
              height={15}
              rx={7.5}
              fill={ringColor}
              fillOpacity={0.12}
            />
            <text
              y={40.5}
              textAnchor="middle"
              fill={ringColor}
              className="font-mono-sci text-[8px] font-semibold"
            >
              {statusText}
            </text>
          </g>

          {/* LEFT FUEL CONNECTOR: Chips & Self-Practice -> Better AI */}
          <path
            d="M 184 134 C 232 104, 274 72, 336 66"
            fill="none"
            stroke="#525866"
            strokeWidth={1.8}
            strokeDasharray="4 3"
            markerEnd="url(#fw-arrow-in)"
          />
          <text x={242} y={84} textAnchor="middle" className="fill-[#525866] font-mono-sci text-[9.5px] font-medium">
            Feeds in
          </text>

          {/* RIGHT IMPACT CONNECTOR: Better AI -> Real-World Impact */}
          <path
            d="M 504 66 C 566 72, 608 104, 656 134"
            fill="none"
            stroke="#0D7A6F"
            strokeWidth={1.8}
            markerEnd="url(#fw-arrow-in)"
          />
          <text x={598} y={76} textAnchor="middle" className="fill-[#0D7A6F] font-mono-sci text-[9.5px] font-medium">
            Drives impact
          </text>

          {/* BOTTOM BRAKE CONNECTORS: Real-World Brakes pressing upward against the loop */}
          <path
            d="M 420 342 L 420 305"
            fill="none"
            stroke="#2E7D5B"
            strokeWidth={2.2}
            markerEnd="url(#fw-arrow-brake)"
          />
          <text x={430} y={329} textAnchor="start" className="fill-[#2E7D5B] font-mono-sci text-[9.2px] font-semibold">
            Slows loop down
          </text>

          {/* ===== FLYWHEEL NODE 1 (TOP): Better AI ===== */}
          <g
            transform="translate(342, 34)"
            onClick={() => onSelectNode('ai_capability')}
            className="cursor-pointer"
          >
            <rect width={156} height={58} rx={10} {...cardStyle('ai_capability', ringColor)} />
            <text x={78} y={24} textAnchor="middle" className="fill-[#16181D] text-[12.5px] font-semibold">
              1. Better AI
            </text>
            <text x={78} y={43} textAnchor="middle" fill={ringColor} className="font-mono-sci text-[11px] font-semibold">
              Doubles / {ptAct.capDoublingMonths.toFixed(1)} mo
            </text>
          </g>

          {/* ===== FLYWHEEL NODE 2 (BOTTOM RIGHT): Faster AI Research ===== */}
          <g
            transform="translate(478, 232)"
            onClick={() => onSelectNode('rd_automation')}
            className="cursor-pointer"
          >
            <rect width={166} height={58} rx={10} {...cardStyle('rd_automation', ringColor)} />
            <text x={83} y={24} textAnchor="middle" className="fill-[#16181D] text-[12.5px] font-semibold">
              2. Faster AI Research
            </text>
            <text x={83} y={43} textAnchor="middle" fill={ringColor} className="font-mono-sci text-[11px] font-semibold">
              {ptAct.aiRdMultiplier.toFixed(1)}× human pace
            </text>
          </g>

          {/* ===== FLYWHEEL NODE 3 (BOTTOM LEFT): Smarter Software ===== */}
          <g
            transform="translate(196, 232)"
            onClick={() => onSelectNode('alg_efficiency')}
            className="cursor-pointer"
          >
            <rect width={166} height={58} rx={10} {...cardStyle('alg_efficiency', ringColor)} />
            <text x={83} y={24} textAnchor="middle" className="fill-[#16181D] text-[12.5px] font-semibold">
              3. Smarter Software
            </text>
            <text x={83} y={43} textAnchor="middle" fill={ringColor} className="font-mono-sci text-[11px] font-semibold">
              +{ptAct.algEfficiencyOOM.toFixed(1)} OOM efficiency
            </text>
          </g>

          {/* ===== LEFT INPUT BOX: Fuel (Chips & Self-Practice) ===== */}
          <g
            transform="translate(22, 134)"
            onClick={() => onSelectNode('compute_hardware')}
            className="cursor-pointer"
          >
            <rect width={164} height={72} rx={10} {...cardStyle('compute_hardware', '#7B8190')} />
            <text x={14} y={20} className="fill-[#7B8190] font-mono-sci text-[8.5px] font-semibold uppercase tracking-wider">
              External Fuel
            </text>
            <text x={14} y={38} className="fill-[#16181D] text-[12px] font-semibold">
              Chips &amp; Self-Practice
            </text>
            <text x={14} y={56} className="fill-[#525866] font-mono-sci text-[10.5px] font-medium">
              {ptAct.powerDemandGW.toFixed(0)} GW power (2030)
            </text>
          </g>

          {/* ===== BOTTOM BRAKE BOX: Real-World Brakes ===== */}
          <g
            transform="translate(274, 344)"
            onClick={() => onSelectNode('verification_bottleneck')}
            className="cursor-pointer"
          >
            <rect
              width={292}
              height={56}
              rx={10}
              {...cardStyle('verification_bottleneck', '#2E7D5B')}
            />
            <text x={146} y={23} textAnchor="middle" className="fill-[#16181D] text-[12.5px] font-semibold">
              Real-World Brakes
            </text>
            <text x={146} y={42} textAnchor="middle" className="fill-[#2E7D5B] font-mono-sci text-[10.5px] font-medium">
              Slow physical tests · 31% shortcuts · Harder ideas
            </text>
          </g>

          {/* ===== RIGHT OUTCOME BOX: Safety & Society ===== */}
          <g
            transform="translate(654, 134)"
            onClick={() => onSelectNode('control_margin')}
            className="cursor-pointer"
          >
            <rect
              width={166}
              height={72}
              rx={10}
              {...cardStyle('control_margin', '#0D7A6F', ptAct.controlMargin < -0.15)}
            />
            <text x={14} y={20} className="fill-[#7B8190] font-mono-sci text-[8.5px] font-semibold uppercase tracking-wider">
              Real-World Impact
            </text>
            <text x={14} y={38} className="fill-[#16181D] text-[12px] font-semibold">
              Safety vs. Speed
            </text>
            <text
              x={14}
              y={56}
              fill={ptAct.controlMargin < -0.15 ? '#C23B2B' : '#0D7A6F'}
              className="font-mono-sci text-[10.5px] font-semibold"
            >
              {ptAct.controlMargin < -0.15 ? 'Falling Behind' : 'Keeping Pace'} · {ptAct.scientificUplift.toFixed(1)}× Sci
            </text>
          </g>
        </svg>
      </div>

      {/* 2. LIVE "PUSH VS. BRAKE" TUG-OF-WAR FORCE BALANCE */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-[13.5px] font-semibold text-[#16181D]">
              The Tug-of-War: Forces Speeding AI Up vs. Real-World Brakes
            </h3>
            <p className="text-[11.5px] text-[#7B8190]">
              Drag any assumption slider on the right to watch which side wins the tug-of-war by 2030.
            </p>
          </div>
          <span
            className="rounded-full px-2.5 py-0.5 font-mono-sci text-[11px] font-semibold"
            style={{
              backgroundColor: `${ringColor}15`,
              color: ringColor,
            }}
          >
            Net 2030 Momentum: {ptAct.rEff.toFixed(2)} / 1.00
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Left: Forces Pushing Speed UP */}
          <div className="space-y-2.5 rounded-lg border border-[#F2E4DF] bg-[#FDF9F7] p-3">
            <div className="font-mono-sci text-[10px] font-semibold uppercase tracking-wider text-[#B84A27]">
              ↑ Pushes Toward a Snowball
            </div>
            {forces.push.map((f) => (
              <button
                key={f.label}
                onClick={() => onSelectNode(f.nodeId)}
                className="block w-full text-left group"
              >
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D] group-hover:text-[#B84A27]">
                    {f.label}
                  </span>
                  <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                    {Math.round(f.value)}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EFE5E1]">
                  <div
                    className="h-full rounded-full bg-[#B84A27] transition-all duration-200"
                    style={{ width: `${Math.round(f.value)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>

          {/* Right: Real-World Brakes Slowing It DOWN */}
          <div className="space-y-2.5 rounded-lg border border-[#DCECE4] bg-[#F6FBF8] p-3">
            <div className="font-mono-sci text-[10px] font-semibold uppercase tracking-wider text-[#2E7D5B]">
              ↓ Pushes Back &amp; Slows It Down
            </div>
            {forces.brake.map((f) => (
              <button
                key={f.label}
                onClick={() => onSelectNode(f.nodeId)}
                className="block w-full text-left group"
              >
                <div className="flex justify-between text-[11.5px]">
                  <span className="font-medium text-[#16181D] group-hover:text-[#2E7D5B]">
                    {f.label}
                  </span>
                  <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                    {Math.round(f.value)}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E1EFE8]">
                  <div
                    className="h-full rounded-full bg-[#2E7D5B] transition-all duration-200"
                    style={{ width: `${Math.round(f.value)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
