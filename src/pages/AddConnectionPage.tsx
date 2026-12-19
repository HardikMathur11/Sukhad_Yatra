import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  FileSearch,
  Loader2,
  Mail,
  MapPin,
  ShieldCheck,
  Train,
} from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import {
  LocationTripFinderPanel,
} from '../components/planner/LocationTripFinderPanel';
import {
  PnrAutofillPanel,
  PnrAutofillPayload,
} from '../components/planner/PnrAutofillPanel';
import {
  INDIAN_STATION_SUGGESTIONS,
  MOCK_TRAIN_SCHEDULES,
} from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { fogApiClient, LocationTripOptionPayload } from '../services/fogApiClient';
import { useFogModeStore } from '../store/useFogModeStore';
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
  const location = useLocation();
  const prefillA = (location.state as any)?.prefillTrainA;
  const { journeys, settings, addJourney, updateJourney } = useFogModeStore();
  const { t, lang } = useTranslation();

  const existing = id ? journeys.find((j) => j.id === id) : undefined;
  const todayStr = new Date().toISOString().slice(0, 10);

  const initialTrainA = splitLegacyTrainLabel(existing?.trainA);
  const initialTrainB = splitLegacyTrainLabel(existing?.trainB);

  const [pnrAValue, setPnrAValue] = useState(existing?.pnrA ?? '');
  const [pnrBValue, setPnrBValue] = useState(existing?.pnrB ?? '');
  const manualFormRef = useRef<HTMLDivElement>(null);
  const [entryMode, setEntryMode] = useState<'pnr' | 'manual' | 'location'>(
    existing || prefillA ? 'manual' : 'pnr'
  );
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Step 1: First Train (Train A) + Journey Date
  const [trainANumber, setTrainANumber] = useState(prefillA?.number || initialTrainA.number);
  const [trainAName, setTrainAName] = useState(prefillA?.name || initialTrainA.name);
  const [fromStationA, setFromStationA] = useState(
    prefillA?.fromStation || existing?.trainA.fromStation || ''
  );
  const [connectingStation, setConnectingStation] = useState(
    prefillA?.toStation || existing?.connectingStation || ''
  );
  const [journeyDate, setJourneyDate] = useState(existing?.journeyDate ?? todayStr);
  const [scheduledArrivalA, setScheduledArrivalA] = useState(
    prefillA?.arrivalTime || existing?.trainA.scheduledTime || '15:50'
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
        setFromStationA(
          info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode
        );
      }
      if (info?.toName || info?.toCode) {
        setConnectingStation(
          info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode
        );
      }
      if (info?.arrivalTime) setScheduledArrivalA(info.arrivalTime);
      if (info?.arrivalPlatform) setPlatformA(`Platform ${info.arrivalPlatform}`);
      setFetchMsgA('Details autofilled from RailRadar');
    } catch {
      setFetchMsgA('Could not fetch (check backend API or enter manually)');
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
        setConnectingStationB(
          info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode
        );
      }
      if (info?.toName || info?.toCode) {
        setFinalDestination(
          info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode
        );
      }
      if (info?.departureTime) setScheduledDepartureB(info.departureTime);
      if (info?.departurePlatform) setPlatformB(`Platform ${info.departurePlatform}`);
      setFetchMsgB('Details autofilled from RailRadar');
    } catch {
      setFetchMsgB('Could not fetch (check backend API or enter manually)');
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
        if (info.fromName || info.fromCode) {
          setFromStationA(
            info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode
          );
        }
        if (info.toName || info.toCode) {
          setConnectingStation(
            info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode
          );
        }
        if (info.arrivalTime) setScheduledArrivalA(info.arrivalTime);
        if (info.arrivalPlatform) setPlatformA(`Platform ${info.arrivalPlatform}`);
        setFetchMsgA('Train details filled automatically');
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
        if (info.fromName || info.fromCode) {
          setConnectingStationB(
            info.fromName && info.fromCode ? `${info.fromName} (${info.fromCode})` : info.fromName || info.fromCode
          );
        }
        if (info.toName || info.toCode) {
          setFinalDestination(
            info.toName && info.toCode ? `${info.toName} (${info.toCode})` : info.toName || info.toCode
          );
        }
        if (info.departureTime) setScheduledDepartureB(info.departureTime);
        if (info.departurePlatform) setPlatformB(`Platform ${info.departurePlatform}`);
        setFetchMsgB('Train details filled automatically');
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
    pnrA: pnrAValue.trim() || undefined,
    pnrB: pnrBValue.trim() || undefined,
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
    `w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-[var(--fm-surface)] text-[var(--fm-text)] border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#176B52]/15 transition-colors ${
      fieldErrors[fieldKey]
        ? 'border-[#C62828] bg-[#C62828]/5 focus:border-[#C62828]'
        : 'border-[var(--fm-border)] focus:border-[#176B52]'
    }`;

  return (
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <Badge tone="primary">Journey Planner</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-2">
            {existing ? `${t.common.edit}: ${existing.label}` : t.wizard.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">{t.supportingMessage}</p>
        </div>
      </div>

      {/* 3-Option Entry Mode Switcher: 1. PNR Auto-Fill | 2. Manual Entry | 3. Find by Location */}
      {!existing && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => setEntryMode('pnr')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
              entryMode === 'pnr'
                ? 'border-[#176B52] bg-[#176B52]/[0.06] ring-1 ring-[#176B52]/25'
                : 'border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[#176B52]/40'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                entryMode === 'pnr'
                  ? 'bg-[#176B52] text-white'
                  : 'bg-[#176B52]/10 text-[#176B52]'
              }`}
            >
              <FileSearch className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[var(--fm-text)]">
                1. PNR + Manual Form
              </p>
              <p className="text-[11px] text-[var(--fm-text-secondary)] mt-0.5 leading-snug">
                Auto-fill from PNR or type/edit manually right below
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEntryMode('manual')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
              entryMode === 'manual'
                ? 'border-[#C62828] bg-[#C62828]/[0.05] ring-1 ring-[#C62828]/25'
                : 'border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[#C62828]/40'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                entryMode === 'manual'
                  ? 'bg-[#C62828] text-white'
                  : 'bg-[#C62828]/10 text-[#C62828]'
              }`}
            >
              <Edit3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[var(--fm-text)]">
                2. Enter Manually
              </p>
              <p className="text-[11px] text-[var(--fm-text-secondary)] mt-0.5 leading-snug">
                Type train numbers, stations &amp; times yourself
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEntryMode('location')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
              entryMode === 'location'
                ? 'border-[#1B5698] bg-[#1B5698]/[0.06] ring-1 ring-[#1B5698]/25'
                : 'border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[#1B5698]/40'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                entryMode === 'location'
                  ? 'bg-[#1B5698] text-white'
                  : 'bg-[#1B5698]/10 text-[#1B5698]'
              }`}
            >
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[var(--fm-text)]">
                3. Search by Route
              </p>
              <p className="text-[11px] text-[var(--fm-text-secondary)] mt-0.5 leading-snug">
                Find cheapest &amp; fastest trains between two cities
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Always-available Station Datalist for Location & Manual inputs */}
      <datalist id="indian-stations-datalist">
        {INDIAN_STATION_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      {/* Live Visual Journey Timeline */}
      <Card padding="sm" className="bg-[var(--fm-surface-subtle)]">
        <div className="grid grid-cols-1 sm:grid-cols-7 items-center gap-2.5 text-xs">
          <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] space-y-0.5">
            <span className="text-[11px] font-bold text-[#C62828] block">
              First Train
            </span>
            <p className="font-bold text-[var(--fm-text)] leading-snug">
              {trainANumber || 'Train No.'} {trainAName ? `· ${trainAName}` : ''}
            </p>
            <p className="text-[11px] text-[var(--fm-text-secondary)]">
              From {fromStationA || 'Source'} · Arrives {scheduledArrivalA}
            </p>
          </div>

          <div className="hidden sm:flex justify-center text-[#176B52]">
            <ArrowRight className="w-4 h-4" />
          </div>

          <div className="sm:col-span-1 p-2.5 rounded-xl bg-[#176B52]/10 border border-[#176B52]/25 text-center space-y-0.5">
            <MapPin className="w-3.5 h-3.5 text-[#176B52] mx-auto" />
            <p className="text-xs font-bold text-[#104C3B] leading-tight">
              {connectingStation || 'Change Station'}
            </p>
            <p className="text-[11px] font-mono-tabular text-[#176B52] font-medium">
              {evalOrDefaultTransfer(effectiveBaseTransfer, winterBuffer, safetyMargin, platformWalkMins, footbridgeMins)}m to switch
            </p>
          </div>

          <div className="hidden sm:flex justify-center text-[#176B52]">
            <ArrowRight className="w-4 h-4" />
          </div>

          <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] space-y-0.5">
            <span className="text-[11px] font-bold text-[#1B5698] block">
              Second Train
            </span>
            <p className="font-bold text-[var(--fm-text)] leading-snug">
              {trainBNumber || 'Train No.'} {trainBName ? `· ${trainBName}` : ''}
            </p>
            <p className="text-[11px] text-[var(--fm-text-secondary)]">
              To {finalDestination || 'Destination'} · Departs {scheduledDepartureB}
            </p>
          </div>
        </div>
      </Card>

      {entryMode === 'pnr' && (
        <PnrAutofillPanel
          onApplyAutofill={(payload: PnrAutofillPayload) => {
            if (payload.pnrA !== undefined) setPnrAValue(payload.pnrA);
            if (payload.pnrB !== undefined) setPnrBValue(payload.pnrB);
            if (payload.journeyDate) {
              setJourneyDate(payload.journeyDate);
              setTrainBDate(payload.journeyDate);
            }
            if (payload.ticketRelationship) {
              setTicketRelationship(payload.ticketRelationship);
            }
            if (payload.trainA) {
              setTrainANumber(payload.trainA.trainNumber);
              setTrainAName(payload.trainA.trainName);
              setFromStationA(payload.trainA.fromStation);
              setConnectingStation(payload.trainA.toStation);
              setConnectingStationB(payload.trainA.toStation);
              setScheduledArrivalA(payload.trainA.scheduledArrival);
              setPlatformA(payload.trainA.platform);
            }
            if (payload.trainB) {
              setTrainBNumber(payload.trainB.trainNumber);
              setTrainBName(payload.trainB.trainName);
              setConnectingStationB(payload.trainB.fromStation);
              setFinalDestination(payload.trainB.toStation);
              setScheduledDepartureB(payload.trainB.scheduledDeparture);
              setPlatformB(payload.trainB.platform);
            }
            setError('');
            setFieldErrors({});
          }}
          onSwitchToManual={() => {
            setStep(1);
            manualFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onJumpToReview={() => {
            setStep(5);
            manualFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      )}

      {entryMode === 'location' && (
        <LocationTripFinderPanel
          defaultDate={journeyDate}
          onSelectOption={(opt: LocationTripOptionPayload, selectedDate: string) => {
            setJourneyDate(selectedDate);
            setTrainBDate(selectedDate);
            setTrainANumber(opt.trainA.trainNumber);
            setTrainAName(opt.trainA.trainName);
            setFromStationA(opt.trainA.fromStation);
            setConnectingStation(opt.connectingStation);
            setConnectingStationB(opt.connectingStation);
            setScheduledArrivalA(opt.trainA.scheduledArrival);
            setPlatformA(opt.trainA.platform);

            setTrainBNumber(opt.trainB.trainNumber);
            setTrainBName(opt.trainB.trainName);
            setFinalDestination(opt.trainB.toStation);
            setScheduledDepartureB(opt.trainB.scheduledDeparture);
            setPlatformB(opt.trainB.platform);
            setError('');
            setFieldErrors({});
            setStep(1);
            setEntryMode('manual');
          }}
          onSwitchToManual={() => setEntryMode('manual')}
        />
      )}

      {(entryMode === 'pnr' || entryMode === 'manual') && (
        <div ref={manualFormRef} className="space-y-6">
          {/* 5-Step Progress Indicator */}
          <Card padding="sm">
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
                    className={`w-6 h-6 rounded-full text-xs font-bold font-mono-tabular flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-[#176B52] text-white'
                        : active
                          ? 'bg-[#104C3B] text-white'
                          : 'bg-[var(--fm-surface-subtle)] text-[var(--fm-text-secondary)]'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : stepNum}
                  </span>
                  <span
                    className={`text-xs font-medium truncate hidden sm:inline ${
                      active ? 'text-[#176B52] font-semibold' : 'text-[var(--fm-text-secondary)]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                <div
                  className={`h-1 rounded-full transition-colors ${
                    done ? 'bg-[#176B52]' : active ? 'bg-[#104C3B]' : 'bg-[var(--fm-border)]'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <p className="text-xs font-semibold text-[#176B52] mt-3 sm:hidden">
          Step {step}/5: {stepLabels[step - 1]}
        </p>
      </Card>

      {/* Mock Number Datalists */}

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
      <Card padding="md" className="space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-[#C62828]/10 border border-[#C62828]/30 text-xs font-medium text-[#9E1C1C] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: TRAIN A */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--fm-text)]">
                First Train
              </h2>
              <span className="text-xs font-medium text-[var(--fm-text-secondary)]">
                Enter train number to auto-fetch or pick a sample below
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-2">
              <p className="text-[11px] font-semibold text-[var(--fm-text-secondary)]">
                Quick-fill Sample Train (Arriving Leg)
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
                          ? 'bg-[#176B52] border-[#176B52] text-white'
                          : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#176B52]/60'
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
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  {t.wizard.trainNumber} *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="mock-train-a-numbers"
                    value={trainANumber}
                    onChange={(e) => handleTrainANumberChange(e.target.value)}
                    placeholder="e.g. 12002"
                    className={`${inputClass('trainANumber')} font-mono-tabular flex-1`}
                  />
                  <button
                    type="button"
                    onClick={handleFetchTrainA}
                    disabled={fetchingA || !trainANumber.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#104C3B] text-white text-xs font-semibold hover:bg-[#176B52] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {fetchingA && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{fetchingA ? 'Fetching...' : 'Fetch Details'}</span>
                  </button>
                </div>
                {fetchMsgA && (
                  <p className="text-[11px] text-[#176B52] font-medium mt-1">{fetchMsgA}</p>
                )}
                {fieldErrors.trainANumber && (
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.trainANumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.trainAName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.fromStationA}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  Interchange / {t.wizard.connectingStation} *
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">
                    {fieldErrors.connectingStation}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.journeyDate}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">
                    {fieldErrors.scheduledArrivalA}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  {t.wizard.expectedDelayOpt}
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={delayA}
                  onChange={(e) => setDelayA(e.target.value)}
                  className={`${inputClass('delayA')} font-mono-tabular`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  {t.wizard.platformOpt}
                </label>
                <input
                  type="text"
                  value={platformA}
                  onChange={(e) => setPlatformA(e.target.value)}
                  placeholder="e.g. Platform 5"
                  className={inputClass('platformA')}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: TRAIN B */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--fm-text)]">
                Connecting Train
              </h2>
              {connectingStation.trim() && (
                <Badge tone="primary">Must connect at: {connectingStation}</Badge>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-2">
              <p className="text-[11px] font-semibold text-[var(--fm-text-secondary)]">
                Quick-fill Sample Train (Onward Leg)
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
                          ? 'bg-[#176B52] border-[#176B52] text-white'
                          : matchesA
                            ? 'bg-[#176B52]/10 border-[#176B52]/30 text-[#104C3B] hover:border-[#176B52]'
                            : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#176B52]/60'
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
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#104C3B] text-white text-xs font-semibold hover:bg-[#176B52] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {fetchingB && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{fetchingB ? 'Fetching...' : 'Fetch Details'}</span>
                  </button>
                </div>
                {fetchMsgB && (
                  <p className="text-[11px] text-[#176B52] font-medium mt-1">{fetchMsgB}</p>
                )}
                {fieldErrors.trainBNumber && (
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.trainBNumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">{fieldErrors.trainBName}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-[var(--fm-text)]">
                    Departure / {t.wizard.connectingStation} *
                  </label>
                  {connectingStation.trim() && !stationsAligned && (
                    <button
                      type="button"
                      onClick={() => {
                        setConnectingStationB(connectingStation.trim());
                        clearFieldError('connectingStationB');
                        setError('');
                      }}
                      className="text-[11px] font-semibold text-[#176B52] hover:underline cursor-pointer"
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">
                    {fieldErrors.connectingStationB}
                  </p>
                ) : connectingStationB.trim() && stationsAligned ? (
                  <p className="text-[11px] text-[#176B52] font-medium mt-1 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Matches Train A connecting station</span>
                  </p>
                ) : connectingStationB.trim() && connectingStation.trim() ? (
                  <p className="text-[11px] text-[#B45309] font-medium mt-1 inline-flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>Different station from Train A — allow extra transfer time.</span>
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">
                    {fieldErrors.finalDestination}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  Train B Journey Date *
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[var(--fm-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={trainBDate}
                    onChange={(e) => setTrainBDate(e.target.value)}
                    className={`${inputClass('trainBDate')} pl-9 font-mono-tabular`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                  <p className="text-[11px] font-semibold text-[#14231D] mt-1">
                    {fieldErrors.scheduledDepartureB}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  {t.wizard.expectedDelayOpt}
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={delayB}
                  onChange={(e) => setDelayB(e.target.value)}
                  className={`${inputClass('delayB')} font-mono-tabular`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
                  {t.wizard.platformOpt}
                </label>
                <input
                  type="text"
                  value={platformB}
                  onChange={(e) => setPlatformB(e.target.value)}
                  placeholder="e.g. Platform 3"
                  className={inputClass('platformB')}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PERSONAL TRANSFER PROFILE */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--fm-text)]">{t.wizard.transferQuestion}</h2>
              <p className="text-xs text-[var(--fm-text-secondary)] mt-1">
                Select the personal transfer pace that matches how you move between platforms at{' '}
                <strong className="text-[var(--fm-text)]">{connectingStation || 'the junction'}</strong>.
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
                    className={`p-4 rounded-lg border text-left transition-all min-h-[64px] flex items-center justify-between cursor-pointer ${
                      selected
                        ? 'border-[#176B52] bg-[#176B52]/10 text-[#104C3B]'
                        : 'border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text)]'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-semibold block">{opt.label}</span>
                      <span className="text-[11px] font-mono-tabular opacity-80">
                        Base transfer allowance: {opt.minutes} {t.common.mins}
                      </span>
                    </div>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#176B52] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: USER EMAIL & SAFETY SETTINGS */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--fm-text)]">
              Transfer Details &amp; Alert Settings
            </h2>

            <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-2">
              <label className="block text-sm font-semibold text-[var(--fm-text)]">
                {t.wizard.userEmail} *
              </label>
              <p className="text-xs text-[var(--fm-text-secondary)]">
                Used to associate your protected trip and send early risk notifications when slack drops.
              </p>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--fm-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={emailAddress}
                  onChange={(e) => {
                    setEmailAddress(e.target.value);
                    clearFieldError('emailAddress');
                  }}
                  placeholder="traveller@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm bg-[var(--fm-surface)] text-[var(--fm-text)] border rounded-lg focus:outline-none ${
                    fieldErrors.emailAddress
                      ? 'border-[#14231D] focus:border-[#14231D]'
                      : 'border-[var(--fm-border)] focus:border-[#176B52]'
                  }`}
                />
              </div>
              {fieldErrors.emailAddress && (
                <p className="text-[11px] font-semibold text-[#14231D]">{fieldErrors.emailAddress}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="block text-sm font-semibold text-[var(--fm-text)]">
                  {t.wizard.winterBuffer}
                </label>
                {isPeakWinterMonth(journeyDate) && (
                  <Badge tone="primary">Dec–Jan Peak Fog: 30m margin recommended</Badge>
                )}
              </div>
              <p className="text-xs text-[var(--fm-text-secondary)]">{t.wizard.winterBufferHelp}</p>
              <div className="flex flex-wrap gap-2">
                {WINTER_BUFFERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWinterBuffer(m)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer transition-colors ${
                      winterBuffer === m
                        ? 'bg-[#176B52] border-[#176B52] text-white'
                        : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)]'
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

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--fm-text)]">
                {t.wizard.safetyMargin}
              </label>
              <p className="text-xs text-[var(--fm-text-secondary)]">{t.wizard.safetyMarginHelp}</p>
              <div className="flex flex-wrap gap-2">
                {SAFETY_MARGINS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSafetyMargin(m)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer transition-colors ${
                      safetyMargin === m
                        ? 'bg-[#176B52] border-[#176B52] text-white'
                        : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)]'
                    }`}
                  >
                    {m} {t.common.mins}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)]">
                  {t.wizard.platformWalk} ({t.common.mins})
                </label>
                <p className="text-xs text-[var(--fm-text-secondary)] mt-0.5 mb-1.5">
                  {t.wizard.platformWalkHelp}
                </p>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={platformWalkMins}
                  onChange={(e) => setPlatformWalkMins(Number(e.target.value))}
                  className={`${inputClass('platformWalk')} font-mono-tabular`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--fm-text)]">
                  {t.wizard.footbridgeTime} ({t.common.mins})
                </label>
                <p className="text-xs text-[var(--fm-text-secondary)] mt-0.5 mb-1.5">
                  {t.wizard.footbridgeHelp}
                </p>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={footbridgeMins}
                  onChange={(e) => setFootbridgeMins(Number(e.target.value))}
                  className={`${inputClass('footbridge')} font-mono-tabular`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--fm-border)] space-y-3">
              <p className="text-xs font-semibold text-[var(--fm-text)]">
                {t.wizard.notificationsLabel}
              </p>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inAppAlerts}
                    onChange={(e) => setInAppAlerts(e.target.checked)}
                    className="accent-[#176B52] w-4 h-4"
                  />
                  <span>In-app risk alerts</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="accent-[#176B52] w-4 h-4"
                  />
                  <span>Email alert summary</span>
                </label>
              </div>

              <div className="pt-1">
                <span className="block text-xs font-semibold text-[var(--fm-text)] mb-1.5">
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
                      className={`px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        ticketRelationship === rel.id
                          ? 'bg-[#176B52]/10 border-[#176B52] text-[#104C3B] font-semibold'
                          : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text-secondary)]'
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

        {/* STEP 5: JOURNEY SUMMARY & INITIAL CONNECTION ANALYSIS */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-lg font-bold text-[var(--fm-text)]">
                  Step 5: Connection Analysis &amp; Review
                </h2>
                <p className="text-xs text-[var(--fm-text-secondary)]">
                  Review your connected legs, transfer profile, and calculated slack before activating protection.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full border text-xs font-bold ${previewMeta.bgSoft} ${previewMeta.borderSoft} ${previewMeta.textColor}`}
              >
                {previewMeta.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#176B52] shrink-0" />
                <div>
                  <span className="text-[var(--fm-text-secondary)] block">{t.wizard.journeyDate}</span>
                  <strong className="font-mono-tabular text-[var(--fm-text)]">{journeyDate}</strong>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#176B52] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[var(--fm-text-secondary)] block">{t.wizard.userEmail}</span>
                  <strong className="text-[var(--fm-text)] truncate block">{emailAddress}</strong>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#176B52] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[var(--fm-text-secondary)] block">{t.wizard.connectingStation}</span>
                  <strong className="text-[var(--fm-text)] truncate block">{connectingStation}</strong>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-1.5">
                <p className="text-xs font-semibold text-[#C62828] inline-flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5" />
                  <span>{t.common.trainA}</span>
                </p>
                <p className="text-base font-bold text-[var(--fm-text)]">
                  <span className="font-mono-tabular text-[#C62828]">{trainANumber}</span>{' '}
                  {trainAName}
                </p>
                <p className="text-xs text-[var(--fm-text-secondary)]">
                  {draftJourney.trainA.fromStation} → {draftJourney.trainA.toStation}
                </p>
                <p className="text-xs font-mono-tabular text-[var(--fm-text)] pt-1">
                  {t.common.scheduled} {draftJourney.trainA.scheduledTime} · +
                  {draftJourney.trainA.expectedDelayMinutes}m · {t.common.expected}{' '}
                  {previewEval.predictedArrivalA}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-1.5">
                <p className="text-xs font-semibold text-[#1B5698] inline-flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5" />
                  <span>{t.common.trainB}</span>
                </p>
                <p className="text-base font-bold text-[var(--fm-text)]">
                  <span className="font-mono-tabular text-[#1B5698]">{trainBNumber}</span>{' '}
                  {trainBName}
                </p>
                <p className="text-xs text-[var(--fm-text-secondary)]">
                  {draftJourney.trainB.fromStation} → {draftJourney.trainB.toStation}
                </p>
                <p className="text-xs font-mono-tabular text-[var(--fm-text)] pt-1">
                  {t.common.scheduled} {draftJourney.trainB.scheduledTime} · +
                  {draftJourney.trainB.expectedDelayMinutes}m · {t.common.expected}{' '}
                  {previewEval.expectedDepartureB}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)]">
                <span className="text-[var(--fm-text-secondary)] block">Transfer Profile</span>
                <strong className="text-sm text-[var(--fm-text)] block mt-0.5">
                  {selectedProfileOption.label}
                </strong>
              </div>
              <div className="p-3 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)]">
                <span className="text-[var(--fm-text-secondary)] block">{t.wizard.winterBuffer}</span>
                <strong className="text-sm font-mono-tabular text-[var(--fm-text)] block mt-0.5">
                  {winterBuffer} {t.common.mins}
                </strong>
              </div>
              <div className="p-3 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)]">
                <span className="text-[var(--fm-text-secondary)] block">Margin + Walking</span>
                <strong className="text-sm font-mono-tabular text-[var(--fm-text)] block mt-0.5">
                  {safetyMargin + platformWalkMins + footbridgeMins} {t.common.mins}
                </strong>
              </div>
              <div className="p-3 rounded-lg border border-[#176B52]/30 bg-[#176B52]/10">
                <span className="text-[#104C3B] block">{t.protection.availableSlack}</span>
                <strong
                  className="text-base font-mono-tabular block mt-0.5"
                  style={{ color: previewMeta.color }}
                >
                  {previewEval.availableSlackMinutes} {t.common.mins}
                </strong>
              </div>
            </div>

            <p className="text-xs text-[var(--fm-text-secondary)]">{t.common.noGuaranteeNote}</p>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-[var(--fm-border)] flex items-center justify-between gap-3 flex-wrap">
          {step > 1 ? (
            <Button
              variant="outline"
              onClick={() => {
                setError('');
                setFieldErrors({});
                setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : 1));
              }}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              {step === 5 ? t.wizard.editBtn : t.wizard.prevBtn}
            </Button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <Button
              onClick={validateAndNext}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              {t.wizard.nextBtn}
            </Button>
          ) : (
            <div className="flex items-center gap-2.5 flex-wrap">
              <Button
                variant="outline"
                onClick={() => {
                  setError('');
                  setFieldErrors({});
                  setStep(1);
                }}
              >
                {t.wizard.editBtn}
              </Button>
              <Button
                onClick={handleActivate}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
              >
                {t.wizard.activateBtn}
              </Button>
            </div>
          )}
        </div>
      </Card>
        </div>
      )}
    </div>
  );
};

function evalOrDefaultTransfer(
  base: number,
  winter: number,
  margin: number,
  walk: number,
  fob: number
): number {
  return Math.max(0, base) + Math.max(0, winter) + Math.max(0, margin) + Math.max(0, walk) + Math.max(0, fob);
}
