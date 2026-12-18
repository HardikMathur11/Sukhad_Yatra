import {
  ConnectionJourney,
  EscapeOption,
  MockTrainSchedule,
  PlanBOption,
  RoadOption,
  SimulationScenario,
} from '../types/fogMode';
import {
  formatMinutesToHHMM,
  parseTimeToMinutes,
  stationsMatch,
} from '../utils/connectionEngine';

export const MOCK_TRAIN_SCHEDULES: MockTrainSchedule[] = [
  // Mock arriving trains (Train A)
  {
    trainNumber: '12002',
    trainName: 'Bhopal Shatabdi Express',
    legRole: 'TRAIN_A',
    fromStation: 'Bhopal Jn (BPL)',
    toStation: 'New Delhi (NDLS)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '15:50',
    platform: 'Platform 1',
  },
  {
    trainNumber: '12417',
    trainName: 'Prayagraj Express',
    legRole: 'TRAIN_A',
    fromStation: 'Prayagraj Jn (PRYJ)',
    toStation: 'New Delhi (NDLS)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '07:00',
    platform: 'Platform 5',
  },
  {
    trainNumber: '12301',
    trainName: 'Howrah Rajdhani Express',
    legRole: 'TRAIN_A',
    fromStation: 'Howrah Jn (HWH)',
    toStation: 'New Delhi (NDLS)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '10:05',
    platform: 'Platform 9',
  },
  {
    trainNumber: '12429',
    trainName: 'Lucknow AC Superfast',
    legRole: 'TRAIN_A',
    fromStation: 'Lucknow NR (LKO)',
    toStation: 'New Delhi (NDLS)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '07:30',
    platform: 'Platform 3',
  },
  {
    trainNumber: '12004',
    trainName: 'Swarna Shatabdi Express',
    legRole: 'TRAIN_A',
    fromStation: 'Lucknow NR (LKO)',
    toStation: 'Kanpur Central (CNB)',
    connectingStation: 'Kanpur Central (CNB)',
    scheduledTime: '16:40',
    platform: 'Platform 2',
  },
  {
    trainNumber: '12951',
    trainName: 'Mumbai Tejas Rajdhani',
    legRole: 'TRAIN_A',
    fromStation: 'Mumbai Central (MMCT)',
    toStation: 'H. Nizamuddin (NZM)',
    connectingStation: 'H. Nizamuddin (NZM)',
    scheduledTime: '15:45',
    platform: 'Platform 3',
  },

  // Mock onward trains (Train B)
  {
    trainNumber: '12952',
    trainName: 'Mumbai Tejas Rajdhani',
    legRole: 'TRAIN_B',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '16:55',
    platform: 'Platform 3',
  },
  {
    trainNumber: '12424',
    trainName: 'Dibrugarh Rajdhani Express',
    legRole: 'TRAIN_B',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Howrah Jn (HWH)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '16:20',
    platform: 'Platform 14',
  },
  {
    trainNumber: '12015',
    trainName: 'Ajmer Shatabdi Express',
    legRole: 'TRAIN_B',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Jaipur Jn (JP)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '08:20',
    platform: 'Platform 1',
  },
  {
    trainNumber: '12031',
    trainName: 'Amritsar Shatabdi Express',
    legRole: 'TRAIN_B',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Amritsar Jn (ASR)',
    connectingStation: 'New Delhi (NDLS)',
    scheduledTime: '11:15',
    platform: 'Platform 2',
  },
  {
    trainNumber: '12802',
    trainName: 'Purushottam Express',
    legRole: 'TRAIN_B',
    fromStation: 'Kanpur Central (CNB)',
    toStation: 'Patna Jn (PNBE)',
    connectingStation: 'Kanpur Central (CNB)',
    scheduledTime: '17:45',
    platform: 'Platform 4',
  },
  {
    trainNumber: '12954',
    trainName: 'August Kranti Rajdhani',
    legRole: 'TRAIN_B',
    fromStation: 'H. Nizamuddin (NZM)',
    toStation: 'Mumbai Central (MMCT)',
    connectingStation: 'H. Nizamuddin (NZM)',
    scheduledTime: '17:15',
    platform: 'Platform 3',
  },
];

