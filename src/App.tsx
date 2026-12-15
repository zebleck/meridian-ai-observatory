import React from 'react';
import { EpistemicRibbon } from './components/EpistemicRibbon';
import { EvidenceInspector } from './components/EvidenceInspector';
import { MethodologyModal } from './components/MethodologyModal';
import { ShareQrModal } from './components/ShareQrModal';
import { TopBar } from './components/TopBar';
import { MeridianProvider, useMeridian } from './state/MeridianContext';
import { DisagreementView } from './views/DisagreementView';
import { HistoryView } from './views/HistoryView';
import { InterventionsView } from './views/InterventionsView';
import { MechanismsView } from './views/MechanismsView';
import { ObservatoryView } from './views/ObservatoryView';

const MeridianWorkspace: React.FC = () => {
  const { activeTab, inspectorOpen, setMethodologyOpen } = useMeridian();

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#16181D]">
      <TopBar />
      <EpistemicRibbon />

      <main
        className={`mx-auto max-w-[1440px] px-4 py-6 transition-all duration-200 ${
          inspectorOpen ? 'lg:pr-[456px]' : ''
        }`}
      >
        {activeTab === 'observatory' && <ObservatoryView />}
        {activeTab === 'mechanisms' && <MechanismsView />}
        {activeTab === 'disagreement' && <DisagreementView />}
        {activeTab === 'interventions' && <InterventionsView />}
        {activeTab === 'history' && <HistoryView />}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DFD7] pt-4 pb-6 text-[11px] text-[#7B8190]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-sci font-semibold text-[#525866]">MERIDIAN v4.18</span>
            <span>·</span>
            <span>
              Interactive Scientific Prototype — All telemetry, studies, and posteriors are realistic illustrative data.
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono-sci text-[10.5px]">
            <span>[1–5] Tabs · [T] Math Notation · [E] Studies · [Q] QR</span>
            <button
              onClick={() => setMethodologyOpen(true)}
              className="text-[#1B4D89] hover:underline"
            >
              Methodology &amp; Data Notice
            </button>
          </div>
        </footer>
      </main>

      <EvidenceInspector />
      <MethodologyModal />
      <ShareQrModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MeridianProvider>
      <MeridianWorkspace />
    </MeridianProvider>
  );
};

export default App;
