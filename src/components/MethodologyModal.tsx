import React from 'react';
import { BookOpen, Cpu, Info, ShieldAlert, X } from 'lucide-react';
import { useMeridian } from '../state/MeridianContext';

export const MethodologyModal: React.FC = () => {
  const { methodologyOpen, setMethodologyOpen } = useMeridian();

  if (!methodologyOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16181D]/45 p-4 backdrop-blur-[2px]"
      onClick={() => setMethodologyOpen(false)}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#DCD8CE] bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E2DFD7] bg-[#FFFFFF] px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#B86B11]/12 px-2 py-0.5 font-mono-sci text-[10.5px] font-semibold uppercase tracking-wider text-[#8E5108]">
                Illustrative Scientific Prototype
              </span>
              <span className="font-mono-sci text-[11px] text-[#7B8190]">Build 2026.12.15 · v4.18</span>
            </div>
            <h2 className="mt-1.5 font-serif-editorial text-[22px] font-semibold text-[#16181D]">
              MERIDIAN — Model Architecture &amp; Data Notice
            </h2>
          </div>
          <button
            onClick={() => setMethodologyOpen(false)}
            className="rounded-md p-1.5 text-[#7B8190] hover:bg-[#F3F1EC] hover:text-[#16181D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5 text-[13px] leading-relaxed text-[#353A44]">
          <div className="rounded-lg border border-[#B86B11]/35 bg-[#FDF7EC] p-3.5 text-[12.5px] text-[#6E3F07]">
            <div className="flex items-center gap-2 font-semibold text-[#8E5108]">
              <Info className="h-4 w-4 shrink-0" />
              <span>Clearly Labeled Illustrative Data</span>
            </div>
            <p className="mt-1">
              All benchmark figures, 2025–2026 empirical studies, institutional citations, and Bayesian posteriors in this interface are <strong>realistic, internally coherent illustrative data</strong> designed to demonstrate how a mature, continuously updated scientific observatory of AI development would operate.
            </p>
          </div>

          <section>
            <h3 className="flex items-center gap-2 font-semibold text-[#16181D]">
              <Cpu className="h-4 w-4 text-[#1B4D89]" />
              <span>1. Coupled Semi-Endogenous Dynamical Core</span>
            </h3>
            <p className="mt-1 text-[#525866]">
              Every visualization across all five workbenches is driven synchronously by a live continuous-time ODE solver running 44 deterministic quadrature trajectories (11 stratified parameter quantiles × 4 competing theoretical paradigms). Central focus: the dimensionless <strong>Recursive Loop Gain</strong> <code className="font-mono-sci text-[#16181D]">R_eff(t)</code> governing whether software-driven algorithmic discovery enters supercritical recursive self-improvement (<code className="font-mono-sci text-[#C23B2B]">R_eff ≥ 1.0</code>), balanced against Amdahl’s serial verification floor (<code className="font-mono-sci text-[#16181D]">1 − α</code>) and idea depletion (<code className="font-mono-sci text-[#16181D]">β</code>).
            </p>
          </section>

          <section>
            <h3 className="flex items-center gap-2 font-semibold text-[#16181D]">
              <BookOpen className="h-4 w-4 text-[#1B4D89]" />
              <span>2. Live Bayesian Updating, Epistemic Time &amp; Evidence Knockouts</span>
            </h3>
            <p className="mt-1 text-[#525866]">
              Evidence items (<code className="font-mono-sci">EV-01</code>–<code className="font-mono-sci">EV-18</code>) update model likelihoods via tempered Bayesian Model Averaging and nudge structural posteriors. Rewinding the <strong>Epistemic State Scrubber</strong> excludes future studies and re-forecasts from that historical anchor so you can audit past beliefs against realized telemetry. Toggling <strong>Knock Out</strong> on any study performs live leave-one-out sensitivity across the entire platform.
            </p>
          </section>

          <section>
            <h3 className="flex items-center gap-2 font-semibold text-[#16181D]">
              <ShieldAlert className="h-4 w-4 text-[#0D7A6F]" />
              <span>3. Consequence Coupling &amp; Counterfactual Realism</span>
            </h3>
            <p className="mt-1 text-[#525866]">
              The <strong>Epistemic Control Margin</strong> <code className="font-mono-sci">Δ_ctrl = log₂(τ_cap / τ_verify)</code> tracks whether independent safety verification keeps pace with capability doubling. Interventions explicitly model compliance leakage, onset latency, and multi-objective tradeoffs between safety margin, dual-use risk, and scientific discovery velocity.
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DFD7] pt-3 font-mono-sci text-[11px] text-[#7B8190]">
            <span>Shortcuts: [1–5] Switch Workbench · [E] Evidence Drawer · [Esc] Close</span>
            <button
              onClick={() => setMethodologyOpen(false)}
              className="rounded-md bg-[#16181D] px-3.5 py-1.5 font-sans text-[12px] font-medium text-white hover:bg-[#2B303A]"
            >
              Return to Observatory
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
