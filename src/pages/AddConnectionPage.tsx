import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Mail,
  ShieldCheck,
  Sparkles,
  Train,
} from 'lucide-react';
import {
  INDIAN_STATION_SUGGESTIONS,
  MOCK_TRAIN_SCHEDULES,
} from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { fogApiClient } from '../services/fogApiClient';
import {
  ConnectionJourney,
  MockTrainSchedule,
  TicketRelationship,
  TrainLeg,
  TransferProfileId,
} from '../types/fogMode';
import {
  evaluateConnection,
  generateShareToken,
  getStatusMeta,
  isPeakWinterMonth,
  isValidEmail,
  stationsMatch,
  TRANSFER_PROFILE_MINUTES,
} from '../utils/connectionEngine';

const WINTER_BUFFERS = [0, 10, 15, 20, 30] as const;
const SAFETY_MARGINS = [0, 5, 10, 15] as const;

type FieldErrors = Record<string, string>;

function splitLegacyTrainLabel(leg?: TrainLeg): { number: string; name: string } {
  if (!leg) return { number: '', name: '' };
  if (leg.trainNumber || leg.trainName) {
    return {
      number: leg.trainNumber ?? '',
      name: leg.trainName ?? '',
    };
  }
  const raw = (leg.trainNumberOrName ?? '').trim();
  const match = raw.match(/^(\d{4,6})\s+(.+)$/);
  if (match) {
    return { number: match[1], name: match[2] };
  }
  if (/^\d+$/.test(raw)) {
    return { number: raw, name: '' };
  }
  return { number: '', name: raw };
}

