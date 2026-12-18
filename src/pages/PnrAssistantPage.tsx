import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Info, Link2, Receipt, ShieldCheck } from 'lucide-react';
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

  const validA = /^\d{10}$/.test(pnrA.trim());
  const validB = bookingMode === 'SINGLE_LINKED' ? true : /^\d{10}$/.test(pnrB.trim());
  const isLinked =
    bookingMode === 'SINGLE_LINKED' ||
    (validA && validB && pnrA.trim() === pnrB.trim());

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.pnrAssistant.title}</h1>
        <p className="text-sm text-[#757982] mt-1">{t.features.pnrAssistant.desc}</p>
      </div>

      {/* Honest Data Disclaimer */}
      <div className="p-4 rounded-xl bg-white border border-[#E3E5EA] flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#EB5E4C] shrink-0 mt-0.5" />
        <p className="text-xs text-[#52565E] leading-relaxed">
          <strong className="text-[#1E2022]">No Fake Live IRCTC Data:</strong> Fog Mode validates your
          10-digit PNR format and classifies whether your onward leg has linked-ticket protection or
          requires separate cancellation / TDR rules. It does not invent live passenger chart status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-[#1E2022]">Check Ticket Relationship</h2>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setBookingMode('TWO_SEPARATE');
                setChecked(false);
              }}
              className={`flex-1 py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                bookingMode === 'TWO_SEPARATE'
                  ? 'bg-[#F06A54] border-[#F06A54] text-white'
                  : 'bg-white border-[#E3E5EA] text-[#1E2022]'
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
              className={`flex-1 py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                bookingMode === 'SINGLE_LINKED'
                  ? 'bg-[#F06A54] border-[#F06A54] text-white'
                  : 'bg-white border-[#E3E5EA] text-[#1E2022]'
              }`}
            >
              Linked / Single PNR
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
              {t.common.trainA} — 10-digit PNR
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={pnrA}
              onChange={(e) => setPnrA(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 10 digits"
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
            />
          </div>

          {bookingMode === 'TWO_SEPARATE' && (
            <div>
              <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                {t.common.trainB} — 10-digit PNR
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pnrB}
                onChange={(e) => setPnrB(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 10 digits"
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckPnr}
            disabled={pnrLoading}
            className="w-full py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {pnrLoading ? 'Checking PNR...' : 'Classify Connection Rules'}
          </button>
          {pnrApiResult?.legA && (
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E3E5EA] text-xs text-[#1E2022] space-y-1">
              <div className="font-semibold">
                Live Lookup ({pnrApiResult.source}): Train {pnrApiResult.legA.trainNumber} ({pnrApiResult.legA.from} → {pnrApiResult.legA.to})
              </div>
              <div>
                Status: <span className="font-mono-tabular font-semibold">{pnrApiResult.legA.status}</span> · Class {pnrApiResult.legA.class}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#EB5E4C]" />
            <h2 className="text-base font-bold text-[#1E2022]">
              {isLinked ? 'Linked Journey Rule' : 'Separate Tickets Rule'}
            </h2>
          </div>

          {checked && (!validA || !validB) ? (
            <div className="p-3 rounded-lg bg-[#D93829]/10 border border-[#D93829]/30 text-xs text-[#B8281B]">
              Please enter valid 10-digit numeric PNR numbers to verify format.
            </div>
          ) : (
            <div className="space-y-3 text-xs text-[#52565E] leading-relaxed">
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

              <div className="p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#1E73BE] shrink-0 mt-0.5" />
                <span>
                  Ready to monitor this connection? Enter your Train A and Train B schedules in Add
                  Connection.
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/add-connection')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t.features.addConnection.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/refund')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-[#1E2022] text-xs font-semibold cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#EB5E4C]" />
                  <span>{t.features.refundAssistant.title}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
