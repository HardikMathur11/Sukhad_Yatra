import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { JourneyCard } from '../components/JourneyCard';
import { Button, Card, Modal } from '../components/ui';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { ConnectionJourney } from '../types/fogMode';

type JourneyFilterTab = 'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

function classifyJourneyBucket(j: ConnectionJourney): 'ACTIVE' | 'COMPLETED' | 'CANCELLED' {
  if (j.trainA.runningStatus === 'CANCELLED' || j.trainB.runningStatus === 'CANCELLED') {
    return 'CANCELLED';
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (j.journeyDate && j.journeyDate < todayStr) {
    return 'COMPLETED';
  }
  return 'ACTIVE';
}

export const MyJourneyPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, setActiveJourney, addJourney, updateJourney, deleteJourney } =
    useFogModeStore();
  const { t } = useTranslation();

  const [tab, setTab] = useState<JourneyFilterTab>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const res = { ALL: journeys.length, ACTIVE: 0, COMPLETED: 0, CANCELLED: 0 };
    for (const j of journeys) {
      res[classifyJourneyBucket(j)] += 1;
    }
    return res;
  }, [journeys]);

  const filteredJourneys = useMemo(() => {
    if (tab === 'ALL') return journeys;
    return journeys.filter((j) => classifyJourneyBucket(j) === tab);
  }, [journeys, tab]);

  if (journeys.length === 0) {
    return (
      <div className="space-y-8 fm-animate-page">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
              {t.features.myJourney.title}
            </h1>
            <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
              {t.features.myJourney.desc}
            </p>
          </div>
        </div>
        <EmptyConnectionState />
      </div>
    );
  }

  const pendingDeleteJourney = journeys.find((j) => j.id === confirmDeleteId) ?? null;

  return (
    <div className="space-y-8 fm-animate-page">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
            {t.features.myJourney.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
            {t.features.myJourney.desc}
          </p>
        </div>
        <Button
          onClick={() => navigate('/add-connection')}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {t.features.addConnection.title}
        </Button>
      </div>

      {/* Category Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] flex-wrap">
        {(
          [
            { id: 'ALL', label: `All (${counts.ALL})` },
            { id: 'ACTIVE', label: `Upcoming (${counts.ACTIVE})` },
            { id: 'COMPLETED', label: `Past (${counts.COMPLETED})` },
            { id: 'CANCELLED', label: `Cancelled (${counts.CANCELLED})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#176B52] text-white'
                : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Spacious Card Grid */}
      {filteredJourneys.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2">
          <p className="text-sm font-bold text-[var(--fm-text)]">
            No {tab === 'ACTIVE' ? 'upcoming' : tab.toLowerCase()} trips right now
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            Switch tabs or add a new train trip to track it here.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredJourneys.map((j) => (
            <JourneyCard
              key={j.id}
              journey={j}
              bucket={classifyJourneyBucket(j)}
              isActive={j.id === activeJourneyId}
              onView={(id) => {
                setActiveJourney(id);
                navigate('/protection');
              }}
              onPlanB={(id) => {
                setActiveJourney(id);
                navigate('/plan-b');
              }}
              onEscapePlan={(id) => {
                setActiveJourney(id);
                navigate('/escape-plan');
              }}
              onEdit={(id) => navigate(`/edit-connection/${id}`)}
              onDuplicate={(orig) =>
                addJourney({
                  ...orig,
                  id: `conn-${Date.now()}`,
                  label: `${orig.label} (Copy)`,
                  shareToken: `fm-${Math.random().toString(36).slice(2, 10)}`,
                })
              }
              onToggleAlerts={(id, next) => updateJourney(id, { inAppAlerts: next })}
              onRequestDelete={(id) => setConfirmDeleteId(id)}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(pendingDeleteJourney)}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Trip"
        subtitle="Remove this train trip from your saved list?"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (pendingDeleteJourney) deleteJourney(pendingDeleteJourney.id);
                setConfirmDeleteId(null);
              }}
            >
              Delete Trip
            </Button>
          </>
        }
      >
        <p className="text-xs sm:text-sm text-[var(--fm-text-secondary)]">
          You are about to remove{' '}
          <strong className="text-[var(--fm-text)]">{pendingDeleteJourney?.label}</strong>. Any
          saved alerts for this trip will also be cleared.
        </p>
      </Modal>
    </div>
  );
};
