import React, {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_INTERVENTIONS,
  DEFAULT_MECHANISM_OVERRIDES,
  EPISTEMIC_MILESTONES,
  EVIDENCE_ITEMS,
} from '../engine/data';
import {
  BeliefHistoryPoint,
  computeBeliefHistorySeries,
  runEnsembleSimulation,
} from '../engine/simulation';
import {
  CausalNodeId,
  EnsembleResult,
  InterventionState,
  MechanismOverrides,
  ModelId,
  ObservableKey,
  WorkspaceTab,
} from '../engine/types';

export interface MeridianContextValue {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  jumpToSection: (tab: WorkspaceTab) => void;

  epistemicQuarter: number;
  setEpistemicQuarter: (q: number) => void;
  compareQuarter: number | null;
  setCompareQuarter: (q: number | null) => void;
  isReplaying: boolean;
  toggleReplay: () => void;

  evidenceWeights: Record<string, number>;
  setEvidenceWeight: (id: string, weight: number) => void;
  toggleEvidenceKnockout: (id: string) => void;
  resetEvidenceWeights: () => void;

  interventions: Record<string, InterventionState>;
  updateIntervention: (id: string, patch: Partial<InterventionState>) => void;
  applyInterventionPreset: (preset: 'none' | 'alignment_first' | 'treaty_brake' | 'comprehensive') => void;
  resetInterventions: () => void;

  mechanisms: MechanismOverrides;
  updateMechanisms: (patch: Partial<MechanismOverrides>) => void;
  resetMechanisms: () => void;

  customModelWeights: Record<ModelId, number> | null;
  setCustomModelWeights: (w: Record<ModelId, number> | null) => void;

  selectedObservable: ObservableKey;
  setSelectedObservable: (obs: ObservableKey) => void;

  selectedNodeId: CausalNodeId;
  setSelectedNodeId: (node: CausalNodeId) => void;

  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  inspectorFilterNode: CausalNodeId | null;
  setInspectorFilterNode: (node: CausalNodeId | null) => void;
  focusedEvidenceId: string | null;
  setFocusedEvidenceId: (id: string | null) => void;
  inspectNodeEvidence: (node: CausalNodeId) => void;
  inspectEvidenceItem: (id: string) => void;

  methodologyOpen: boolean;
  setMethodologyOpen: (open: boolean) => void;
  shareQrOpen: boolean;
  setShareQrOpen: (open: boolean) => void;
  timeMachineOpen: boolean;
  setTimeMachineOpen: (open: boolean) => void;
  technicalMode: boolean;
  setTechnicalMode: (tech: boolean) => void;

  // Derived simulation results
  baselineResult: EnsembleResult;
  activeResult: EnsembleResult;
  compareResult: EnsembleResult | null;
  beliefHistory: BeliefHistoryPoint[];

  hasActiveInterventions: boolean;
  activeInterventionCount: number;
  knockedOutCount: number;
  reweightedCount: number;
  hasMechanismPerturbations: boolean;
}

const MeridianContext = createContext<MeridianContextValue | null>(null);

// Separate lightweight context for scroll-spy active chapter so scrolling NEVER re-renders heavy SVG chapters!
interface ActiveChapterContextValue {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  jumpToSection: (tab: WorkspaceTab) => void;
}
const ActiveChapterContext = createContext<ActiveChapterContextValue | null>(null);

export function useActiveChapter(): ActiveChapterContextValue {
  const ctx = useContext(ActiveChapterContext);
  if (!ctx) throw new Error('useActiveChapter must be used inside MeridianProvider');
  return ctx;
}

const VALID_TABS: WorkspaceTab[] = [
  'observatory',
  'mechanisms',
  'disagreement',
  'interventions',
  'history',
];

function getInitialTabFromUrl(): WorkspaceTab {
  if (typeof window === 'undefined') return 'observatory';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param && VALID_TABS.includes(param as WorkspaceTab)) {
    return param as WorkspaceTab;
  }
  return 'observatory';
}