export const INDIAN_STATION_SUGGESTIONS = [
  'New Delhi (NDLS)',
  'H. Nizamuddin (NZM)',
  'Anand Vihar Terminal (ANVT)',
  'Bhopal Jn (BPL)',
  'Agra Cantt (AGC)',
  'Kanpur Central (CNB)',
  'Prayagraj Jn (PRYJ)',
  'Lucknow NR (LKO)',
  'Mumbai Central (MMCT)',
  'Howrah Jn (HWH)',
  'Jaipur Jn (JP)',
  'Patna Jn (PNBE)',
  'Ahmedabad Jn (ADI)',
  'Chennai Central (MAS)',
  'KSR Bengaluru (SBC)',
  'Ernakulam Jn (ERS)',
  'Amritsar Jn (ASR)',
  'Virangana Lakshmibai Jhansi (VGLJ)',
];

export interface MockPlanBTimetableEntry {
  id: string;
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  departureTime: string; // HH:mm
  travelDurationMinutes: number;
  expectedDelayMinutes: number;
  runningStatus: 'ON_TIME' | 'DELAYED' | 'CANCELLED';
  operatingDays: number[]; // 0 = Sun .. 6 = Sat
  estimatedFareInr: string;
  note: string;
}

export const MOCK_PLAN_B_TIMETABLE: MockPlanBTimetableEntry[] = [
  // New Delhi (NDLS) -> Mumbai Central (MMCT)
  {
    id: 'tt-12472',
    trainNumber: '12472',
    trainName: 'Swaraj Superfast Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '16:40',
    travelDurationMinutes: 970,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹680 – ₹1,890',
    note: 'Afternoon superfast corridor departure.',
  },
  {
    id: 'tt-12954',
    trainNumber: '12954',
    trainName: 'August Kranti Tejas Rajdhani',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '17:25',
    travelDurationMinutes: 980,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹2,150 – ₹3,950',
    note: 'Daily Rajdhani reaching Mumbai Central earliest the next morning.',
  },
  {
    id: 'tt-12926',
    trainNumber: '12926',
    trainName: 'Paschim Express (Fog Turnaround)',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '17:40',
    travelDurationMinutes: 1120,
    expectedDelayMinutes: 0,
    runningStatus: 'CANCELLED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹590 – ₹1,540',
    note: 'Cancelled due to incoming link rake delay.',
  },
  {
    id: 'tt-12904',
    trainNumber: '12904',
    trainName: 'Golden Temple Mail',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '18:10',
    travelDurationMinutes: 1140,
    expectedDelayMinutes: 15,
    runningStatus: 'DELAYED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹610 – ₹1,620',
    note: 'Carrying +15m delay; still provides evening Western Railway coverage.',
  },
  {
    id: 'tt-22210',
    trainNumber: '22210',
    trainName: 'Mumbai Central Duronto Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '22:15',
    travelDurationMinutes: 940,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [2, 6], // Tue & Sat
    estimatedFareInr: '₹2,290 – ₹4,120',
    note: 'Bi-weekly overnight Duronto (Tue & Sat only).',
  },
  {
    id: 'tt-12908',
    trainNumber: '12908',
    trainName: 'Maharashtra Sampark Kranti',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    departureTime: '21:30',
    travelDurationMinutes: 1080,
    expectedDelayMinutes: 10,
    runningStatus: 'DELAYED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹640 – ₹1,780',
    note: 'Late-evening backup departure when afternoon trains are missed.',
  },

  // New Delhi (NDLS) -> Howrah Jn (HWH)
  {
    id: 'tt-12302',
    trainNumber: '12302',
    trainName: 'Howrah Rajdhani Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Howrah Jn (HWH)',
    departureTime: '16:50',
    travelDurationMinutes: 1020,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹2,350 – ₹4,250',
    note: 'Fastest evening connection to Howrah.',
  },
  {
    id: 'tt-12314',
    trainNumber: '12314',
    trainName: 'Sealdah Rajdhani Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Howrah Jn (HWH)',
    departureTime: '17:55',
    travelDurationMinutes: 1030,
    expectedDelayMinutes: 10,
    runningStatus: 'DELAYED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹2,300 – ₹4,150',
    note: 'Evening Eastern corridor fallback (+10m delay).',
  },
  {
    id: 'tt-12304',
    trainNumber: '12304',
    trainName: 'Poorva Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Howrah Jn (HWH)',
    departureTime: '17:40',
    travelDurationMinutes: 1290,
    expectedDelayMinutes: 0,
    runningStatus: 'CANCELLED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹690 – ₹1,850',
    note: 'Cancelled due to fog rake rescheduling.',
  },

  // New Delhi (NDLS) -> Jaipur Jn (JP)
  {
    id: 'tt-12986',
    trainNumber: '12986',
    trainName: 'Jaipur Double Decker AC',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Jaipur Jn (JP)',
    departureTime: '17:35',
    travelDurationMinutes: 275,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹510 – ₹980',
    note: 'Fast evening chair-car arrival into Jaipur.',
  },
  {
    id: 'tt-12916',
    trainNumber: '12916',
    trainName: 'Ashram Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Jaipur Jn (JP)',
    departureTime: '15:20',
    travelDurationMinutes: 305,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹390 – ₹1,250',
    note: 'Afternoon departure.',
  },
  {
    id: 'tt-12414',
    trainNumber: '12414',
    trainName: 'Pooja Superfast Express',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Jaipur Jn (JP)',
    departureTime: '19:45',
    travelDurationMinutes: 300,
    expectedDelayMinutes: 20,
    runningStatus: 'DELAYED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹380 – ₹1,190',
    note: 'Evening superfast option (+20m delay).',
  },

  // Kanpur Central (CNB) -> Patna Jn (PNBE)
  {
    id: 'tt-12310',
    trainNumber: '12310',
    trainName: 'Tejas Rajdhani Express',
    fromStation: 'Kanpur Central (CNB)',
    toStation: 'Patna Jn (PNBE)',
    departureTime: '21:55',
    travelDurationMinutes: 405,
    expectedDelayMinutes: 0,
    runningStatus: 'ON_TIME',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹1,450 – ₹2,750',
    note: 'Overnight Rajdhani to Patna Jn.',
  },
  {
    id: 'tt-12424-cnb',
    trainNumber: '12394',
    trainName: 'Sampoorna Kranti Express',
    fromStation: 'Kanpur Central (CNB)',
    toStation: 'Patna Jn (PNBE)',
    departureTime: '22:35',
    travelDurationMinutes: 420,
    expectedDelayMinutes: 15,
    runningStatus: 'DELAYED',
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    estimatedFareInr: '₹510 – ₹1,420',
    note: 'Late-night Patna corridor backup.',
  },
];

