import React from 'react';
import { MODEL_ORDER, MODELS } from '../engine/data';
import { EnsembleResult } from '../engine/types';

interface RegimePhaseDialProps {
  baseline: EnsembleResult;
  active: EnsembleResult;
  hasCounterfactual: boolean;
  technicalMode?: boolean;
}

export const RegimePhaseDial: React.FC<RegimePhaseDialProps> = React.memo(({
  baseline,
  active,
  hasCounterfactual,
  technicalMode = false,
}) => {
  const maxVal = 1.65;
  const toPct = (v: number) => `${Math.max(0, Math.min(100, (v / maxVal) * 100)).toFixed(2)}%`;

  const idx2030 = active.ensembleQuantiles.rEff.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const q30Act = active.ensembleQuantiles.rEff[idx2030] ?? active.ensembleQuantiles.rEff[35];
  const q30Base = baseline.ensembleQuantiles.rEff[idx2030] ?? baseline.ensembleQuantiles.rEff[35];

  return (
    <div className="rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-[12.5px] font-semibold text-[#16181D]">
            {technicalMode
              ? 'Recursive Self-Improvement Criticality Spectrum (R_eff Phase Space)'
              : 'How Close Is AI to a Self-Sustaining Snowball? (Today vs. 2030)'}
          </h3>
          <p className="text-[11px] text-[#7B8190]">
            Comparing today ({active.currentREff.p50.toFixed(2)}) against the 2030 consensus and each of the four competing views
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono-sci text-[10.5px]">
          <span className="flex items-center gap-1.5 text-[#16181D]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#16181D]" />
            Present
          </span>
          <span className="flex items-center gap-1.5 text-[#1B4D89]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1B4D89]" />
            2030 Baseline ({q30Base.p50.toFixed(2)})
          </span>
          {hasCounterfactual && (
            <span className="flex items-center gap-1.5 text-[#0D7A6F]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0D7A6F]" />
              2030 Counterfactual ({q30Act.p50.toFixed(2)})
            </span>
          )}
        </div>
      </div>

      {/* Spectrum Bar */}
      <div className="relative mt-6 mb-7">
        {/* Regime segments */}
        <div className="flex h-3 w-full overflow-hidden rounded-full border border-[#DCD8CE]">
          <div style={{ width: toPct(0.45) }} className="bg-[#E8ECEF]" />
          <div style={{ width: `${((0.85 - 0.45) / maxVal) * 100}%` }} className="bg-[#DCE8F5]" />
          <div style={{ width: `${((1.0 - 0.85) / maxVal) * 100}%` }} className="bg-[#F9E7CC]" />
          <div className="flex-1 bg-[#F9DDD9]" />
        </div>

        {/* Supercritical vertical marker at R_eff = 1.0 */}
        <div
          style={{ left: toPct(1.0) }}
          className="absolute -top-3.5 bottom-[-18px] w-[1.5px] -translate-x-1/2 bg-[#C23B2B]"
        >
          <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#C23B2B] px-1.5 py-0.5 font-mono-sci text-[9.5px] font-semibold text-white">
            {technicalMode ? 'R_eff = 1.00' : 'Tipping Point (1.0)'}
          </span>
        </div>

        {/* 2030 Ensemble 80% CI Whisker */}
        <div
          style={{
            left: toPct(q30Act.p10),
            width: `${Math.max(1, ((Math.min(maxVal, q30Act.p90) - q30Act.p10) / maxVal) * 100)}%`,
          }}
          className={`absolute top-1 h-1 rounded-full ${
            hasCounterfactual ? 'bg-[#0D7A6F]/45' : 'bg-[#1B4D89]/45'
          }`}
        />

        {/* Present Marker */}
        <div
          style={{ left: toPct(active.currentREff.p50) }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          title={`Present R_eff: ${active.currentREff.p50.toFixed(2)}`}
        >
          <div className="h-4 w-4 rounded-full border-2 border-white bg-[#16181D] shadow" />
        </div>

        {/* 2030 Baseline diamond (if counterfactual active) */}
        {hasCounterfactual && (
          <div
            style={{ left: toPct(q30Base.p50) }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-60"
            title={`2030 Baseline median R_eff: ${q30Base.p50.toFixed(2)}`}
          >
            <div className="h-3.5 w-3.5 rotate-45 border-2 border-white bg-[#1B4D89]" />
          </div>
        )}

        {/* 2030 Active Median Marker */}
        <div
          style={{ left: toPct(q30Act.p50) }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          title={`2030 Active median R_eff: ${q30Act.p50.toFixed(2)}`}
        >
          <div
            className={`h-4 w-4 rotate-45 border-2 border-white shadow ${
              hasCounterfactual ? 'bg-[#0D7A6F]' : 'bg-[#1B4D89]'
            }`}
          />
        </div>

        {/* Individual Model Pips below bar */}
        {MODEL_ORDER.map((mId) => {
          const m = MODELS[mId];
          const val = active.modelRuns[mId].rEff2030;
          return (
            <div
              key={mId}
              style={{ left: toPct(val) }}
              className="absolute top-4 -translate-x-1/2"
              title={`${m.code} (${m.shortName}) 2030 median R_eff: ${val.toFixed(2)}`}
            >
              <div className="flex flex-col items-center">
                <div className="h-1.5 w-[1.5px]" style={{ backgroundColor: m.color }} />
                <span
                  className="rounded px-1 font-mono-sci text-[9px] font-semibold text-white"
                  style={{ backgroundColor: m.color }}
                >
                  {m.code}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Regime Legend Labels */}
      <div className="grid grid-cols-4 gap-1 border-t border-[#EFECE5] pt-2 text-[10px] text-[#7B8190]">
        <div>
          <span className="font-mono-sci font-semibold text-[#525866]">0.0–0.45</span> Human-Led
        </div>
        <div>
          <span className="font-mono-sci font-semibold text-[#1B4D89]">0.45–0.85</span> Assisted Research
        </div>
        <div>
          <span className="font-mono-sci font-semibold text-[#B86B11]">0.85–1.0</span> Near Tipping Point
        </div>
        <div className="text-right">
          <span className="font-mono-sci font-semibold text-[#C23B2B]">≥ 1.00</span>{' '}
          {technicalMode ? 'Supercritical RSI' : 'Runaway Loop'}
        </div>
      </div>
    </div>
  );
});