export const AddConnectionPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { journeys, settings, addJourney, updateJourney } = useFogModeStore();
  const { t, lang } = useTranslation();

  const existing = id ? journeys.find((j) => j.id === id) : undefined;
  const todayStr = new Date().toISOString().slice(0, 10);

  const initialTrainA = splitLegacyTrainLabel(existing?.trainA);
  const initialTrainB = splitLegacyTrainLabel(existing?.trainB);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Step 1: First Train (Train A) + Journey Date
  const [trainANumber, setTrainANumber] = useState(initialTrainA.number);
  const [trainAName, setTrainAName] = useState(initialTrainA.name);
  const [fromStationA, setFromStationA] = useState(existing?.trainA.fromStation ?? '');
  const [connectingStation, setConnectingStation] = useState(
    existing?.connectingStation ?? ''
  );
  const [journeyDate, setJourneyDate] = useState(existing?.journeyDate ?? todayStr);
  const [scheduledArrivalA, setScheduledArrivalA] = useState(
    existing?.trainA.scheduledTime ?? '15:50'
  );
  const [delayA, setDelayA] = useState<string>(
    existing ? String(existing.trainA.expectedDelayMinutes ?? 0) : '0'
  );
  const [platformA, setPlatformA] = useState(existing?.trainA.platform ?? 'Platform 1');

  // Step 2: Second Train (Train B)
  const [trainBNumber, setTrainBNumber] = useState(initialTrainB.number);
  const [trainBName, setTrainBName] = useState(initialTrainB.name);
  const [connectingStationB, setConnectingStationB] = useState(
    existing?.trainB.fromStation ?? existing?.connectingStation ?? ''
  );
  const [finalDestination, setFinalDestination] = useState(existing?.trainB.toStation ?? '');
  const [scheduledDepartureB, setScheduledDepartureB] = useState(
    existing?.trainB.scheduledTime ?? '16:55'
  );
  const [delayB, setDelayB] = useState<string>(
    existing ? String(existing.trainB.expectedDelayMinutes ?? 0) : '0'
  );
  const [platformB, setPlatformB] = useState(existing?.trainB.platform ?? 'Platform 3');
  const [trainBDate, setTrainBDate] = useState(existing?.journeyDate ?? todayStr);
  const [fetchingA, setFetchingA] = useState(false);
  const [fetchMsgA, setFetchMsgA] = useState('');
  const [fetchingB, setFetchingB] = useState(false);
  const [fetchMsgB, setFetchMsgB] = useState('');

  const handleFetchTrainA = async () => {
    const num = trainANumber.trim();
    if (!num) return;
    setFetchingA(true);
    setFetchMsgA('');
    try {
      const info = await fogApiClient.getTrainInfo(num);
      if (info?.name) setTrainAName(info.name);
      if (info?.fromName || info?.fromCode) {
        setFromStationA(info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode);
      }
      if (info?.toName || info?.toCode) {
        setConnectingStation(info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode);
      }
      if (info?.arrivalTime) setScheduledArrivalA(info.arrivalTime);
      if (info?.arrivalPlatform) setPlatformA(`Platform ${info.arrivalPlatform}`);
      setFetchMsgA('Details autofilled from RailRadar');
    } catch {
      setFetchMsgA('Could not fetch (check backend API)');
    } finally {
      setFetchingA(false);
    }
  };

  const handleFetchTrainB = async () => {
    const num = trainBNumber.trim();
    if (!num) return;
    setFetchingB(true);
    setFetchMsgB('');
    try {
      const info = await fogApiClient.getTrainInfo(num);
      if (info?.name) setTrainBName(info.name);
      if (info?.fromName || info?.fromCode) {
        setConnectingStationB(info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode);
      }
      if (info?.toName || info?.toCode) {
        setFinalDestination(info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode);
      }
      if (info?.departureTime) setScheduledDepartureB(info.departureTime);
      if (info?.departurePlatform) setPlatformB(`Platform ${info.departurePlatform}`);
      setFetchMsgB('Details autofilled from RailRadar');
    } catch {
      setFetchMsgB('Could not fetch (check backend API)');
    } finally {
      setFetchingB(false);
    }
  };

  useEffect(() => {
    const num = trainANumber.trim();
    if (!/^\d{5}$/.test(num)) return;
    let cancelled = false;
    fogApiClient
      .getTrainInfo(num)
      .then((info) => {
        if (cancelled || !info) return;
        if (info.name) setTrainAName(info.name);
        if (info.fromName || info.fromCode) setFromStationA(info.fromName || info.fromCode);
        if (info.toName || info.toCode) setConnectingStation(info.toName || info.toCode);
        if (info.arrivalTime) setScheduledArrivalA(info.arrivalTime);
        if (info.arrivalPlatform) setPlatformA(`Platform ${info.arrivalPlatform}`);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [trainANumber]);

  useEffect(() => {
    const num = trainBNumber.trim();
    if (!/^\d{5}$/.test(num)) return;
    let cancelled = false;
    fogApiClient
      .getTrainInfo(num)
      .then((info) => {
        if (cancelled || !info) return;
        if (info.name) setTrainBName(info.name);
        if (info.fromName || info.fromCode) setConnectingStationB(info.fromName || info.fromCode);
        if (info.toName || info.toCode) setFinalDestination(info.toName || info.toCode);
        if (info.departureTime) setScheduledDepartureB(info.departureTime);
        if (info.departurePlatform) setPlatformB(`Platform ${info.departurePlatform}`);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [trainBNumber]);

  // Step 3: Personal Transfer Profile
  const rawProfile = existing?.transferProfile ?? settings.defaultTransferProfile;
  const normalizedInitialProfile: 'fast' | 'normal' | 'luggage' | 'elderly' =
    rawProfile === 'fast' || rawProfile === 'normal' || rawProfile === 'luggage'
      ? rawProfile
      : rawProfile === 'wheelchair' || rawProfile === 'elderly'
        ? 'elderly'
        : 'normal';

  const [transferProfile, setTransferProfile] = useState<TransferProfileId>(
    normalizedInitialProfile
  );
  const [customTransferMins] = useState<number>(existing?.transferMinutes ?? 15);

  // Step 4: User Email & Safety Settings
  const [winterBuffer, setWinterBuffer] = useState<number>(
    existing?.winterBufferMinutes ?? settings.defaultWinterBufferMinutes
  );
  const [safetyMargin, setSafetyMargin] = useState<number>(
    existing?.safetyMarginMinutes ?? settings.defaultSafetyMarginMinutes
  );
  const [platformWalkMins, setPlatformWalkMins] = useState<number>(
    existing?.platformWalkMinutes ?? settings.defaultPlatformWalkMinutes
  );
  const [footbridgeMins, setFootbridgeMins] = useState<number>(
    existing?.footbridgeMinutes ?? settings.defaultFootbridgeMinutes
  );
  const [inAppAlerts, setInAppAlerts] = useState<boolean>(
    existing?.inAppAlerts ?? settings.inAppAlerts
  );
  const [emailAlerts, setEmailAlerts] = useState<boolean>(
    existing ? existing.emailAlerts : true
  );
  const [emailAddress, setEmailAddress] = useState<string>(
    existing?.emailAddress ?? settings.emailAddress ?? ''
  );
  const [ticketRelationship, setTicketRelationship] = useState<TicketRelationship>(
    existing?.ticketRelationship ?? 'SEPARATE'
  );

  const mockTrainAList = useMemo(
    () => MOCK_TRAIN_SCHEDULES.filter((item) => item.legRole === 'TRAIN_A'),
    []
  );

  const mockTrainBList = useMemo(() => {
    const allB = MOCK_TRAIN_SCHEDULES.filter((item) => item.legRole === 'TRAIN_B');
    if (!connectingStation.trim()) return allB;
    return [...allB].sort((a, b) => {
      const aMatch = stationsMatch(a.connectingStation, connectingStation) ? 0 : 1;
      const bMatch = stationsMatch(b.connectingStation, connectingStation) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [connectingStation]);

  const clearFieldError = (key: string) => {
    if (!fieldErrors[key]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const applyMockTrainA = (train: MockTrainSchedule) => {
    setTrainANumber(train.trainNumber);
    setTrainAName(train.trainName);
    setFromStationA(train.fromStation);
    setConnectingStation(train.connectingStation);
    if (!connectingStationB.trim()) {
      setConnectingStationB(train.connectingStation);
    }
    setScheduledArrivalA(train.scheduledTime);
    setPlatformA(train.platform);
    setError('');
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.trainANumber;
      delete next.trainAName;
      delete next.fromStationA;
      delete next.connectingStation;
      delete next.scheduledArrivalA;
      return next;
    });
  };

  const applyMockTrainB = (train: MockTrainSchedule) => {
    setTrainBNumber(train.trainNumber);
    setTrainBName(train.trainName);
    setConnectingStationB(train.connectingStation);
    setFinalDestination(train.toStation);
    setScheduledDepartureB(train.scheduledTime);
    setPlatformB(train.platform);
    setError('');
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.trainBNumber;
      delete next.trainBName;
      delete next.connectingStationB;
      delete next.finalDestination;
      delete next.scheduledDepartureB;
      return next;
    });
  };

  const handleTrainANumberChange = (value: string) => {
    const clean = value.replace(/\s+/g, '');
    setTrainANumber(clean);
    clearFieldError('trainANumber');
    const matched = mockTrainAList.find((tr) => tr.trainNumber === clean);
    if (matched) {
      applyMockTrainA(matched);
    }
  };

  const handleTrainBNumberChange = (value: string) => {
    const clean = value.replace(/\s+/g, '');
    setTrainBNumber(clean);
    clearFieldError('trainBNumber');
    const matched = mockTrainBList.find((tr) => tr.trainNumber === clean);
    if (matched) {
      applyMockTrainB(matched);
    }
  };

  const effectiveBaseTransfer =
    transferProfile === 'custom'
      ? Math.max(0, customTransferMins)
      : TRANSFER_PROFILE_MINUTES[transferProfile];

  const transferProfileOptions = [
    { id: 'fast' as const, label: t.wizard.fast, minutes: 10 },
    { id: 'normal' as const, label: t.wizard.normal, minutes: 15 },
    { id: 'luggage' as const, label: t.wizard.luggage, minutes: 20 },
    { id: 'elderly' as const, label: t.wizard.elderlyWheelchair, minutes: 25 },
  ];

  const selectedProfileOption =
    transferProfileOptions.find((opt) => opt.id === transferProfile) ??
    transferProfileOptions[1];

  const combinedTrainALabel = `${trainANumber.trim()} ${trainAName.trim()}`.trim();
  const combinedTrainBLabel = `${trainBNumber.trim()} ${trainBName.trim()}`.trim();

  const draftJourney: ConnectionJourney = {
    id: existing?.id ?? `conn-${Date.now()}`,
    label: `${fromStationA.trim() || 'Origin'} → ${connectingStation.trim() || 'Junction'} → ${finalDestination.trim() || 'Destination'}`,
    journeyDate,
    trainA: {
      trainNumberOrName: combinedTrainALabel,
      trainNumber: trainANumber.trim(),
      trainName: trainAName.trim(),
      fromStation: fromStationA.trim(),
      toStation: connectingStation.trim(),
      scheduledTime: scheduledArrivalA,
      expectedDelayMinutes: Math.max(0, Number(delayA) || 0),
      lastUpdated: new Date().toISOString(),
      platform: platformA.trim() || 'Platform 1',
      runningStatus: (Number(delayA) || 0) > 0 ? 'DELAYED' : 'ON_TIME',
    },
    trainB: {
      trainNumberOrName: combinedTrainBLabel,
      trainNumber: trainBNumber.trim(),
      trainName: trainBName.trim(),
      fromStation: connectingStationB.trim() || connectingStation.trim(),
      toStation: finalDestination.trim(),
      scheduledTime: scheduledDepartureB,
      expectedDelayMinutes: Math.max(0, Number(delayB) || 0),
      lastUpdated: new Date().toISOString(),
      platform: platformB.trim() || 'Platform 3',
      runningStatus: (Number(delayB) || 0) > 0 ? 'DELAYED' : 'ON_TIME',
    },
    connectingStation: connectingStation.trim(),
    transferProfile,
    transferMinutes: effectiveBaseTransfer,
    winterBufferMinutes: winterBuffer,
    winterBufferEnabled: winterBuffer > 0,
    safetyMarginMinutes: safetyMargin,
    platformWalkMinutes: Math.max(0, platformWalkMins),
    footbridgeMinutes: Math.max(0, footbridgeMins),
    inAppAlerts,
    emailAlerts,
    emailAddress: emailAddress.trim(),
    ticketRelationship,
    dataSource:
      (Number(delayA) || 0) > 0 || (Number(delayB) || 0) > 0 ? 'USER_REPORTED' : 'SCHEDULED',
    dataUnavailable: false,
    lastUpdatedMinutesAgo: 0,
    lastUpdatedAtIso: new Date().toISOString(),
    shareToken: existing?.shareToken ?? generateShareToken(),
    protectionActive: true,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  const previewEval = evaluateConnection(draftJourney);
  const previewMeta = getStatusMeta(previewEval.status, lang);
  const stationsAligned = stationsMatch(connectingStation, connectingStationB);

  const validateStep = (targetStep: 1 | 2 | 3 | 4): FieldErrors => {
    const errs: FieldErrors = {};

    if (targetStep === 1) {
      if (!trainANumber.trim()) errs.trainANumber = 'Train A number is required.';
      if (!trainAName.trim()) errs.trainAName = 'Train A name is required.';
      if (!fromStationA.trim()) errs.fromStationA = 'Source station is required.';
      if (!connectingStation.trim()) {
        errs.connectingStation = 'Train A connecting station is required.';
      }
      if (!journeyDate) errs.journeyDate = 'Journey date is required.';
      if (!scheduledArrivalA) errs.scheduledArrivalA = 'Scheduled arrival time is required.';
    }

    if (targetStep === 2) {
      if (!trainBNumber.trim()) errs.trainBNumber = 'Train B number is required.';
      if (!trainBName.trim()) errs.trainBName = 'Train B name is required.';
      if (!connectingStationB.trim()) {
        errs.connectingStationB = 'Train B connecting station is required.';
      } else if (connectingStation.trim() && !stationsMatch(connectingStation, connectingStationB)) {
        errs.connectingStationB = `Train B must connect at the same station as Train A (${connectingStation.trim()}).`;
      }
      if (!finalDestination.trim()) errs.finalDestination = 'Destination station is required.';
      if (!scheduledDepartureB) errs.scheduledDepartureB = 'Scheduled departure time is required.';
    }

    if (targetStep === 3) {
      if (!transferProfile) {
        errs.transferProfile = 'Please select a personal transfer profile.';
      }
    }

    if (targetStep === 4) {
      if (!emailAddress.trim()) {
        errs.emailAddress = 'User email is required for connection alerts.';
      } else if (!isValidEmail(emailAddress)) {
        errs.emailAddress = 'Please enter a valid email address (e.g. traveller@example.com).';
      }
    }

    return errs;
  };

  const validateAllSteps = (): { firstInvalidStep: 1 | 2 | 3 | 4 | null; errs: FieldErrors } => {
    for (const s of [1, 2, 3, 4] as const) {
      const errs = validateStep(s);
      if (Object.keys(errs).length > 0) {
        return { firstInvalidStep: s, errs };
      }
    }
    return { firstInvalidStep: null, errs: {} };
  };

  const validateAndNext = () => {
    setError('');
    if (step === 5) return;

    const errs = validateStep(step);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(Object.values(errs)[0]);
      return;
    }

    setFieldErrors({});
    if (step === 1 && !connectingStationB.trim()) {
      setConnectingStationB(connectingStation.trim());
    }
    setStep((prev) => (prev < 5 ? ((prev + 1) as 1 | 2 | 3 | 4 | 5) : 5));
  };

  const handleActivate = () => {
    const { firstInvalidStep, errs } = validateAllSteps();
    if (firstInvalidStep !== null) {
      setFieldErrors(errs);
      setError(Object.values(errs)[0]);
      setStep(firstInvalidStep);
      return;
    }

    if (existing) {
      updateJourney(existing.id, draftJourney);
    } else {
      addJourney(draftJourney);
    }
    navigate('/protection');
  };

  const stepLabels = [
    t.wizard.step1,
    t.wizard.step2,
    t.wizard.step3,
    t.wizard.step4,
    t.wizard.step5,
  ];

  const inputClass = (fieldKey: string) =>
    `w-full px-3.5 py-2.5 min-h-[44px] text-sm border rounded-lg focus:outline-none transition-colors ${
      fieldErrors[fieldKey]
        ? 'border-[#D93829] bg-[#D93829]/[0.03] focus:border-[#D93829]'
        : 'border-[#E3E5EA] focus:border-[#EB5E4C]'
    }`;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2022]">
          {existing ? `${t.common.edit}: ${existing.label}` : t.wizard.title}
        </h1>
        <p className="text-sm text-[#757982] mt-1">{t.supportingMessage}</p>
      </div>

      {/* 5-Step Progress Indicator */}
      <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4">
        <div className="grid grid-cols-5 gap-2">
          {stepLabels.map((label, index) => {
            const stepNum = (index + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === stepNum;
            const done = step > stepNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (stepNum < step) {
                    setError('');
                    setFieldErrors({});
                    setStep(stepNum);
                  }
                }}
                className="text-left space-y-1.5 cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold font-mono-tabular flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#1D8A4E] text-white'
                        : active
                          ? 'bg-[#F06A54] text-white'
                          : 'bg-[#EEF0F3] text-[#757982]'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : stepNum}
                  </span>
                  <span
                    className={`text-xs font-medium truncate hidden sm:inline ${
                      active ? 'text-[#EB5E4C] font-semibold' : 'text-[#757982]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                <div
                  className={`h-1 rounded-full ${
                    done ? 'bg-[#1D8A4E]' : active ? 'bg-[#F06A54]' : 'bg-[#E3E5EA]'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <p className="text-xs font-semibold text-[#EB5E4C] mt-3 sm:hidden">
          Step {step}/5: {stepLabels[step - 1]}
        </p>
      </div>

      <datalist id="indian-stations-datalist">
        {INDIAN_STATION_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <datalist id="mock-train-a-numbers">
        {mockTrainAList.map((tr) => (
          <option key={tr.trainNumber} value={tr.trainNumber}>
            {tr.trainNumber} — {tr.trainName} ({tr.fromStation} → {tr.connectingStation})
          </option>
        ))}
      </datalist>

      <datalist id="mock-train-b-numbers">
        {mockTrainBList.map((tr) => (
          <option key={tr.trainNumber} value={tr.trainNumber}>
            {tr.trainNumber} — {tr.trainName} ({tr.connectingStation} → {tr.toStation})
          </option>
        ))}
      </datalist>

      {/* Form Card */}
      <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-[#D93829]/10 border border-[#D93829]/30 text-xs font-medium text-[#B8281B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: FIRST TRAIN (TRAIN A) */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#1E2022]">
                Step 1: {t.wizard.step1}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#757982]">
                <Sparkles className="w-3.5 h-3.5 text-[#EB5E4C]" />
                <span>Select mock train or enter manually</span>
              </span>
            </div>

            {/* Mock Train A Quick-Fill */}
            <div className="p-3.5 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-2">
              <p className="text-[11px] font-semibold text-[#52565E]">
                Quick-fill from Mock Train Data (Arriving Leg)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {mockTrainAList.map((tr) => {
                  const selected = trainANumber === tr.trainNumber;
                  return (
                    <button
                      key={tr.trainNumber}
                      type="button"
                      onClick={() => applyMockTrainA(tr)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F06A54] border-[#F06A54] text-white'
                          : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:border-[#EB5E4C]/60'
                      }`}
                    >
                      <span className="font-mono-tabular font-bold">{tr.trainNumber}</span>{' '}
                      <span className="hidden sm:inline">· {tr.trainName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.trainNumber} *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="mock-train-a-numbers"
                    value={trainANumber}
                    onChange={(e) => handleTrainANumberChange(e.target.value)}
                    placeholder="e.g. 22491"
                    className={`${inputClass('trainANumber')} font-mono-tabular flex-1`}
                  />
                  <button
                    type="button"
                    onClick={handleFetchTrainA}
                    disabled={fetchingA || !trainANumber.trim()}
                    className="px-3 py-2 rounded-lg bg-[#0A3A40] text-white text-xs font-semibold hover:bg-[#082E33] disabled:opacity-50 whitespace-nowrap"
                  >
                    {fetchingA ? 'Fetching...' : 'Fetch Details'}
                  </button>
                </div>
                {fetchMsgA && (
                  <p className="text-[11px] text-[#0A3A40] mt-1">{fetchMsgA}</p>
                )}
                {fieldErrors.trainANumber && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.trainANumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.trainName} *
                </label>
                <input
                  type="text"
                  value={trainAName}
                  onChange={(e) => {
                    setTrainAName(e.target.value);
                    clearFieldError('trainAName');
                  }}
                  placeholder="e.g. Bhopal Shatabdi Express"
                  className={inputClass('trainAName')}
                />
                {fieldErrors.trainAName && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.trainAName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.boardingStation} *
                </label>
                <input
                  type="text"
                  list="indian-stations-datalist"
                  value={fromStationA}
                  onChange={(e) => {
                    setFromStationA(e.target.value);
                    clearFieldError('fromStationA');
                  }}
                  placeholder="e.g. Bhopal Jn (BPL)"
                  className={inputClass('fromStationA')}
                />
                {fieldErrors.fromStationA && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.fromStationA}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.connectingStation} *
                </label>
                <input
                  type="text"
                  list="indian-stations-datalist"
                  value={connectingStation}
                  onChange={(e) => {
                    setConnectingStation(e.target.value);
                    clearFieldError('connectingStation');
                  }}
                  placeholder="e.g. New Delhi (NDLS)"
                  className={inputClass('connectingStation')}
                />
                {fieldErrors.connectingStation && (
                  <p className="text-[11px] text-[#D93829] mt-1">
                    {fieldErrors.connectingStation}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.journeyDate} *
                </label>
                <input
                  type="date"
                  value={journeyDate}
                  onChange={(e) => {
                    setJourneyDate(e.target.value);
                    clearFieldError('journeyDate');
                  }}
                  className={`${inputClass('journeyDate')} font-mono-tabular`}
                />
                {fieldErrors.journeyDate && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.journeyDate}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.scheduledArrival} *
                </label>
                <input
                  type="time"
                  value={scheduledArrivalA}
                  onChange={(e) => {
                    setScheduledArrivalA(e.target.value);
                    clearFieldError('scheduledArrivalA');
                  }}
                  className={`${inputClass('scheduledArrivalA')} font-mono-tabular`}
                />
                {fieldErrors.scheduledArrivalA && (
                  <p className="text-[11px] text-[#D93829] mt-1">
                    {fieldErrors.scheduledArrivalA}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.expectedDelayOpt}
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={delayA}
                  onChange={(e) => setDelayA(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.platformOpt}
                </label>
                <input
                  type="text"
                  value={platformA}
                  onChange={(e) => setPlatformA(e.target.value)}
                  placeholder="e.g. Platform 5"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: SECOND TRAIN (TRAIN B) */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#1E2022]">
                Step 2: {t.wizard.step2}
              </h2>
              {connectingStation.trim() && (
                <span className="text-xs font-semibold text-[#1E73BE]">
                  Must connect at: {connectingStation}
                </span>
              )}
            </div>

            {/* Mock Train B Quick-Fill */}
            <div className="p-3.5 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-2">
              <p className="text-[11px] font-semibold text-[#52565E]">
                Quick-fill from Mock Train Data (Onward Leg)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {mockTrainBList.map((tr) => {
                  const selected = trainBNumber === tr.trainNumber;
                  const matchesA = stationsMatch(tr.connectingStation, connectingStation);
                  return (
                    <button
                      key={tr.trainNumber}
                      type="button"
                      onClick={() => applyMockTrainB(tr)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F06A54] border-[#F06A54] text-white'
                          : matchesA
                            ? 'bg-[#FDF0ED] border-[#F5C6BD] text-[#D94E38] hover:border-[#EB5E4C]'
                            : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:border-[#EB5E4C]/60'
                      }`}
                    >
                      <span className="font-mono-tabular font-bold">{tr.trainNumber}</span>{' '}
                      <span className="hidden sm:inline">· {tr.trainName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.trainNumber} *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="mock-train-b-numbers"
                    value={trainBNumber}
                    onChange={(e) => handleTrainBNumberChange(e.target.value)}
                    placeholder="e.g. 12952"
                    className={`${inputClass('trainBNumber')} font-mono-tabular flex-1`}
                  />
                  <button
                    type="button"
                    onClick={handleFetchTrainB}
                    disabled={fetchingB || !trainBNumber.trim()}
                    className="px-3 py-2 rounded-lg bg-[#0A3A40] text-white text-xs font-semibold hover:bg-[#082E33] disabled:opacity-50 whitespace-nowrap"
                  >
                    {fetchingB ? 'Fetching...' : 'Fetch Details'}
                  </button>
                </div>
                {fetchMsgB && (
                  <p className="text-[11px] text-[#0A3A40] mt-1">{fetchMsgB}</p>
                )}
                {fieldErrors.trainBNumber && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.trainBNumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.trainName} *
                </label>
                <input
                  type="text"
                  value={trainBName}
                  onChange={(e) => {
                    setTrainBName(e.target.value);
                    clearFieldError('trainBName');
                  }}
                  placeholder="e.g. Mumbai Tejas Rajdhani"
                  className={inputClass('trainBName')}
                />
                {fieldErrors.trainBName && (
                  <p className="text-[11px] text-[#D93829] mt-1">{fieldErrors.trainBName}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-[#1E2022]">
                    {t.wizard.connectingStation} *
                  </label>
                  {connectingStation.trim() && !stationsAligned && (
                    <button
                      type="button"
                      onClick={() => {
                        setConnectingStationB(connectingStation.trim());
                        clearFieldError('connectingStationB');
                        setError('');
                      }}
                      className="text-[11px] font-semibold text-[#1E73BE] hover:underline cursor-pointer"
                    >
                      Match Train A
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  list="indian-stations-datalist"
                  value={connectingStationB}
                  onChange={(e) => {
                    setConnectingStationB(e.target.value);
                    clearFieldError('connectingStationB');
                  }}
                  placeholder="e.g. New Delhi (NDLS)"
                  className={inputClass('connectingStationB')}
                />
                {fieldErrors.connectingStationB ? (
                  <p className="text-[11px] text-[#D93829] mt-1">
                    {fieldErrors.connectingStationB}
                  </p>
                ) : connectingStationB.trim() && stationsAligned ? (
                  <p className="text-[11px] text-[#1D8A4E] font-medium mt-1 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Matches Train A connecting station</span>
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.finalDestination} *
                </label>
                <input
                  type="text"
                  list="indian-stations-datalist"
                  value={finalDestination}
                  onChange={(e) => {
                    setFinalDestination(e.target.value);
                    clearFieldError('finalDestination');
                  }}
                  placeholder="e.g. Mumbai Central (MMCT)"
                  className={inputClass('finalDestination')}
                />
                {fieldErrors.finalDestination && (
                  <p className="text-[11px] text-[#D93829] mt-1">
                    {fieldErrors.finalDestination}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  Train B Journey Date *
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#757982] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={trainBDate}
                    onChange={(e) => setTrainBDate(e.target.value)}
                    className={`${inputClass('trainBDate')} pl-9 font-mono-tabular`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.scheduledDeparture} *
                </label>
                <input
                  type="time"
                  value={scheduledDepartureB}
                  onChange={(e) => {
                    setScheduledDepartureB(e.target.value);
                    clearFieldError('scheduledDepartureB');
                  }}
                  className={`${inputClass('scheduledDepartureB')} font-mono-tabular`}
                />
                {fieldErrors.scheduledDepartureB && (
                  <p className="text-[11px] text-[#D93829] mt-1">
                    {fieldErrors.scheduledDepartureB}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.expectedDelayOpt}
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={delayB}
                  onChange={(e) => setDelayB(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  {t.wizard.platformOpt}
                </label>
                <input
                  type="text"
                  value={platformB}
                  onChange={(e) => setPlatformB(e.target.value)}
                  placeholder="e.g. Platform 3"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PERSONAL TRANSFER PROFILE */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#1E2022]">{t.wizard.transferQuestion}</h2>
              <p className="text-xs text-[#757982] mt-1">
                Select the personal transfer pace that matches how you move between platforms at{' '}
                <strong className="text-[#1E2022]">{connectingStation || 'the junction'}</strong>.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {transferProfileOptions.map((opt) => {
                const selected = transferProfile === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTransferProfile(opt.id);
                      clearFieldError('transferProfile');
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors min-h-[60px] flex items-center justify-between cursor-pointer ${
                      selected
                        ? 'border-[#EB5E4C] bg-[#FDF0ED] text-[#D94E38]'
                        : 'border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-[#1E2022]'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-semibold block">{opt.label}</span>
                      <span className="text-[11px] font-mono-tabular opacity-80">
                        Base transfer allowance: {opt.minutes} {t.common.mins}
                      </span>
                    </div>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#EB5E4C] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: USER EMAIL & SAFETY SETTINGS */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#1E2022]">
              Step 4: {t.wizard.step4}
            </h2>

            {/* Mandatory User Email */}
            <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-2">
              <label className="block text-sm font-semibold text-[#1E2022]">
                {t.wizard.userEmail} *
              </label>
              <p className="text-xs text-[#757982]">
                Used to associate your protected trip and send early risk notifications when slack drops.
              </p>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#757982] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={emailAddress}
                  onChange={(e) => {
                    setEmailAddress(e.target.value);
                    clearFieldError('emailAddress');
                  }}
                  placeholder="traveller@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm bg-white border rounded-lg focus:outline-none ${
                    fieldErrors.emailAddress
                      ? 'border-[#D93829] focus:border-[#D93829]'
                      : 'border-[#E3E5EA] focus:border-[#EB5E4C]'
                  }`}
                />
              </div>
              {fieldErrors.emailAddress && (
                <p className="text-[11px] text-[#D93829]">{fieldErrors.emailAddress}</p>
              )}
            </div>

            {/* Winter Buffer */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="block text-sm font-semibold text-[#1E2022]">
                  {t.wizard.winterBuffer}
                </label>
                {isPeakWinterMonth(journeyDate) && (
                  <span className="px-2 py-0.5 rounded bg-[#FDF0ED] border border-[#F5C6BD] text-[11px] font-semibold text-[#D94E38]">
                    Dec–Jan Peak Fog: 30m optional margin recommended
                  </span>
                )}
              </div>
              <p className="text-xs text-[#757982]">{t.wizard.winterBufferHelp}</p>
              <div className="flex flex-wrap gap-2">
                {WINTER_BUFFERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWinterBuffer(m)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer ${
                      winterBuffer === m
                        ? 'bg-[#F06A54] border-[#F06A54] text-white'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                    }`}
                  >
                    {m === 0
                      ? '0m (Off)'
                      : m === 20
                        ? '20 mins (Default)'
                        : m === 30
                          ? '30 mins (Dec–Jan)'
                          : `${m} ${t.common.mins}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Additional Safety Margin */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[#1E2022]">
                {t.wizard.safetyMargin}
              </label>
              <p className="text-xs text-[#757982]">{t.wizard.safetyMarginHelp}</p>
              <div className="flex flex-wrap gap-2">
                {SAFETY_MARGINS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSafetyMargin(m)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer ${
                      safetyMargin === m
                        ? 'bg-[#F06A54] border-[#F06A54] text-white'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                    }`}
                  >
                    {m} {t.common.mins}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform Walk & Footbridge */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-[#1E2022]">
                  {t.wizard.platformWalk} ({t.common.mins})
                </label>
                <p className="text-xs text-[#757982] mt-0.5 mb-1.5">{t.wizard.platformWalkHelp}</p>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={platformWalkMins}
                  onChange={(e) => setPlatformWalkMins(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2022]">
                  {t.wizard.footbridgeTime} ({t.common.mins})
                </label>
                <p className="text-xs text-[#757982] mt-0.5 mb-1.5">{t.wizard.footbridgeHelp}</p>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={footbridgeMins}
                  onChange={(e) => setFootbridgeMins(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono-tabular border border-[#E3E5EA] rounded-lg focus:outline-none focus:border-[#EB5E4C]"
                />
              </div>
            </div>

            {/* Ticket Relationship & Notifications */}
            <div className="pt-3 border-t border-[#E3E5EA] space-y-3">
              <p className="text-xs font-semibold text-[#1E2022]">{t.wizard.notificationsLabel}</p>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inAppAlerts}
                    onChange={(e) => setInAppAlerts(e.target.checked)}
                    className="accent-[#EB5E4C] w-4 h-4"
                  />
                  <span>In-app risk alerts</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="accent-[#EB5E4C] w-4 h-4"
                  />
                  <span>Email alert summary</span>
                </label>
              </div>

              <div className="pt-1">
                <span className="block text-xs font-semibold text-[#1E2022] mb-1.5">
                  Ticket booking type (for Refund Assistant rules)
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'SEPARATE', label: 'Separate PNRs' },
                      { id: 'LINKED', label: 'Linked / Single PNR' },
                    ] as const
                  ).map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setTicketRelationship(rel.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        ticketRelationship === rel.id
                          ? 'bg-[#FDF0ED] border-[#EB5E4C] text-[#D94E38]'
                          : 'bg-white border-[#E3E5EA] text-[#757982]'
                      }`}
                    >
                      {rel.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: JOURNEY SUMMARY BEFORE SUBMISSION */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-lg font-bold text-[#1E2022]">
                  Step 5: Journey Summary
                </h2>
                <p className="text-xs text-[#757982]">
                  Review your connected legs, transfer profile, and alert email before activating protection.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-md border text-xs font-semibold ${previewMeta.bgSoft} ${previewMeta.borderSoft} ${previewMeta.textColor}`}
              >
                {previewMeta.label}
              </span>
            </div>

            {/* Journey Meta Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#EB5E4C] shrink-0" />
                <div>
                  <span className="text-[#757982] block">{t.wizard.journeyDate}</span>
                  <strong className="font-mono-tabular text-[#1E2022]">{journeyDate}</strong>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#EB5E4C] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[#757982] block">{t.wizard.userEmail}</span>
                  <strong className="text-[#1E2022] truncate block">{emailAddress}</strong>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D8A4E] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[#757982] block">{t.wizard.connectingStation}</span>
                  <strong className="text-[#1E2022] truncate block">{connectingStation}</strong>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-1.5">
                <p className="text-xs font-semibold text-[#EB5E4C] inline-flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5" />
                  <span>{t.common.trainA}</span>
                </p>
                <p className="text-base font-bold text-[#1E2022]">
                  <span className="font-mono-tabular text-[#EB5E4C]">{trainANumber}</span>{' '}
                  {trainAName}
                </p>
                <p className="text-xs text-[#757982]">
                  {draftJourney.trainA.fromStation} → {draftJourney.trainA.toStation}
                </p>
                <p className="text-xs font-mono-tabular text-[#1E2022] pt-1">
                  {t.common.scheduled} {draftJourney.trainA.scheduledTime} · +
                  {draftJourney.trainA.expectedDelayMinutes}m · {t.common.expected}{' '}
                  {previewEval.predictedArrivalA}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-1.5">
                <p className="text-xs font-semibold text-[#1E73BE] inline-flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5" />
                  <span>{t.common.trainB}</span>
                </p>
                <p className="text-base font-bold text-[#1E2022]">
                  <span className="font-mono-tabular text-[#1E73BE]">{trainBNumber}</span>{' '}
                  {trainBName}
                </p>
                <p className="text-xs text-[#757982]">
                  {draftJourney.trainB.fromStation} → {draftJourney.trainB.toStation}
                </p>
                <p className="text-xs font-mono-tabular text-[#1E2022] pt-1">
                  {t.common.scheduled} {draftJourney.trainB.scheduledTime} · +
                  {draftJourney.trainB.expectedDelayMinutes}m · {t.common.expected}{' '}
                  {previewEval.expectedDepartureB}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-[#E3E5EA] bg-white">
                <span className="text-[#757982] block">Transfer Profile</span>
                <strong className="text-sm text-[#1E2022] block mt-0.5">
                  {selectedProfileOption.label}
                </strong>
              </div>
              <div className="p-3 rounded-lg border border-[#E3E5EA] bg-white">
                <span className="text-[#757982] block">{t.wizard.winterBuffer}</span>
                <strong className="text-sm font-mono-tabular text-[#1E2022] block mt-0.5">
                  {winterBuffer} {t.common.mins}
                </strong>
              </div>
              <div className="p-3 rounded-lg border border-[#E3E5EA] bg-white">
                <span className="text-[#757982] block">Margin + Walking</span>
                <strong className="text-sm font-mono-tabular text-[#1E2022] block mt-0.5">
                  {safetyMargin + platformWalkMins + footbridgeMins} {t.common.mins}
                </strong>
              </div>
              <div className="p-3 rounded-lg border border-[#F5C6BD] bg-[#FDF0ED]">
                <span className="text-[#D94E38] block">{t.protection.availableSlack}</span>
                <strong
                  className="text-base font-mono-tabular block mt-0.5"
                  style={{ color: previewMeta.color }}
                >
                  {previewEval.availableSlackMinutes} {t.common.mins}
                </strong>
              </div>
            </div>

            <p className="text-xs text-[#757982]">{t.common.noGuaranteeNote}</p>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-[#E3E5EA] flex items-center justify-between gap-3 flex-wrap">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                setFieldErrors({});
                setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-sm font-medium text-[#1E2022] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{step === 5 ? t.wizard.editBtn : t.wizard.prevBtn}</span>
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={validateAndNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold cursor-pointer"
            >
              <span>{t.wizard.nextBtn}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setFieldErrors({});
                  setStep(1);
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-sm font-medium text-[#1E2022] cursor-pointer"
              >
                {t.wizard.editBtn}
              </button>
              <button
                type="button"
                onClick={handleActivate}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.wizard.activateBtn}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
