import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Info, Link2, Receipt, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import { useTranslation } from '../hooks/useTranslation';
import { fogApiClient } from '../services/fogApiClient';

export const PnrAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [pnrA, setPnrA] = useState('');
  const [pnrB, setPnrB] = useState('');
  const [bookingMode, setBookingMode] = useState<'SINGLE_LINKED' | 'TWO_SEPARATE'>('TWO_SEPARATE');
  const [checked, setChecked] = useState(false);
  const [pnrApiResult, setPnrApiResult] = useState<any | null>(null);
  const [pnrLoading, setPnrLoading] = useState(false);

  const validA = /^\d{10}$/.test(pnrA.trim());
  const validB = bookingMode === 'SINGLE_LINKED' ? true : /^\d{10}$/.test(pnrB.trim());
  const isLinked =
    bookingMode === 'SINGLE_LINKED' ||
    (validA && validB && pnrA.trim() === pnrB.trim());

  const handleCheckPnr = async () => {
    setChecked(true);
    if (!validA) return;
    setPnrLoading(true);
    try {
      const res = await fogApiClient.lookupPnr(
        pnrA.trim(),
        bookingMode === 'TWO_SEPARATE' && pnrB.trim() ? pnrB.trim() : undefined
      );
      setPnrApiResult(res);
    } catch {
      setPnrApiResult(null);
    } finally {
      setPnrLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 fm-animate-page">
      <div className="space-y-1.5">
        <Badge tone="blue">Ticket &amp; TDR Rules</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.pnrAssistant.title}
        </h1>
        <p className="text-sm text-[var(--fm-text-secondary)]">{t.features.pnrAssistant.desc}</p>
      </div>

      {/* Honest Data Disclaimer */}
      <Card padding="sm" className="bg-[#1B5698]/6 border-[#1B5698]/25 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#1B5698] shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--fm-text-secondary)] leading-relaxed">
          <strong className="text-[var(--fm-text)]">No Fake Live IRCTC Data:</strong> Sukhad Yatra
          validates your 10-digit PNR format and classifies whether your onward leg has linked-ticket
          protection or requires separate cancellation / TDR rules. It does not invent live passenger
          chart status.
        </p>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="md" className="space-y-4">
          <h2 className="text-base font-bold text-[var(--fm-text)]">Check Ticket Relationship</h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setBookingMode('TWO_SEPARATE');
                setChecked(false);
              }}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                bookingMode === 'TWO_SEPARATE'
                  ? 'bg-[#C62828] border-[#C62828] text-white'
                  : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)]'
              }`}
            >
              2 Separate PNRs
            </button>
            <button
              type="button"
              onClick={() => {
                setBookingMode('SINGLE_LINKED');
                setChecked(false);
              }}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                bookingMode === 'SINGLE_LINKED'
                  ? 'bg-[#176B52] border-[#176B52] text-white'
                  : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)]'
              }`}
            >
              Linked / Single PNR
            </button>
          </div>

          <div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828] mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#C62828]" aria-hidden="true" />
              {t.common.trainA} — 10-digit PNR
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={pnrA}
              onChange={(e) => setPnrA(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 10 digits"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#C62828]"
            />
          </div>

          {bookingMode === 'TWO_SEPARATE' && (
            <div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5698] mb-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1B5698]" aria-hidden="true" />
                {t.common.trainB} — 10-digit PNR
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pnrB}
                onChange={(e) => setPnrB(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 10 digits"
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular bg-[var(--fm-surface)] text-[var(--fm-text)] border border-[var(--fm-border)] rounded-xl focus:outline-none focus:border-[#1B5698]"
              />
            </div>
          )}

          <Button
            type="button"
            className="w-full"
            onClick={handleCheckPnr}
            loading={pnrLoading}
          >
            {pnrLoading ? 'Checking PNR...' : 'Classify Connection Rules'}
          </Button>

          {pnrApiResult?.legA && (
            <div className="p-3 rounded-xl bg-[#1B5698]/6 border border-[#1B5698]/25 text-xs text-[var(--fm-text)] space-y-1">
              <div className="font-semibold text-[#1B5698]">
                Live Lookup ({pnrApiResult.source}): Train {pnrApiResult.legA.trainNumber} (
                {pnrApiResult.legA.from} → {pnrApiResult.legA.to})
              </div>
              <div>
                Status:{' '}
                <span className="font-mono-tabular font-semibold">{pnrApiResult.legA.status}</span>{' '}
                · Class {pnrApiResult.legA.class}
              </div>
            </div>
          )}
        </Card>

        <Card
          padding="md"
          className={`space-y-4 border-t-2 ${isLinked ? 'border-t-[#16865D]' : 'border-t-[#D98218]'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link2 className={`w-4 h-4 ${isLinked ? 'text-[#16865D]' : 'text-[#D98218]'}`} />
              <h2 className="text-base font-bold text-[var(--fm-text)]">
                {isLinked ? 'Linked Journey Rule' : 'Separate Tickets Rule'}
              </h2>
            </div>
            <Badge tone={isLinked ? 'safe' : 'risky'}>
              {isLinked ? 'Protected Leg' : 'Independent Legs'}
            </Badge>
          </div>

          {checked && (!validA || !validB) ? (
            <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/25 text-xs font-medium text-[#C62828]">
              Please enter valid 10-digit numeric PNR numbers to verify format.
            </div>
          ) : (
            <div className="space-y-3 text-xs text-[var(--fm-text-secondary)] leading-relaxed">
              {isLinked ? (
                <p>
                  When both trains are booked under a linked connecting PNR arrangement, Indian
                  Railways rules generally permit full refund of the unperformed onward leg via TDR /
                  Station Master endorsement within 3 hours if Train A delay causes the miss.
                </p>
              ) : (
                <p>
                  With two separate PNRs, Indian Railways treats Train B independently. Train B does
                  not wait for Train A, and missed-connection refunds are not automatic—monitor slack
                  early and cancel or file TDR before policy deadlines if Train A falls behind.
                </p>
              )}

              <div className="p-3 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#1B5698] shrink-0 mt-0.5" />
                <span>
                  Ready to monitor this connection? Enter your Train A and Train B schedules in Plan
                  Journey.
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  size="sm"
                  onClick={() => navigate('/add-connection')}
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                >
                  {t.features.addConnection.title}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/refund')}
                  leftIcon={<Receipt className="w-3.5 h-3.5 text-[#C62828]" />}
                >
                  {t.features.refundAssistant.title}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