function getWeekdayFromIsoDate(dateStr: string): number | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getDay();
}

export function buildPlanBForJourney(
  journey: ConnectionJourney,
  predictedArrivalA: string,
  requiredTransferMinutes?: number
): { availableTrains: PlanBOption[]; cancelledTrains: PlanBOption[]; roadOptions: RoadOption[] } {
  const arrMins = parseTimeToMinutes(predictedArrivalA);
  const transferMins =
    requiredTransferMinutes ??
    Math.max(
      0,
      journey.transferMinutes +
        journey.winterBufferMinutes +
        journey.safetyMarginMinutes +
        journey.platformWalkMinutes +
        journey.footbridgeMinutes
    );

  const from = journey.connectingStation || journey.trainB.fromStation || 'Connecting Junction';
  const to = journey.trainB.toStation || 'Final Destination';
  const travelDay = getWeekdayFromIsoDate(journey.journeyDate);

  // If Train A arrival is missing/invalid (--:--), we cannot safely verify post-arrival departure
  const hasArrival = !Number.isNaN(arrMins);
  const earliestReadyMins = hasArrival ? arrMins + transferMins : Infinity;

  const corridorCandidates = MOCK_PLAN_B_TIMETABLE.filter(
    (entry) =>
      stationsMatch(entry.fromStation, from) &&
      stationsMatch(entry.toStation, to) &&
      (travelDay === null || entry.operatingDays.includes(travelDay))
  );

  const mapped: PlanBOption[] = corridorCandidates.map((entry) => {
    const schedDepMins = parseTimeToMinutes(entry.departureTime);
    const effectiveDepMins = schedDepMins + Math.max(0, entry.expectedDelayMinutes);
    const arrivalOffsetMinutes = effectiveDepMins + entry.travelDurationMinutes;
    const waitingMinutes = hasArrival ? effectiveDepMins - arrMins : 0;

    return {
      id: entry.id,
      trainNumber: entry.trainNumber,
      trainName: entry.trainName,
      fromStation: entry.fromStation,
      toStation: entry.toStation,
      departureTime: formatMinutesToHHMM(effectiveDepMins),
      arrivalTime: formatMinutesToHHMM(arrivalOffsetMinutes),
      expectedDelayMinutes: entry.expectedDelayMinutes,
      runningStatus: entry.runningStatus,
      cancellationStatus: entry.runningStatus === 'CANCELLED' ? 'CANCELLED' : 'NOT_CANCELLED',
      operatingDays: entry.operatingDays,
      waitingMinutes,
      travelDurationMinutes: entry.travelDurationMinutes,
      arrivalOffsetMinutes,
      estimatedFareInr: entry.estimatedFareInr,
      suitabilityLabel:
        entry.runningStatus === 'CANCELLED'
          ? 'Cancelled'
          : entry.expectedDelayMinutes > 0
            ? `Delayed +${entry.expectedDelayMinutes}m`
            : 'On Time',
      suitabilityReason: entry.note,
    };
  });

  const cancelledTrains = mapped.filter((t) => t.runningStatus === 'CANCELLED');

  // Filter strictly by:
  // 1. Not cancelled
  // 2. Departs after Train A's predicted arrival + transfer time
  // 3. Operates on travel date & reaches destination (already filtered in corridorCandidates)
  const qualifying = mapped
    .filter((t) => {
      if (t.runningStatus === 'CANCELLED') return false;
      const depMins = parseTimeToMinutes(t.departureTime);
      return hasArrival && depMins >= earliestReadyMins;
    })
    .sort((a, b) => a.arrivalOffsetMinutes - b.arrivalOffsetMinutes);

  const availableTrains = qualifying.map((t, index) => ({
    ...t,
    isMostSuitable: index === 0,
    suitabilityLabel: index === 0 ? 'Earliest Arrival' : t.suitabilityLabel,
  }));

  const roadBase = hasArrival ? arrMins + Math.max(15, journey.transferMinutes) : 900;
  const roadOptions: RoadOption[] = [
    {
      id: 'road-volvo',
      mode: 'INTERCITY_BUS',
      title: `AC Volvo / Sleeper Coach (${from} → ${to})`,
      operatorHint: 'Nearest ISBT / Highway Boarding Point',
      departureNote: `Hourly departures from ${formatMinutesToHHMM(roadBase + 45)}`,
      durationMinutes: 420,
      estimatedFareRange: '₹750 – ₹1,450 (Estimated)',
      suitabilityNote: 'Reliable fallback when rail corridor signals are congested.',
    },
    {
      id: 'road-state',
      mode: 'STATE_BUS',
      title: 'State Roadways Express Bus',
      operatorHint: 'State Transport Bus Stand outside Junction',
      departureNote: 'Every 30–45 mins',
      durationMinutes: 480,
      estimatedFareRange: '₹380 – ₹690 (Estimated)',
      suitabilityNote: 'Budget option with frequent daytime and evening departures.',
    },
    {
      id: 'road-cab',
      mode: 'CAB',
      title: 'Prepaid Station Taxi / Outstation Cab',
      operatorHint: 'Official Railway Prepaid Booth',
      departureNote: 'On-demand pickup at station concourse',
      durationMinutes: 310,
      estimatedFareRange: '₹2,800 – ₹5,400 (Estimated)',
      suitabilityNote: 'Fastest point-to-point option for families or heavy luggage.',
    },
    {
      id: 'road-metro',
      mode: 'METRO',
      title: 'City Metro / Suburban Terminal Transfer',
      operatorHint: 'Adjacent Metro Interchange Gate',
      departureNote: 'Every 5–8 mins (05:30 – 23:00)',
      durationMinutes: 25,
      estimatedFareRange: '₹30 – ₹60 (Estimated)',
      suitabilityNote: 'Fastest way to switch between nearby city railway terminals.',
    },
  ];

  return { availableTrains, cancelledTrains, roadOptions };
}

