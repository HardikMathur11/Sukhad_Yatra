import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/Layout/AppShell';
import { StartupSplash } from './components/StartupSplash';
import { CardSkeleton } from './components/ui';
import { AboutPage } from './pages/AboutPage';
import { AddConnectionPage } from './pages/AddConnectionPage';
import { ConnectionProtectionPage } from './pages/ConnectionProtectionPage';
import { DelayHistoryPage } from './pages/DelayHistoryPage';
import { EscapePlanPage } from './pages/EscapePlanPage';
import { FeaturesPage } from './pages/FeaturesPage';
import { FogReplayPage } from './pages/FogReplayPage';
import { FindTrainsPage } from './pages/FindTrainsPage';
import { HomePage } from './pages/HomePage';
import { LiveAlertsPage } from './pages/LiveAlertsPage';
import { MyJourneyPage } from './pages/MyJourneyPage';
import { NightSafetyPage } from './pages/NightSafetyPage';
import { PickupModePage } from './pages/PickupModePage';
import { PlanBPage } from './pages/PlanBPage';
import { PlatformWatchPage } from './pages/PlatformWatchPage';
import { PnrAssistantPage } from './pages/PnrAssistantPage';
import { RefundAssistantPage } from './pages/RefundAssistantPage';
import { SettingsHelpPage } from './pages/SettingsHelpPage';
import { WinterBufferPage } from './pages/WinterBufferPage';

const CoachPlatform3DPage = lazy(() =>
  import('./pages/CoachPlatform3DPage').then((m) => ({ default: m.CoachPlatform3DPage }))
);

export default function App() {
  return (
    <BrowserRouter>
      <StartupSplash />
      <Routes>
        <Route path="/share/:token" element={<PickupModePage standalone />} />
        <Route path="/p/:token" element={<PickupModePage standalone />} />

        <Route
          path="/*"
          element={
            <AppShell>
              <Suspense fallback={<CardSkeleton />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/add-connection" element={<AddConnectionPage />} />
                  <Route path="/edit-connection/:id" element={<AddConnectionPage />} />
                  <Route path="/my-journey" element={<MyJourneyPage />} />
                  <Route path="/protection" element={<ConnectionProtectionPage />} />
                  <Route path="/plan-b" element={<PlanBPage />} />
                  <Route path="/escape-plan" element={<EscapePlanPage />} />
                  <Route path="/pnr" element={<PnrAssistantPage />} />
                  <Route path="/platform-watch" element={<PlatformWatchPage />} />
                  <Route path="/alerts" element={<LiveAlertsPage />} />
                  <Route path="/pickup" element={<PickupModePage />} />
                  <Route path="/refund" element={<RefundAssistantPage />} />
                  <Route path="/night-safety" element={<NightSafetyPage />} />
                  <Route path="/delay-history" element={<DelayHistoryPage />} />
                  <Route path="/winter-buffer" element={<WinterBufferPage />} />
                  <Route path="/fog-replay" element={<FogReplayPage />} />
                <Route path="/trains" element={<FindTrainsPage />} />
                  <Route path="/coach-3d" element={<CoachPlatform3DPage />} />
                  <Route path="/features" element={<FeaturesPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/settings" element={<SettingsHelpPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