export const MeridianProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(getInitialTabFromUrl);

  const jumpToSection = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    const el = document.getElementById(`chapter-${tab}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Scroll to deep-linked ?tab=... section once on initial mount
  useEffect(() => {
    const initial = getInitialTabFromUrl();
    if (initial !== 'observatory') {
      window.setTimeout(() => {
        const el = document.getElementById(`chapter-${initial}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, []);
  const [epistemicQuarter, setEpistemicQuarter] = useState<number>(2026.95);
  const [compareQuarter, setCompareQuarter] = useState<number | null>(null);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);

  const [evidenceWeights, setEvidenceWeights] = useState<Record<string, number>>({});
  const [interventions, setInterventions] =
    useState<Record<string, InterventionState>>(DEFAULT_INTERVENTIONS);
  const [mechanisms, setMechanisms] = useState<MechanismOverrides>(DEFAULT_MECHANISM_OVERRIDES);
  const [customModelWeights, setCustomModelWeights] = useState<Record<ModelId, number> | null>(
    null
  );

  const [selectedObservable, setSelectedObservable] = useState<ObservableKey>('rEff');
  const [selectedNodeId, setSelectedNodeId] = useState<CausalNodeId>('rsi_gain');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [inspectorFilterNode, setInspectorFilterNode] = useState<CausalNodeId | null>(null);
  const [focusedEvidenceId, setFocusedEvidenceId] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState<boolean>(false);
  const [shareQrOpen, setShareQrOpen] = useState<boolean>(false);
  const [timeMachineOpen, setTimeMachineOpen] = useState<boolean>(false);
  const [technicalMode, setTechnicalMode] = useState<boolean>(false);

  // Keyboard shortcuts 1-5 for tabs, 'e' for evidence, 'q' for QR, 't' for technical notation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === '1') jumpToSection('observatory');
      else if (e.key === '2') jumpToSection('mechanisms');
      else if (e.key === '3') jumpToSection('disagreement');
      else if (e.key === '4') jumpToSection('interventions');
      else if (e.key === '5') jumpToSection('history');
      else if (e.key === 'e' || e.key === 'E') setInspectorOpen((v) => !v);
      else if (e.key === 'q' || e.key === 'Q') setShareQrOpen((v) => !v);
      else if (e.key === 't' || e.key === 'T') setTechnicalMode((v) => !v);
      else if (e.key === 'Escape') {
        setMethodologyOpen(false);
        setShareQrOpen(false);
        setInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpToSection]);

  // Epistemic time-machine playback
  useEffect(() => {
    if (!isReplaying) return;
    const timer = window.setInterval(() => {
      setEpistemicQuarter((prev) => {
        const idx = EPISTEMIC_MILESTONES.findIndex((m) => m.quarter > prev + 0.005);
        if (idx === -1) {
          setIsReplaying(false);
          return 2026.95;
        }
        return EPISTEMIC_MILESTONES[idx].quarter;
      });
    }, 1150);
    return () => window.clearInterval(timer);
  }, [isReplaying]);

  const toggleReplay = useCallback(() => {
    setIsReplaying((playing) => {
      if (!playing) {
        // If already at live present, restart from 2023 Q4
        setEpistemicQuarter((cur) => (cur >= 2026.9 ? EPISTEMIC_MILESTONES[0].quarter : cur));
        return true;
      }
      return false;
    });
  }, []);

  const setEvidenceWeight = useCallback((id: string, weight: number) => {
    setEvidenceWeights((prev) => {
      const next = { ...prev };
      if (Math.abs(weight - 1.0) < 0.01) {
        delete next[id];
      } else {
        next[id] = Number(weight.toFixed(2));
      }
      return next;
    });
  }, []);

  const toggleEvidenceKnockout = useCallback((id: string) => {
    setEvidenceWeights((prev) => {
      const cur = prev[id] ?? 1.0;
      const next = { ...prev };
      if (cur < 0.05) {
        delete next[id];
      } else {
        next[id] = 0;
      }
      return next;
    });
  }, []);

  const resetEvidenceWeights = useCallback(() => setEvidenceWeights({}), []);

  const updateIntervention = useCallback((id: string, patch: Partial<InterventionState>) => {
    setInterventions((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  }, []);

  const resetInterventions = useCallback(() => setInterventions(DEFAULT_INTERVENTIONS), []);

  const applyInterventionPreset = useCallback(
    (preset: 'none' | 'alignment_first' | 'treaty_brake' | 'comprehensive') => {
      if (preset === 'none') {
        setInterventions(DEFAULT_INTERVENTIONS);
        return;
      }
      const next: Record<string, InterventionState> = JSON.parse(
        JSON.stringify(DEFAULT_INTERVENTIONS)
      );
      if (preset === 'alignment_first') {
        next.automated_alignment_surge = { ...next.automated_alignment_surge, enabled: true, intensity: 85, onsetYear: 2027.0 };
        next.independent_red_teaming = { ...next.independent_red_teaming, enabled: true, intensity: 75, onsetYear: 2027.0 };
        next.defensive_bio_cyber_shield = { ...next.defensive_bio_cyber_shield, enabled: true, intensity: 80, onsetYear: 2027.0 };
      } else if (preset === 'treaty_brake') {
        next.eval_gated_thresholds = { ...next.eval_gated_thresholds, enabled: true, intensity: 80, onsetYear: 2027.5 };
        next.compute_growth_cap = { ...next.compute_growth_cap, enabled: true, intensity: 75, onsetYear: 2027.5 };
        next.weight_security_provenance = { ...next.weight_security_provenance, enabled: true, intensity: 85, onsetYear: 2027.25 };
      } else if (preset === 'comprehensive') {
        next.automated_alignment_surge = { ...next.automated_alignment_surge, enabled: true, intensity: 80, onsetYear: 2027.0 };
        next.eval_gated_thresholds = { ...next.eval_gated_thresholds, enabled: true, intensity: 65, onsetYear: 2027.5 };
        next.independent_red_teaming = { ...next.independent_red_teaming, enabled: true, intensity: 80, onsetYear: 2027.0 };
        next.weight_security_provenance = { ...next.weight_security_provenance, enabled: true, intensity: 85, onsetYear: 2027.25 };
        next.defensive_bio_cyber_shield = { ...next.defensive_bio_cyber_shield, enabled: true, intensity: 85, onsetYear: 2027.0 };
      }
      setInterventions(next);
    },
    []
  );

  const updateMechanisms = useCallback((patch: Partial<MechanismOverrides>) => {
    setMechanisms((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetMechanisms = useCallback(() => setMechanisms(DEFAULT_MECHANISM_OVERRIDES), []);

  const inspectNodeEvidence = useCallback((node: CausalNodeId) => {
    setSelectedNodeId(node);
    setInspectorFilterNode(node);
    setFocusedEvidenceId(null);
    setInspectorOpen(true);
  }, []);

  const inspectEvidenceItem = useCallback((id: string) => {
    setInspectorFilterNode(null);
    setFocusedEvidenceId(id);
    setInspectorOpen(true);
  }, []);

  const activeInterventionCount = useMemo(
    () => Object.values(interventions).filter((i) => i.enabled).length,
    [interventions]
  );
  const hasActiveInterventions = activeInterventionCount > 0;

  const knockedOutCount = useMemo(
    () =>
      EVIDENCE_ITEMS.filter(
        (ev) => ev.quarter <= epistemicQuarter + 1e-6 && (evidenceWeights[ev.id] ?? 1) < 0.05
      ).length,
    [evidenceWeights, epistemicQuarter]
  );

  const reweightedCount = useMemo(
    () => Object.keys(evidenceWeights).length,
    [evidenceWeights]
  );

  const hasMechanismPerturbations = useMemo(() => {
    return (
      Math.abs(mechanisms.alphaDelta) > 0.001 ||
      Math.abs(mechanisms.ideaBetaDelta) > 0.001 ||
      Math.abs(mechanisms.verificationFrictionDelta) > 0.001 ||
      Math.abs(mechanisms.computeGrowthMultiplier - 1.0) > 0.01 ||
      Math.abs(mechanisms.syntheticRlMultiplier - 1.0) > 0.01 ||
      Math.abs(mechanisms.alignmentAllocationPct - 12) > 0.5
    );
  }, [mechanisms]);

  // Use React 19 concurrent useDeferredValue so continuous slider drags stay 60fps & interruptible
  const deferredEvidenceWeights = useDeferredValue(evidenceWeights);
  const deferredInterventions = useDeferredValue(interventions);
  const deferredMechanisms = useDeferredValue(mechanisms);
  const deferredCustomWeights = useDeferredValue(customModelWeights);

  const baselineResult = useMemo(
    () =>
      runEnsembleSimulation({
        epistemicQuarter,
        evidenceWeights: deferredEvidenceWeights,
        interventions: DEFAULT_INTERVENTIONS,
        mechanisms: deferredMechanisms,
        customModelWeights: deferredCustomWeights,
      }),
    [epistemicQuarter, deferredEvidenceWeights, deferredMechanisms, deferredCustomWeights]
  );

  const activeResult = useMemo(() => {
    if (!hasActiveInterventions) return baselineResult;
    return runEnsembleSimulation({
      epistemicQuarter,
      evidenceWeights: deferredEvidenceWeights,
      interventions: deferredInterventions,
      mechanisms: deferredMechanisms,
      customModelWeights: deferredCustomWeights,
    });
  }, [
    hasActiveInterventions,
    baselineResult,
    epistemicQuarter,
    deferredEvidenceWeights,
    deferredInterventions,
    deferredMechanisms,
    deferredCustomWeights,
  ]);

  const compareResult = useMemo(() => {
    if (compareQuarter === null) return null;
    return runEnsembleSimulation({
      epistemicQuarter: compareQuarter,
      evidenceWeights: deferredEvidenceWeights,
      interventions: DEFAULT_INTERVENTIONS,
      mechanisms: DEFAULT_MECHANISM_OVERRIDES,
      customModelWeights: null,
    });
  }, [compareQuarter, deferredEvidenceWeights]);

  const beliefHistory = useMemo(
    () => computeBeliefHistorySeries(deferredEvidenceWeights, EPISTEMIC_MILESTONES),
    [deferredEvidenceWeights]
  );

  // Memoize core context WITHOUT activeTab dependency so scrolling past chapters triggers ZERO chart re-renders!
  const activeChapterValue = useMemo(
    () => ({ activeTab, setActiveTab, jumpToSection }),
    [activeTab, jumpToSection]
  );

  const value = useMemo<MeridianContextValue>(
    () => ({
      activeTab: 'observatory',
      setActiveTab,
      jumpToSection,
      epistemicQuarter,
      setEpistemicQuarter,
      compareQuarter,
      setCompareQuarter,
      isReplaying,
      toggleReplay,
      evidenceWeights,
      setEvidenceWeight,
      toggleEvidenceKnockout,
      resetEvidenceWeights,
      interventions,
      updateIntervention,
      applyInterventionPreset,
      resetInterventions,
      mechanisms,
      updateMechanisms,
      resetMechanisms,
      customModelWeights,
      setCustomModelWeights,
      selectedObservable,
      setSelectedObservable,
      selectedNodeId,
      setSelectedNodeId,
      inspectorOpen,
      setInspectorOpen,
      inspectorFilterNode,
      setInspectorFilterNode,
      focusedEvidenceId,
      setFocusedEvidenceId,
      inspectNodeEvidence,
      inspectEvidenceItem,
      methodologyOpen,
      setMethodologyOpen,
      shareQrOpen,
      setShareQrOpen,
      timeMachineOpen,
      setTimeMachineOpen,
      technicalMode,
      setTechnicalMode,
      baselineResult,
      activeResult,
      compareResult,
      beliefHistory,
      hasActiveInterventions,
      activeInterventionCount,
      knockedOutCount,
      reweightedCount,
      hasMechanismPerturbations,
    }),
    [
      setActiveTab,
      jumpToSection,
      epistemicQuarter,
      compareQuarter,
      isReplaying,
      toggleReplay,
      evidenceWeights,
      setEvidenceWeight,
      toggleEvidenceKnockout,
      resetEvidenceWeights,
      interventions,
      updateIntervention,
      applyInterventionPreset,
      resetInterventions,
      mechanisms,
      updateMechanisms,
      resetMechanisms,
      customModelWeights,
      selectedObservable,
      selectedNodeId,
      inspectorOpen,
      inspectorFilterNode,
      focusedEvidenceId,
      inspectNodeEvidence,
      inspectEvidenceItem,
      methodologyOpen,
      shareQrOpen,
      timeMachineOpen,
      technicalMode,
      baselineResult,
      activeResult,
      compareResult,
      beliefHistory,
      hasActiveInterventions,
      activeInterventionCount,
      knockedOutCount,
      reweightedCount,
      hasMechanismPerturbations,
    ]
  );

  return (
    <ActiveChapterContext.Provider value={activeChapterValue}>
      <MeridianContext.Provider value={value}>{children}</MeridianContext.Provider>
    </ActiveChapterContext.Provider>
  );
};

export function useMeridian(): MeridianContextValue {
  const ctx = useContext(MeridianContext);
  if (!ctx) throw new Error('useMeridian must be used inside MeridianProvider');
  return ctx;
}