export const ESCAPE_OPTIONS_REFERENCE: EscapeOption[] = [
  {
    id: 'esc-train',
    category: 'NEXT_TRAIN',
    label: 'Next Unreserved / Express Train (UTS / Current Booking)',
    providerHint: 'Station Current Reservation Counter / UTS App',
    estimatedFareRange: '₹320 – ₹1,850',
    durationMinutes: 480,
    distanceKm: 520,
    confidence: 'High',
    badges: ['SAFEST'],
    recommendedAction: 'Check Current Booking counter 30 mins prior to next express departure.',
  },
  {
    id: 'esc-metro',
    category: 'METRO',
    label: 'Metro Link to Alternate City Terminal',
    providerHint: 'City Metro Feeder Gate',
    estimatedFareRange: '₹25 – ₹60',
    durationMinutes: 26,
    distanceKm: 10,
    confidence: 'High',
    badges: ['FASTEST', 'CHEAPEST'],
    recommendedAction: 'Use metro to reach alternate city stations quickly without road fog traffic.',
  },
  {
    id: 'esc-intercity-bus',
    category: 'INTERCITY_BUS',
    label: 'Intercity AC Bus (ISBT)',
    providerHint: 'State / Private Intercity Coach Terminal',
    estimatedFareRange: '₹750 – ₹1,500',
    durationMinutes: 420,
    distanceKm: 360,
    confidence: 'Medium',
    badges: [],
    recommendedAction: 'Best for regional hops (200–500 km) if onward trains face severe fog hold.',
  },
  {
    id: 'esc-state-bus',
    category: 'STATE_BUS',
    label: 'State Roadways Express Bus',
    providerHint: 'Main Bus Stand near Junction',
    estimatedFareRange: '₹350 – ₹700',
    durationMinutes: 480,
    distanceKm: 360,
    confidence: 'High',
    badges: ['CHEAPEST'],
    recommendedAction: 'Frequent fixed-tariff departures throughout day and evening.',
  },
  {
    id: 'esc-cab',
    category: 'CAB',
    label: 'Prepaid Station Cab / Outstation Taxi',
    providerHint: 'Official Railway Prepaid Taxi Booth',
    estimatedFareRange: '₹320 (Local) · ₹3,200+ (Intercity)',
    durationMinutes: 22,
    distanceKm: 9,
    confidence: 'Medium',
    badges: ['FASTEST'],
    recommendedAction: 'Prefer official station prepaid booths for fixed tariffs and verified drivers.',
  },
  {
    id: 'esc-auto',
    category: 'AUTO',
    label: 'Prepaid Auto-Rickshaw',
    providerHint: 'Junction Exit Prepaid Stand',
    estimatedFareRange: '₹120 – ₹220',
    durationMinutes: 28,
    distanceKm: 8,
    confidence: 'High',
    badges: [],
    recommendedAction: 'Collect fixed-fare slip before boarding to avoid surge pricing.',
  },
  {
    id: 'esc-city-bus',
    category: 'CITY_BUS',
    label: 'City Feeder Bus',
    providerHint: 'Station Forecourt Bus Bay',
    estimatedFareRange: '₹15 – ₹30',
    durationMinutes: 40,
    distanceKm: 9,
    confidence: 'Medium',
    badges: ['CHEAPEST'],
    recommendedAction: 'Low-cost link to nearest ISBT bus stand during daytime.',
  },
  {
    id: 'esc-erickshaw',
    category: 'E_RICKSHAW',
    label: 'Last-Mile E-Rickshaw',
    providerHint: 'Main Gate Pickup Zone',
    estimatedFareRange: '₹20 – ₹50',
    durationMinutes: 12,
    distanceKm: 2,
    confidence: 'High',
    badges: [],
    recommendedAction: 'Short hops to nearby retiring accommodations or local stands.',
  },
  {
    id: 'esc-walk',
    category: 'WALK_WAIT',
    label: 'IRCTC Executive Lounge / Upper-Class Waiting Room',
    providerHint: 'Platform 1 Concourse',
    estimatedFareRange: '₹0 (Valid PNR Hall) – ₹350 (Lounge)',
    durationMinutes: 180,
    distanceKm: 0.2,
    confidence: 'High',
    badges: ['SAFEST'],
    recommendedAction: 'Safest overnight option when stranded between 22:00 and 05:00.',
  },
];

