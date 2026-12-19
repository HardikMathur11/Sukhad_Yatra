import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { HeroSection } from '../components/home/HeroSection';
import { SmartToolsGrid } from '../components/home/SmartToolsGrid';
import { useFogModeStore } from '../store/useFogModeStore';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();

  const activeJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  return (
    <div className="space-y-12 fm-animate-page">
      <HeroSection
        activeJourney={activeJourney}
        onPlanJourney={() => navigate('/add-connection')}
        onExploreFeatures={() => navigate('/features')}
        onOpenActiveTrip={() => navigate('/protection')}
      />

      <SmartToolsGrid onNavigate={(to) => navigate(to)} />

      <div id="how-it-works">
        <ProtectionPromiseSection />
      </div>
    </div>
  );
};
