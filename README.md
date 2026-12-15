# MERIDIAN — Living Scientific Model of AI Development & Consequence

An interactive scientific frontend prototype representing a continuously updated global model of AI development and its consequences, anchored on the dynamics of **recursive AI self-improvement (RSI)**.

- **Live Demo (GitHub Pages):** https://zebleck.github.io/meridian-ai-observatory/
- **Quick In-Person Share:** Click the **QR** button in the top bar (or press `Q`) to display a scannable QR code.

> **Data Notice:** All telemetry, studies (`EV-01`–`EV-18`), benchmark anchors, and Bayesian posteriors in this prototype are realistic, internally coherent **illustrative data** calibrated as of December 2026 (`v4.18`).

## Interaction Paradigm

Every view is driven synchronously by a continuous-time ODE and tempered Bayesian Model Averaging engine (`src/engine/simulation.ts`) running 44 deterministic quadrature trajectories across four competing theoretical paradigms (`M1`–`M4`) centered on the dimensionless **Recursive Loop Gain** $R_{\text{eff}}(t)$ and **Epistemic Control Margin** $\Delta_{\text{ctrl}} = \log_2(\tau_{\text{cap}} / \tau_{\text{verify}})$.

- **Epistemic Time Scrubber ("Belief Replay"):** Rewind or animate *when* the platform knew what it knew (`2023 Q4 → 2026 Q4 · LIVE`), auditing past forecasts against realized telemetry and overlaying ghost snapshots.
- **Live Evidence Knockout & Reweighting (`E`):** Trace any conclusion back to individual empirical records and knock out (`0%`) or reweight (`0%–200%`) studies live to test leave-one-out sensitivity across the entire model.
- **Five Coupled Analytical Workbenches (`1`–`5`):**
  1. **Observatory** — Current empirical state, probabilistic trajectory fan charts across 10 observables, $R_{\text{eff}}$ criticality phase spectrum, consequence horizon, and 1-click load-bearing evidence knockouts.
  2. **Mechanisms** — Interactive 11-node causal feedback graph with 6 pinnable loops (`R1`–`R3`, `B1`–`B3`), structural transfer equations, 6 live ODE perturbation sliders, and a live Amdahl R&D bottleneck curve.
  3. **Disagreement** — Comparison of 4 competing schools (`M1` Scaling-Loop, `M2` Consensus Hybrid, `M3` Physical-Bottleneck, `M4` Paradigm-Shift), custom prior mixer, 2030 posterior density mixture, and structural variance attribution across 5 decisive experiments.
  4. **Interventions** — Counterfactual laboratory with 7 realistic technical/governance interventions (intensity, onset year, compliance leakage), Pareto tradeoff frontier, and cross-model minimax robustness matrix.
  5. **Epistemic History** — Belief evolution trajectory, Bayesian model-weight river, hindsight calibration reliability audit (`Brier 0.142`), candid forecast post-mortems, and the complete chronological likelihood ledger.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Tech Stack

- **React 19** + **TypeScript** + **Vite 6** + **Tailwind CSS v4**
- Custom SVG scientific visualizations (`src/viz/`)
- Deterministic coupled dynamical ODE + Bayesian quadrature engine (`src/engine/`)