export const DELAY_HISTORY_DATA = {
  corridors: [
    { corridor: 'Delhi – Agra – Bhopal', avgDelay: 24, fogDelayAvg: 44, onTimeRate: 68 },
    { corridor: 'Kanpur – New Delhi', avgDelay: 39, fogDelayAvg: 72, onTimeRate: 51 },
    { corridor: 'Prayagraj – New Delhi', avgDelay: 46, fogDelayAvg: 84, onTimeRate: 46 },
    { corridor: 'Howrah – Patna – Delhi', avgDelay: 52, fogDelayAvg: 95, onTimeRate: 42 },
    { corridor: 'Jaipur – Delhi NCR', avgDelay: 18, fogDelayAvg: 31, onTimeRate: 77 },
  ],
  monthlyTrend: [
    { month: 'Oct', avgDelay: 12, safeRate: 93 },
    { month: 'Nov', avgDelay: 19, safeRate: 88 },
    { month: 'Dec', avgDelay: 43, safeRate: 73 },
    { month: 'Jan', avgDelay: 59, safeRate: 64 },
    { month: 'Feb', avgDelay: 23, safeRate: 85 },
    { month: 'Mar', avgDelay: 11, safeRate: 94 },
  ],
};

export const SIMULATION_SCENARIOS: SimulationScenario[] = [
  {
    id: 'sim-ontime',
    title: '1. Train on time',
    subtitle: 'Clear visibility with 0m delay and steady 50m slack.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Running on schedule with full buffer.' },
      { minuteOffset: 40, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Approaching junction on time.' },
      { minuteOffset: 80, trainADelay: 2, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Minor 2-minute caution order.' },
      { minuteOffset: 120, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Arrived safely with comfortable transfer time.' },
    ],
  },
  {
    id: 'sim-steady-delay',
    title: '2. Steady delay increase',
    subtitle: 'Dense winter fog slows Train A gradually from SAFE into RISKY.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 10, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Light fog reported (+10m).' },
      { minuteOffset: 35, trainADelay: 24, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Speed restricted; buffer tightens.' },
      { minuteOffset: 75, trainADelay: 38, trainBDelay: 0, dataAgeMinutes: 3, noteKey: 'Slack drops below 20 mins — RISKY.' },
      { minuteOffset: 110, trainADelay: 44, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Prepare luggage near door; Plan B shortlisted.' },
    ],
  },
  {
    id: 'sim-recovery',
    title: '3. Delay recovery',
    subtitle: 'Starts +38m late (RISKY) then recovers time to SAFE.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 38, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Entered corridor +38m late (RISKY).' },
      { minuteOffset: 40, trainADelay: 26, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Fog cleared; recovered 12 mins.' },
      { minuteOffset: 85, trainADelay: 15, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Connection recovered back to SAFE.' },
      { minuteOffset: 120, trainADelay: 12, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Comfortable transfer margin at station.' },
    ],
  },
  {
    id: 'sim-sudden-jump',
    title: '4. Sudden delay jump',
    subtitle: 'Signal hold adds +35m rapidly, flipping SAFE directly into MISSED.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 10, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Normal progress — SAFE.' },
      { minuteOffset: 40, trainADelay: 14, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Held briefly at loop signal.' },
      { minuteOffset: 70, trainADelay: 54, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Sudden +40m signal fault delay — MISSED.' },
      { minuteOffset: 110, trainADelay: 62, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Plan B and Escape Plan activated.' },
    ],
  },
  {
    id: 'sim-data-gap',
    title: '5. 25-minute data gap',
    subtitle: 'Telemetry stops updating for 25 minutes, triggering UNCERTAIN.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 15, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Fresh updates — SAFE.' },
      { minuteOffset: 35, trainADelay: 15, trainBDelay: 0, dataAgeMinutes: 18, noteKey: 'Update older than 15 mins — UNCERTAIN.' },
      { minuteOffset: 75, trainADelay: 15, trainBDelay: 0, dataAgeMinutes: 25, noteKey: '25-min signal blackspot; verify announcement.' },
      { minuteOffset: 110, trainADelay: 28, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Signal restored with +28m delay.' },
    ],
  },
  {
    id: 'sim-platform-change',
    title: '6. Platform reassignment',
    subtitle: 'Platform change adds +10m footbridge walking penalty.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 18, trainBDelay: 0, dataAgeMinutes: 2, platformA: 'Platform 2', footbridgeMinutes: 3, noteKey: 'Same-side platform arrival — SAFE.' },
      { minuteOffset: 45, trainADelay: 20, trainBDelay: 0, dataAgeMinutes: 1, platformA: 'Platform 14', footbridgeMinutes: 12, noteKey: 'Moved to PF 14 (+9m footbridge walk) — RISKY.' },
      { minuteOffset: 90, trainADelay: 24, trainBDelay: 0, dataAgeMinutes: 1, platformA: 'Platform 14', footbridgeMinutes: 12, noteKey: 'Use main FOB escalator immediately upon arrival.' },
      { minuteOffset: 120, trainADelay: 24, trainBDelay: 0, dataAgeMinutes: 1, platformA: 'Platform 14', footbridgeMinutes: 12, noteKey: 'Arrived Platform 14; proceed straight to FOB.' },
    ],
  },
  {
    id: 'sim-train-b-delayed',
    title: '7. Second train also delayed',
    subtitle: 'Train B +20m delay restores slack for a delayed Train A.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 42, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Train A +42m late — RISKY.' },
      { minuteOffset: 45, trainADelay: 44, trainBDelay: 20, dataAgeMinutes: 2, noteKey: 'Train B delayed +20m; slack opens back up.' },
      { minuteOffset: 90, trainADelay: 40, trainBDelay: 25, dataAgeMinutes: 1, noteKey: 'Connection stabilized to SAFE margin.' },
      { minuteOffset: 120, trainADelay: 40, trainBDelay: 25, dataAgeMinutes: 1, noteKey: 'Smooth onward transfer confirmed.' },
    ],
  },
  {
    id: 'sim-missed-recovery',
    title: '8. Missed connection & recovery',
    subtitle: 'Full end-to-end breakdown into MISSED + Plan B + TDR window.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 18, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Nominal delay (+18m).' },
      { minuteOffset: 40, trainADelay: 42, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'Slack drops below 10 mins — RISKY.' },
      { minuteOffset: 80, trainADelay: 64, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Available slack negative — MISSED.' },
      { minuteOffset: 120, trainADelay: 70, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'Review Plan B trains, Escape Plan & Refund window.' },
    ],
  },
];

export const ADMIN_REPLAY_SCENARIOS: SimulationScenario[] = [
  {
    id: 'admin-sim-ontime',
    title: '1. Train running on time',
    subtitle: 'Clear visibility with 0m–2m delay and comfortable SAFE slack.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Running on schedule (SAFE).' },
      { minuteOffset: 30, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Passing intermediate loop on time (SAFE).' },
      { minuteOffset: 60, trainADelay: 2, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Minor 2m caution order (SAFE).' },
      { minuteOffset: 90, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Approaching junction right on schedule (SAFE).' },
    ],
  },
  {
    id: 'admin-sim-gradual',
    title: '2. Delay gradually increasing',
    subtitle: 'Fog slowdown moves connection from SAFE → RISKY → MISSED.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Clear start, 0m delay (SAFE).' },
      { minuteOffset: 30, trainADelay: 14, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Fog deepens (+14m), slack tightens (RISKY).' },
      { minuteOffset: 60, trainADelay: 24, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: +24m late, only 1m slack left (RISKY).' },
      { minuteOffset: 90, trainADelay: 34, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: +34m late, slack negative (MISSED).' },
    ],
  },
  {
    id: 'admin-sim-recovery',
    title: '3. Train recovering from delay',
    subtitle: 'Starts +22m late (RISKY) and makes up time back into SAFE.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 22, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Entered corridor +22m late (RISKY).' },
      { minuteOffset: 30, trainADelay: 12, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Fog lifting, recovered 10m (RISKY).' },
      { minuteOffset: 60, trainADelay: 4, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Clear mainline run, recovered to SAFE.' },
      { minuteOffset: 90, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Back on time with full transfer cushion (SAFE).' },
    ],
  },
  {
    id: 'admin-sim-sudden-jump',
    title: '4. Sudden delay jump',
    subtitle: 'Signal failure jumps delay from +4m (SAFE) straight to +42m (MISSED).',
    keyframes: [
      { minuteOffset: 0, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Normal progress (SAFE).' },
      { minuteOffset: 30, trainADelay: 4, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Brief +4m caution (SAFE).' },
      { minuteOffset: 60, trainADelay: 42, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Sudden +42m signal hold — MISSED! Plan B triggered.' },
      { minuteOffset: 90, trainADelay: 50, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: +50m delay — review next suitable Plan B train.' },
    ],
  },
  {
    id: 'admin-sim-no-update-25',
    title: '5. No update for 25 minutes',
    subtitle: 'Telemetry stops updating for 25m, flipping connection to UNCERTAIN.',
    keyframes: [
      { minuteOffset: 0, trainADelay: 0, trainBDelay: 0, dataAgeMinutes: 2, noteKey: 'SIMULATED: Fresh reading 2m old (SAFE).' },
      { minuteOffset: 30, trainADelay: 10, trainBDelay: 0, dataAgeMinutes: 18, noteKey: 'SIMULATED: 18m without update — UNCERTAIN (not live).' },
      { minuteOffset: 60, trainADelay: 10, trainBDelay: 0, dataAgeMinutes: 25, noteKey: 'SIMULATED: 25 minutes stale — UNCERTAIN. Last known state preserved.' },
      { minuteOffset: 90, trainADelay: 18, trainBDelay: 0, dataAgeMinutes: 1, noteKey: 'SIMULATED: Telemetry restored at +18m delay (RISKY).' },
    ],
  },
];

export const MOCK_MONITORED_JOURNEY: ConnectionJourney = {
  id: 'mock-ndls-demo',
  label: 'Bhopal Jn (BPL) → New Delhi (NDLS) → Mumbai Central (MMCT)',
  journeyDate: new Date().toISOString().slice(0, 10),
  trainA: {
    trainNumberOrName: '12002 Bhopal Shatabdi Express',
    trainNumber: '12002',
    trainName: 'Bhopal Shatabdi Express',
    fromStation: 'Bhopal Jn (BPL)',
    toStation: 'New Delhi (NDLS)',
    scheduledTime: '15:50',
    expectedDelayMinutes: 15,
    lastUpdated: new Date(Date.now() - 2 * 60000).toISOString(),
    platform: 'Platform 1',
    coachPosition: 'B2',
    runningStatus: 'DELAYED',
  },
  trainB: {
    trainNumberOrName: '12952 Mumbai Tejas Rajdhani',
    trainNumber: '12952',
    trainName: 'Mumbai Tejas Rajdhani',
    fromStation: 'New Delhi (NDLS)',
    toStation: 'Mumbai Central (MMCT)',
    scheduledTime: '16:55',
    expectedDelayMinutes: 0,
    lastUpdated: new Date(Date.now() - 1 * 60000).toISOString(),
    platform: 'Platform 3',
    coachPosition: 'A1',
    runningStatus: 'ON_TIME',
  },
  connectingStation: 'New Delhi (NDLS)',
  transferProfile: 'normal',
  transferMinutes: 15,
  winterBufferMinutes: 20,
  winterBufferEnabled: true,
  safetyMarginMinutes: 0,
  platformWalkMinutes: 2,
  footbridgeMinutes: 3,
  inAppAlerts: true,
  emailAlerts: false,
  emailAddress: 'traveller@example.com',
  ticketRelationship: 'SEPARATE',
  dataSource: 'SIMULATED',
  dataUnavailable: false,
  apiError: null,
  lastKnownStatus: 'RISKY',
  lastUpdatedMinutesAgo: 2,
  lastUpdatedAtIso: new Date(Date.now() - 2 * 60000).toISOString(),
  shareToken: 'mock-ndls',
  protectionActive: true,
  createdAt: new Date().toISOString(),
};
