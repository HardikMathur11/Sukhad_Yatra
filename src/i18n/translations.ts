import {
  ConnectionEvaluation,
  ConnectionJourney,
  ConnectionStatus,
  Language,
  ProtectionState,
} from '../types/fogMode';

export interface LanguageOption {
  code: Language;
  nativeLabel: string;
  englishLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam' },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi' },
];

export interface FeatureCardCopy {
  title: string;
  desc: string;
}

export interface TranslationDict {
  brand: string;
  corePromise: string;
  supportingMessage: string;
  homeHeading: string;
  homeSubtitle: string;
  protectMyConnection: string;
  viewProtection: string;
  back: string;
  bottomNav: {
    home: string;
    myJourney: string;
    alerts: string;
    help: string;
  };
  features: {
    addConnection: FeatureCardCopy;
    myJourney: FeatureCardCopy;
    connectionProtection: FeatureCardCopy;
    planB: FeatureCardCopy;
    escapePlan: FeatureCardCopy;
    pnrAssistant: FeatureCardCopy;
    platformWatch: FeatureCardCopy;
    liveAlerts: FeatureCardCopy;
    pickupMode: FeatureCardCopy;
    refundAssistant: FeatureCardCopy;
    nightSafety: FeatureCardCopy;
    delayHistory: FeatureCardCopy;
    winterBuffer: FeatureCardCopy;
    fogReplay: FeatureCardCopy;
    coach3d: FeatureCardCopy;
    settingsHelp: FeatureCardCopy;
  };
  status: Record<ConnectionStatus, string>;
  statusSummary: Record<ConnectionStatus, string>;
  protectionState: Record<ProtectionState, string>;
  promise: {
    heading: string;
    sub: string;
    steps: [
      { title: string; desc: string },
      { title: string; desc: string },
      { title: string; desc: string },
      { title: string; desc: string },
    ];
  };
  wizard: {
    title: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    step5: string;
    transferQuestion: string;
    trainNameOrNumber: string;
    trainNumber: string;
    trainName: string;
    boardingStation: string;
    connectingStation: string;
    finalDestination: string;
    journeyDate: string;
    userEmail: string;
    scheduledArrival: string;
    scheduledDeparture: string;
    expectedDelayOpt: string;
    platformOpt: string;
    fast: string;
    normal: string;
    luggage: string;
    elderly: string;
    elderlyWheelchair: string;
    wheelchair: string;
    customTime: string;
    winterBuffer: string;
    winterBufferHelp: string;
    safetyMargin: string;
    safetyMarginHelp: string;
    platformWalk: string;
    platformWalkHelp: string;
    footbridgeTime: string;
    footbridgeHelp: string;
    notificationsLabel: string;
    editBtn: string;
    activateBtn: string;
    nextBtn: string;
    prevBtn: string;
  };
  protection: {
    title: string;
    timeRemaining: string;
    trainAExpectedArrival: string;
    trainBExpectedDeparture: string;
    requiredTransferTime: string;
    availableSlack: string;
    latestUpdate: string;
    monitoringState: string;
    viewPlanB: string;
    disclaimer: string;
  };
  planB: {
    title: string;
    subtitle: string;
    fastest: string;
    earliest: string;
    earliestArrival: string;
    lowestWait: string;
    roadTitle: string;
    mostSuitable: string;
    cancelledExcluded: string;
    emptyTitle: string;
    emptySubtitle: string;
  };
  alertsUi: {
    historyTitle: string;
    decisionDeadline: string;
    latestUpdate: string;
    nextAction: string;
    noAlertsTitle: string;
    noAlertsDesc: string;
    backendReadyBadge: string;
  };
  empty: {
    title: string;
    subtitle: string;
    cta: string;
  };
  common: {
    trainA: string;
    trainB: string;
    mins: string;
    delay: string;
    scheduled: string;
    expected: string;
    edit: string;
    delete: string;
    save: string;
    reset: string;
    all: string;
    unread: string;
    copyLink: string;
    copied: string;
    play: string;
    pause: string;
    restart: string;
    markAllRead: string;
    clearAll: string;
    open: string;
    noGuaranteeNote: string;
  };
}

const EN_DICT: TranslationDict = {
  brand: 'Sukhad Yatra',
  corePromise: 'Smarter Journeys. Safer Connections.',
  supportingMessage:
    'We monitor your connecting trains, predict connection risks, alert you early and help you find alternative travel options.',
  homeHeading: 'Your Journey, Protected.',
  homeSubtitle: 'Never face a connecting journey alone.',
  protectMyConnection: 'Protect My Connection',
  viewProtection: 'View Active Protection',
  back: 'Back',
  bottomNav: {
    home: 'Home',
    myJourney: 'My Journey',
    alerts: 'Alerts',
    help: 'Help',
  },
  features: {
    addConnection: { title: 'Plan Journey', desc: 'Add your 2 trains & transfer time' },
    myJourney: { title: 'My Journeys', desc: 'Manage trips, add connections, Plan B & Escape Plan' },
    connectionProtection: { title: 'Connection Check', desc: 'Check if you will catch your next train' },
    planB: { title: 'Plan B', desc: 'Next trains & buses if your train is late' },
    escapePlan: { title: 'Escape Plan', desc: 'Bus, metro & cab options if missed' },
    pnrAssistant: { title: 'PNR & Ticket Rules', desc: 'Single ticket vs separate ticket rules' },
    platformWatch: { title: 'Platform Walk', desc: 'Check platforms & footbridge walk time' },
    liveAlerts: { title: 'Travel Alerts', desc: 'Early delay & missed-train warnings' },
    pickupMode: { title: 'Family Pickup', desc: 'Share live train arrival link with family' },
    refundAssistant: { title: 'Ticket Refund Help', desc: '3-hour rule & easy refund steps' },
    nightSafety: { title: 'Night Safety', desc: 'Safe station waiting rooms & 139 help' },
    delayHistory: { title: 'Past Fog Delays', desc: 'Typical winter delay trends by route' },
    winterBuffer: { title: 'Winter Extra Time', desc: 'Add extra cushion for fog season' },
    fogReplay: { title: 'Delay Demo', desc: 'Watch sample delay examples' },
    coach3d: { title: '3D Coach Guide', desc: 'See your coach position & station map' },
    settingsHelp: { title: 'Settings & Help', desc: 'Change language & simple app guide' },
  },
  status: {
    SAFE: 'SAFE',
    RISKY: 'RISKY',
    MISSED: 'MISSED',
    UNCERTAIN: 'UNCERTAIN',
  },
  statusSummary: {
    SAFE: 'Your connection is currently safe.',
    RISKY: 'Your connection is at risk. We are preparing alternatives.',
    MISSED: 'Your connection is likely missed. View Plan B and Escape Plan options.',
    UNCERTAIN: 'Required train data is unavailable or outdated. Verify station status before deciding.',
  },
  protectionState: {
    MONITORING_ACTIVE: 'Monitoring Active',
    RISK_DETECTED: 'Risk Detected',
    ALTERNATIVES_READY: 'Alternatives Ready',
    ACTION_REQUIRED: 'Action Required',
  },
  promise: {
    heading: 'How Sukhad Yatra Protects Your Connection',
    sub: 'Four simple steps built for connecting train journeys in India.',
    steps: [
      { title: '1. Watch Both Trains', desc: 'Track your first and second train together using live and scheduled timings.' },
      { title: '2. Check Buffer Time', desc: 'See clearly if you have enough walking and safety time to catch your next train.' },
      { title: '3. Get Early Warnings', desc: 'Receive timely alerts in English or Hindi whenever a delay puts your transfer at risk.' },
      { title: '4. Switch to Backup', desc: 'View next available trains, buses, or cabs before you even reach the junction.' },
    ],
  },
  wizard: {
    title: 'Add Connection',
    step1: 'First Train',
    step2: 'Second Train',
    step3: 'Transfer Requirements',
    step4: 'Safety Settings',
    step5: 'Review & Activate',
    transferQuestion: 'How much time do you need to change trains?',
    trainNameOrNumber: 'Train name or number',
    trainNumber: 'Train number',
    trainName: 'Train name',
    boardingStation: 'Source station',
    connectingStation: 'Connecting station',
    finalDestination: 'Destination station',
    journeyDate: 'Journey date',
    userEmail: 'User email',
    scheduledArrival: 'Scheduled arrival',
    scheduledDeparture: 'Scheduled departure',
    expectedDelayOpt: 'Expected delay in mins (optional)',
    platformOpt: 'Platform number (optional)',
    fast: 'Fast: 10 minutes',
    normal: 'Normal: 15 minutes',
    luggage: 'Luggage: 20 minutes',
    elderly: 'Elderly: 25 minutes',
    elderlyWheelchair: 'Elderly/Wheelchair: 25 minutes',
    wheelchair: 'Wheelchair assistance: 30 minutes',
    customTime: 'Custom time (minutes)',
    winterBuffer: 'Winter buffer',
    winterBufferHelp: 'Extra time reserved for winter fog slowdowns on North & East India routes.',
    safetyMargin: 'Additional safety margin',
    safetyMarginHelp: 'Personal cushion so you reach Train B before doors close.',
    platformWalk: 'Platform walking time',
    platformWalkHelp: 'Time needed to walk along arrival and departure platforms.',
    footbridgeTime: 'Footbridge or station transfer time',
    footbridgeHelp: 'Time to cross a Foot Overbridge (FOB), lift, or adjacent terminal.',
    notificationsLabel: 'Alert preferences',
    editBtn: 'Edit',
    activateBtn: 'Activate Connection Protection',
    nextBtn: 'Continue',
    prevBtn: 'Previous',
  },
  protection: {
    title: 'Connection Check',
    timeRemaining: 'Time left until 2nd train departs',
    trainAExpectedArrival: '1st train expected arrival',
    trainBExpectedDeparture: '2nd train expected departure',
    requiredTransferTime: 'Time needed to switch trains',
    availableSlack: 'Extra buffer time left',
    latestUpdate: 'Last updated',
    monitoringState: 'Trip status',
    viewPlanB: 'See Next Trains (Plan B)',
    disclaimer:
      'Sukhad Yatra checks risk using your timings and available train schedules. Indian Railways only covers missed-connection refunds under linked-PNR rules.',
  },
  planB: {
    title: 'Plan B: Next Available Trains',
    subtitle: 'Next suitable onward trains operating on your travel date after your predicted arrival + transfer time.',
    fastest: 'Fastest',
    earliest: 'Earliest departure',
    earliestArrival: 'Earliest arrival',
    lowestWait: 'Lowest waiting time',
    roadTitle: 'Alternative Bus & Road Transport',
    mostSuitable: 'Next Suitable Train',
    cancelledExcluded: 'Cancelled trains are automatically excluded. Remaining trains are ranked by earliest destination arrival.',
    emptyTitle: 'No qualifying Plan B train found for this date and arrival window',
    emptySubtitle: 'No non-cancelled train departs after your predicted Train A arrival plus transfer time on this travel date. Check Escape Plan for bus, metro, or cab recovery.',
  },
  alertsUi: {
    historyTitle: 'Alert History',
    decisionDeadline: 'Decision deadline',
    latestUpdate: 'Latest train update',
    nextAction: 'Next action',
    noAlertsTitle: 'No alerts in history yet',
    noAlertsDesc: 'Smart Alerts are created automatically whenever your connection risk state changes.',
    backendReadyBadge: 'Travel Alerts Active',
  },
  empty: {
    title: 'No connecting journey added yet',
    subtitle: 'Add your two connecting trains to check transfer safety, get early alerts, and view Plan B options.',
    cta: 'Add Connection',
  },
  common: {
    trainA: 'First Train (Train A)',
    trainB: 'Second Train (Train B)',
    mins: 'mins',
    delay: 'Delay',
    scheduled: 'Scheduled',
    expected: 'Expected',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    reset: 'Reset',
    all: 'All',
    unread: 'Unread',
    copyLink: 'Copy Link',
    copied: 'Copied',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    markAllRead: 'Mark All Read',
    clearAll: 'Clear All',
    open: 'Open',
    noGuaranteeNote: 'Estimated schedule & delay calculation — verify official railway announcements at station.',
  },
};

const HI_DICT: TranslationDict = {
  brand: 'Sukhad Yatra',
  corePromise: 'बेहतर यात्रा। सुरक्षित कनेक्शन।',
  supportingMessage:
    'हम आपकी दोनों कनेक्टिंग ट्रेनों पर नज़र रखते हैं, जोखिम का अनुमान लगाते हैं, समय से पहले अलर्ट देते हैं और विकल्प खोजने में मदद करते हैं।',
  homeHeading: 'आपकी यात्रा, सुरक्षित।',
  homeSubtitle: 'कनेक्टिंग यात्रा में कभी अकेले न पड़ें।',
  protectMyConnection: 'मेरा कनेक्शन सुरक्षित करें',
  viewProtection: 'सक्रिय सुरक्षा देखें',
  back: 'वापस',
  bottomNav: { home: 'होम', myJourney: 'मेरी यात्रा', alerts: 'अलर्ट', help: 'सहायता' },
  features: {
    addConnection: { title: 'कनेक्शन जोड़ें', desc: 'ट्रेन A, ट्रेन B और बदलाव समय भरें' },
    myJourney: { title: 'मेरी यात्रा', desc: 'सहेजे गए कनेक्शन देखें और बदलें' },
    connectionProtection: { title: 'कनेक्शन सुरक्षा', desc: 'लाइव स्लैक और जोखिम निगरानी' },
    planB: { title: 'प्लान B', desc: 'वैकल्पिक ट्रेनें और सड़क विकल्प' },
    escapePlan: { title: 'एस्केप प्लान', desc: 'ट्रेन, बस, मेट्रो और कैब विकल्प' },
    pnrAssistant: { title: 'PNR सहायक', desc: 'लिंक्ड बनाम अलग टिकट नियम' },
    platformWatch: { title: 'प्लेटफॉर्म वॉच', desc: 'प्लेटफॉर्म और फुटओवरब्रिज समय' },
    liveAlerts: { title: 'लाइव अलर्ट', desc: 'समय से पहले जोखिम की सूचना' },
    pickupMode: { title: 'पिकअप मोड', desc: 'परिवार को लाइव आगमन लिंक भेजें' },
    refundAssistant: { title: 'रिफंड सहायक', desc: 'TDR नियम और समय-सीमा' },
    nightSafety: { title: 'नाइट सेफ्टी', desc: 'देर रात स्टेशन प्रतीक्षा सुरक्षा' },
    delayHistory: { title: 'देरी इतिहास', desc: 'ऐतिहासिक कोहरा देरी डेटा' },
    winterBuffer: { title: 'विंटर बफर', desc: 'कोहरे और सुरक्षा का अतिरिक्त समय' },
    fogReplay: { title: 'फॉग रीप्ले', desc: '8 रेलवे कोहरा स्थितियों का सिमुलेशन' },
    coach3d: { title: '3D कोच व प्लेटफॉर्म', desc: 'ट्रेन, कोच और फुटओवरब्रिज दृश्य' },
    settingsHelp: { title: 'सेटिंग्स व सहायता', desc: 'भाषा, नियम और यात्री मार्गदर्शिका' },
  },
  status: { SAFE: 'सुरक्षित', RISKY: 'जोखिम भरा', MISSED: 'छूट सकती है', UNCERTAIN: 'अनिश्चित' },
  statusSummary: {
    SAFE: 'आपका कनेक्शन फ़िलहाल सुरक्षित है।',
    RISKY: 'आपका कनेक्शन जोखिम में है। हम विकल्प तैयार कर रहे हैं।',
    MISSED: 'आपका कनेक्शन छूटने की संभावना है। प्लान B और एस्केप प्लान देखें।',
    UNCERTAIN: 'आवश्यक ट्रेन डेटा उपलब्ध नहीं या पुराना है। स्टेशन घोषणा ज़रूर जाँचें।',
  },
  protectionState: {
    MONITORING_ACTIVE: 'निगरानी सक्रिय',
    RISK_DETECTED: 'जोखिम पहचाना गया',
    ALTERNATIVES_READY: 'विकल्प तैयार',
    ACTION_REQUIRED: 'तुरंत कार्रवाई ज़रूरी',
  },
  promise: {
    heading: 'Sukhad Yatra आपके कनेक्शन की रक्षा कैसे करता है',
    sub: 'भारतीय रेल कनेक्टिंग यात्राओं के लिए चार-चरणीय सुरक्षा प्रक्रिया।',
    steps: [
      { title: '1. निगरानी (MONITOR)', desc: 'उपलब्ध डेटा के आधार पर दोनों ट्रेनों की लगातार निगरानी।' },
      { title: '2. पूर्वानुमान (PREDICT)', desc: 'आगमन/प्रस्थान बदलाव और कनेक्शन जोखिम की गणना।' },
      { title: '3. अलर्ट (ALERT)', desc: 'कनेक्शन जोखिम में आते ही समय से पहले सूचना देना।' },
      { title: '4. समाधान (RECOVER)', desc: 'वैकल्पिक ट्रेन, बस, कैब और अन्य यात्रा विकल्प सुझाना।' },
    ],
  },
  wizard: {
    title: 'नया कनेक्शन जोड़ें',
    step1: 'पहली ट्रेन',
    step2: 'दूसरी ट्रेन',
    step3: 'ट्रांसफर आवश्यकता',
    step4: 'सुरक्षा सेटिंग्स',
    step5: 'समीक्षा और सक्रिय करें',
    transferQuestion: 'ट्रेन बदलने के लिए आपको कितना समय चाहिए?',
    trainNameOrNumber: 'ट्रेन का नाम या नंबर',
    trainNumber: 'ट्रेन नंबर',
    trainName: 'ट्रेन का नाम',
    boardingStation: 'प्रारंभिक स्टेशन',
    connectingStation: 'कनेक्टिंग स्टेशन',
    finalDestination: 'गंतव्य स्टेशन',
    journeyDate: 'यात्रा तिथि',
    userEmail: 'उपयोगकर्ता ईमेल',
    scheduledArrival: 'निर्धारित आगमन',
    scheduledDeparture: 'निर्धारित प्रस्थान',
    expectedDelayOpt: 'अनुमानित देरी मिनटों में (वैकल्पिक)',
    platformOpt: 'प्लेटफॉर्म नंबर (वैकल्पिक)',
    fast: 'तेज़: 10 मिनट',
    normal: 'सामान्य: 15 मिनट',
    luggage: 'सामान के साथ: 20 मिनट',
    elderly: 'बुजुर्ग यात्री: 25 मिनट',
    elderlyWheelchair: 'बुजुर्ग / व्हीलचेयर: 25 मिनट',
    wheelchair: 'व्हीलचेयर सहायता: 30 मिनट',
    customTime: 'कस्टम समय (मिनट)',
    winterBuffer: 'विंटर बफर (कोहरा सुरक्षा)',
    winterBufferHelp: 'उत्तर और पूर्वी भारत में सर्दियों के कोहरे की अचानक देरी के लिए अतिरिक्त समय।',
    safetyMargin: 'अतिरिक्त सुरक्षा मार्जिन',
    safetyMarginHelp: 'ट्रेन B के दरवाज़े बंद होने से पहले पहुँचने का व्यक्तिगत मार्जिन।',
    platformWalk: 'प्लेटफॉर्म चलने का समय',
    platformWalkHelp: 'आगमन और प्रस्थान प्लेटफॉर्म पर चलने का समय।',
    footbridgeTime: 'फुटओवरब्रिज / स्टेशन ट्रांसफर समय',
    footbridgeHelp: 'ओवरब्रिज (FOB), लिफ्ट या नज़दीकी टर्मिनल बदलने में लगने वाला समय।',
    notificationsLabel: 'सूचना प्राथमिकताएं',
    editBtn: 'संपादित करें',
    activateBtn: 'कनेक्शन सुरक्षा सक्रिय करें',
    nextBtn: 'आगे बढ़ें',
    prevBtn: 'पीछे',
  },
  protection: {
    title: 'कनेक्शन सुरक्षा',
    timeRemaining: 'ट्रेन B प्रस्थान में शेष समय',
    trainAExpectedArrival: 'ट्रेन A अनुमानित आगमन',
    trainBExpectedDeparture: 'ट्रेन B अनुमानित प्रस्थान',
    requiredTransferTime: 'आवश्यक ट्रांसफर समय',
    availableSlack: 'उपलब्ध स्लैक (बफर)',
    latestUpdate: 'ताज़ा अपडेट',
    monitoringState: 'सुरक्षा स्थिति',
    viewPlanB: 'प्लान B देखें',
    disclaimer:
      'Sukhad Yatra आपके इनपुट और उपलब्ध समय-सारणी से जोखिम की गणना करता है। जब तक वैध लिंक्ड-PNR नियम लागू न हो, कनेक्शन की गारंटी नहीं मानी जाती।',
  },
  planB: {
    title: 'प्लान B — वैकल्पिक यात्राएं',
    subtitle: 'आपकी ट्रेन A के अनुमानित आगमन और ट्रांसफर समय के बाद चलने वाली अगली उपयुक्त ट्रेनें।',
    fastest: 'सबसे तेज़',
    earliest: 'सबसे पहले प्रस्थान',
    earliestArrival: 'सबसे पहले आगमन',
    lowestWait: 'सबसे कम प्रतीक्षा',
    roadTitle: 'वैकल्पिक बस और सड़क परिवहन',
    mostSuitable: 'अगली सबसे उपयुक्त ट्रेन',
    cancelledExcluded: 'रद्द ट्रेनें अपने आप हटा दी जाती हैं। बाकी विकल्प गंतव्य पर सबसे पहले पहुँचने के अनुसार क्रमबद्ध हैं।',
    emptyTitle: 'इस तिथि और समय के लिए कोई वैकल्पिक ट्रेन उपलब्ध नहीं है',
    emptySubtitle: 'आपके अनुमानित आगमन और ट्रांसफर समय के बाद कोई सक्रिय ट्रेन नहीं मिली। बस, मेट्रो या कैब के लिए एस्केप प्लान देखें।',
  },
  alertsUi: {
    historyTitle: 'अलर्ट इतिहास (Alert History)',
    decisionDeadline: 'निर्णय समय-सीमा',
    latestUpdate: 'ताज़ा ट्रेन अपडेट',
    nextAction: 'अगला कदम',
    noAlertsTitle: 'अभी कोई अलर्ट इतिहास नहीं है',
    noAlertsDesc: 'जब भी आपका कनेक्शन स्टेटस बदलेगा, स्मार्ट अलर्ट यहाँ दिखेगा।',
    backendReadyBadge: 'मॉक नोटिफिकेशन सिस्टम · बैकएंड तैयार',
  },
  empty: {
    title: 'अभी कोई कनेक्टिंग यात्रा नहीं जुड़ी है',
    subtitle: 'जोखिम निगरानी, प्लान B और अलर्ट सक्रिय करने के लिए अपनी पहली ट्रेन A और ट्रेन B जोड़ें।',
    cta: 'कनेक्शन जोड़ें',
  },
  common: {
    trainA: 'पहली ट्रेन (ट्रेन A)',
    trainB: 'दूसरी ट्रेन (ट्रेन B)',
    mins: 'मिनट',
    delay: 'देरी',
    scheduled: 'निर्धारित',
    expected: 'अनुमानित',
    edit: 'बदलें',
    delete: 'हटाएं',
    save: 'सहेजें',
    reset: 'रीसेट',
    all: 'सभी',
    unread: 'अपठित',
    copyLink: 'लिंक कॉपी करें',
    copied: 'कॉपी हो गया',
    play: 'चलाएं',
    pause: 'रोकें',
    restart: 'पुनः शुरू',
    markAllRead: 'सभी पठित करें',
    clearAll: 'सभी साफ करें',
    open: 'खोलें',
    noGuaranteeNote: 'अनुमानित समय गणना — कृपया स्टेशन की आधिकारिक घोषणा अवश्य जाँचें।',
  },
};

function makeRegionalDict(
  overrides: Partial<Omit<TranslationDict, 'features'>> & {
    bottomNav: TranslationDict['bottomNav'];
    status: TranslationDict['status'];
    statusSummary: TranslationDict['statusSummary'];
    protectionState: TranslationDict['protectionState'];
    features: Omit<TranslationDict['features'], 'coach3d'> & { coach3d?: FeatureCardCopy };
    empty: TranslationDict['empty'];
  }
): TranslationDict {
  return {
    ...EN_DICT,
    ...overrides,
    features: { ...EN_DICT.features, ...overrides.features },
    wizard: { ...EN_DICT.wizard, ...(overrides.wizard ?? {}) },
    protection: { ...EN_DICT.protection, ...(overrides.protection ?? {}) },
    planB: { ...EN_DICT.planB, ...(overrides.planB ?? {}) },
    alertsUi: overrides.alertsUi ?? EN_DICT.alertsUi,
    promise: overrides.promise ?? EN_DICT.promise,
    common: { ...EN_DICT.common, ...(overrides.common ?? {}) },
  };
}

export const UI_TRANSLATIONS: Record<Language, TranslationDict> = {
  en: EN_DICT,
  hi: HI_DICT,
  bn: makeRegionalDict({
    corePromise: 'আপনার কানেকশন। আমাদের অগ্রাধিকার।',
    supportingMessage:
      'আমরা আপনার সংযোগকারী ট্রেনগুলো পর্যবেক্ষণ করি, ঝুঁকি অনুমান করি, আগে থেকেই সতর্ক করি এবং বিকল্প পথ খুঁজে দিই।',
    homeHeading: 'আপনার যাত্রা, সুরক্ষিত।',
    homeSubtitle: 'কানেক্টিং যাত্রায় কখনো একা হবেন না।',
    protectMyConnection: 'আমার কানেকশন সুরক্ষিত করুন',
    viewProtection: 'সক্রিয় সুরক্ষা দেখুন',
    back: 'পিছনে',
    bottomNav: { home: 'হোম', myJourney: 'আমার যাত্রা', alerts: 'অ্যালার্ট', help: 'সহায়তা' },
    features: {
      addConnection: { title: 'কানেকশন যোগ করুন', desc: 'ট্রেন A, ট্রেন B ও বদলের সময় দিন' },
      myJourney: { title: 'আমার যাত্রা', desc: 'সংরক্ষিত যাত্রা দেখুন ও পরিচালনা করুন' },
      connectionProtection: { title: 'কানেকশন সুরক্ষা', desc: 'লাইভ ঝুঁকি ও স্ল্যাক মনিটর' },
      planB: { title: 'প্ল্যান B', desc: 'বিকল্প ট্রেন ও সড়ক পরিবহন' },
      escapePlan: { title: 'এস্কেপ প্ল্যান', desc: 'রেল, বাস, মেট্রো ও ক্যাব বিকল্প' },
      pnrAssistant: { title: 'PNR সহায়ক', desc: 'লিঙ্কড বনাম আলাদা টিকিট নিয়ম' },
      platformWatch: { title: 'প্ল্যাটফর্ম ওয়াচ', desc: 'প্ল্যাটফর্ম ও ফুটওভারব্রিজ সময়' },
      liveAlerts: { title: 'লাইভ অ্যালার্ট', desc: 'আগাম ঝুঁকির সতর্কবার্তা' },
      pickupMode: { title: 'পিকআপ মোড', desc: 'পরিবারের সাথে লাইভ ETA শেয়ার করুন' },
      refundAssistant: { title: 'রিফান্ড সহায়ক', desc: 'TDR নিয়ম ও সময়সীমা' },
      nightSafety: { title: 'নাইট সেফটি', desc: 'গভীর রাতে স্টেশন নিরাপত্তা' },
      delayHistory: { title: 'বিলম্ব ইতিহাস', desc: 'শীতের কুয়াশা বিলম্বের তথ্য' },
      winterBuffer: { title: 'উইন্টার বাফার', desc: 'শীতের বাড়তি সুরক্ষা সময়' },
      fogReplay: { title: 'ফগ রিপ্লে', desc: '৮টি রেল কুয়াশা পরিস্থিতি পরীক্ষা' },
      settingsHelp: { title: 'সেটিংস ও সহায়তা', desc: 'ভাষা, নিয়ম ও যাত্রী গাইড' },
    },
    status: { SAFE: 'নিরাপদ', RISKY: 'ঝুঁকিপূর্ণ', MISSED: 'মিস হতে পারে', UNCERTAIN: 'অনিশ্চিত' },
    statusSummary: {
      SAFE: 'আপনার কানেকশন বর্তমানে নিরাপদ।',
      RISKY: 'আপনার কানেকশন ঝুঁকিতে রয়েছে। আমরা বিকল্প প্রস্তুত করছি।',
      MISSED: 'কানেকশন মিস হওয়ার সম্ভাবনা বেশি। প্ল্যান B ও এস্কেপ প্ল্যান দেখুন।',
      UNCERTAIN: 'প্রয়োজনীয় ট্রেনের তথ্য অসম্পূর্ণ বা পুরনো। স্টেশন ঘোষণা যাচাই করুন।',
    },
    protectionState: {
      MONITORING_ACTIVE: 'পর্যবেক্ষণ সক্রিয়',
      RISK_DETECTED: 'ঝুঁকি শনাক্ত হয়েছে',
      ALTERNATIVES_READY: 'বিকল্প প্রস্তুত',
      ACTION_REQUIRED: 'পদক্ষেপ প্রয়োজন',
    },
    empty: {
      title: 'এখনো কোনো কানেক্টিং যাত্রা যোগ করা হয়নি',
      subtitle: 'ঝুঁকি মনিটর ও প্ল্যান B চালু করতে প্রথমে ট্রেন A ও ট্রেন B যোগ করুন।',
      cta: 'কানেকশন যোগ করুন',
    },
  }),
  mr: makeRegionalDict({
    corePromise: 'तुमचे कनेक्शन. आमचे प्राधान्य.',
    supportingMessage:
      'आम्ही तुमच्या जोडणाऱ्या गाड्यांचे निरीक्षण करतो, धोक्याचा अंदाज घेतो, लवकर इशारा देतो आणि पर्यायी प्रवास सुचवतो.',
    homeHeading: 'तुमचा प्रवास, सुरक्षित.',
    homeSubtitle: 'कनेक्टिंग प्रवासात कधीही एकटे पडू नका.',
    protectMyConnection: 'माझे कनेक्शन सुरक्षित करा',
    viewProtection: 'सक्रिय सुरक्षा पहा',
    back: 'मागे',
    bottomNav: { home: 'होम', myJourney: 'माझा प्रवास', alerts: 'अलर्ट्स', help: 'मदत' },
    features: {
      addConnection: { title: 'कनेक्शन जोडा', desc: 'ट्रेन A, ट्रेन B व बदलण्याचा वेळ भरा' },
      myJourney: { title: 'माझा प्रवास', desc: 'जतन केलेले प्रवास पहा व बदला' },
      connectionProtection: { title: 'कनेक्शन सुरक्षा', desc: 'थेट स्लॅक आणि धोका तपासणी' },
      planB: { title: 'प्लॅन B', desc: 'पर्यायी गाड्या आणि रस्ते प्रवास' },
      escapePlan: { title: 'एस्केप प्लॅन', desc: 'रेल्वे, बस, मेट्रो व कॅब पर्याय' },
      pnrAssistant: { title: 'PNR सहाय्यक', desc: 'लिंक्ड विरुद्ध स्वतंत्र तिकीट नियम' },
      platformWatch: { title: 'प्लॅटफॉर्म वॉच', desc: 'प्लॅटफॉर्म आणि पूल चालण्याचा वेळ' },
      liveAlerts: { title: 'लाइव्ह अलर्ट्स', desc: 'धोक्याची आगाऊ सूचना' },
      pickupMode: { title: 'पिकअप मोड', desc: 'कुटुंबासोबत थेट आगमनाची लिंक शेअर करा' },
      refundAssistant: { title: 'रिफंड सहाय्यक', desc: 'TDR नियम आणि अंतिम वेळ' },
      nightSafety: { title: 'रात्रीची सुरक्षा', desc: 'रात्रीच्या प्रवासातील सुरक्षित प्रतीक्षा' },
      delayHistory: { title: 'विलंब इतिहास', desc: 'ऐतिहासिक धुक्यातील विलंब माहिती' },
      winterBuffer: { title: 'विंटर बफर', desc: 'हिवाळी धुक्यासाठी अतिरिक्त वेळ' },
      fogReplay: { title: 'फॉग रीप्ले', desc: '८ रेल्वे परिस्थितींचा सराव पहा' },
      settingsHelp: { title: 'सेटिंग्ज व मदत', desc: 'भाषा, प्राधान्ये व प्रवासी माहिती' },
    },
    status: { SAFE: 'सुरक्षित', RISKY: 'धोकादायक', MISSED: 'चुकू शकते', UNCERTAIN: 'अनिश्चित' },
    statusSummary: {
      SAFE: 'तुमचे कनेक्शन सध्या सुरक्षित आहे.',
      RISKY: 'तुमचे कनेक्शन धोक्यात आहे. आम्ही पर्याय तयार करत आहोत.',
      MISSED: 'कनेक्शन चुकण्याची शक्यता आहे. प्लॅन B व एस्केप प्लॅन पहा.',
      UNCERTAIN: 'आवश्यक माहिती उपलब्ध नाही किंवा जुनी आहे. स्टेशनवरील घोषणा तपासा.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'निरीक्षण सक्रिय',
      RISK_DETECTED: 'धोका आढळला',
      ALTERNATIVES_READY: 'पर्याय तयार',
      ACTION_REQUIRED: 'कृती आवश्यक',
    },
    empty: {
      title: 'अद्याप कोणताही कनेक्टिंग प्रवास जोडलेला नाही',
      subtitle: 'सुरक्षा आणि प्लॅन B सुरू करण्यासाठी पहिली ट्रेन A आणि ट्रेन B जोडा.',
      cta: 'कनेक्शन जोडा',
    },
  }),
  ta: makeRegionalDict({
    corePromise: 'உங்கள் இணைப்பு. எங்கள் முன்னுரிமை.',
    supportingMessage:
      'உங்கள் இணைப்பு ரயில்களைக் கண்காணித்து, ஆபத்தை முன்கூட்டியே கணித்து, எச்சரிக்கை மற்றும் மாற்று வழிகளை வழங்குகிறோம்.',
    homeHeading: 'உங்கள் பயணம், பாதுகாக்கப்பட்டது.',
    homeSubtitle: 'இணைப்புப் பயணத்தில் ஒருபோதும் தனியாக இருக்காதீர்கள்.',
    protectMyConnection: 'என் இணைப்பைப் பாதுகாக்கவும்',
    viewProtection: 'செயலில் உள்ள பாதுகாப்பு',
    back: 'பின்செல்',
    bottomNav: { home: 'முகப்பு', myJourney: 'என் பயணம்', alerts: 'எச்சரிக்கை', help: 'உதவி' },
    features: {
      addConnection: { title: 'இணைப்பு சேர்', desc: 'ரயில் A, ரயில் B & மாறும் நேரம்' },
      myJourney: { title: 'என் பயணம்', desc: 'சேமித்த இணைப்புகளை நிர்வகிக்கவும்' },
      connectionProtection: { title: 'இணைப்பு பாதுகாப்பு', desc: 'நேரலை இடைவெளி & ஆபத்து நிலை' },
      planB: { title: 'பிளான் B', desc: 'மாற்று ரயில்கள் & பேருந்து வழிகள்' },
      escapePlan: { title: 'எஸ்கேப் பிளான்', desc: 'ரயில், பேருந்து, மெட்ரோ & கால்டாக்சி' },
      pnrAssistant: { title: 'PNR உதவியாளர்', desc: 'இணைக்கப்பட்ட vs தனி டிக்கெட் விதி' },
      platformWatch: { title: 'நடைமேடை கண்காணிப்பு', desc: 'நடைமேடை & மேம்பால நடை நேரம்' },
      liveAlerts: { title: 'நேரலை எச்சரிக்கைகள்', desc: 'ஆபத்து அறிவிப்புகள்' },
      pickupMode: { title: 'பிக்கப் முறை', desc: 'குடும்பத்துடன் வருகை நேரத்தைப் பகிரவும்' },
      refundAssistant: { title: 'பணத்தைத் திரும்பப் பெற', desc: 'TDR விதிகள் & காலக்கெடு' },
      nightSafety: { title: 'இரவு பாதுகாப்பு', desc: 'இரவு நேர நிலையக் காத்திருப்பு உதவி' },
      delayHistory: { title: 'தாமத வரலாறு', desc: 'குளிர்கால பனி தாமதத் தரவு' },
      winterBuffer: { title: 'குளிர்கால பஃபர்', desc: 'பனி & பாதுகாப்பு இடைவெளி நேரம்' },
      fogReplay: { title: 'பனி சிமுலேட்டர்', desc: '8 ரயில் தாமத சூழ்நிலைகளைச் சோதிக்கவும்' },
      settingsHelp: { title: 'அமைப்புகள் & உதவி', desc: 'மொழி, விருப்பங்கள் & வழிகாட்டி' },
    },
    status: { SAFE: 'பாதுகாப்பு', RISKY: 'ஆபத்தானது', MISSED: 'தவறலாம்', UNCERTAIN: 'நிச்சயமற்றது' },
    statusSummary: {
      SAFE: 'உங்கள் இணைப்பு தற்போது பாதுகாப்பாக உள்ளது.',
      RISKY: 'உங்கள் இணைப்பு ஆபத்தில் உள்ளது. நாங்கள் மாற்று வழிகளைத் தயாரிக்கிறோம்.',
      MISSED: 'இணைப்பு தவற வாய்ப்புள்ளது. பிளான் B மற்றும் எஸ்கேப் பிளானைப் பார்க்கவும்.',
      UNCERTAIN: 'தேவையான ரயில் தரவு இல்லை அல்லது பழையது. நிலைய அறிவிப்பைச் சரிபார்க்கவும்.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'கண்காணிப்பு செயலில்',
      RISK_DETECTED: 'ஆபத்து கண்டறியப்பட்டது',
      ALTERNATIVES_READY: 'மாற்று வழிகள் தயார்',
      ACTION_REQUIRED: 'நடவடிக்கை தேவை',
    },
    empty: {
      title: 'இணைப்புப் பயணம் எதுவும் சேர்க்கப்படவில்லை',
      subtitle: 'கண்காணிப்பு மற்றும் பிளான் B பெற உங்கள் ரயில் A மற்றும் ரயில் B விவரங்களைச் சேர்க்கவும்.',
      cta: 'இணைப்பு சேர்',
    },
  }),
  te: makeRegionalDict({
    corePromise: 'మీ కనెక్షన్. మా ప్రాధాన్యత.',
    supportingMessage:
      'మీ కనెక్టింగ్ రైళ్లను పర్యవేక్షిస్తూ, ఆలస్య ప్రమాదాలను ముందుగానే అంచనా వేసి, ప్రత్యామ్నాయ ప్రయాణ మార్గాలను సూచిస్తాము.',
    homeHeading: 'మీ ప్రయాణం, సురక్షితం.',
    homeSubtitle: 'కనెక్టింగ్ ప్రయాణంలో ఎప్పుడూ ఒంటరిగా ఉండకండి.',
    protectMyConnection: 'నా కనెక్షన్‌ను రక్షించండి',
    viewProtection: 'యాక్టివ్ రక్షణ చూడండి',
    back: 'వెనక్కి',
    bottomNav: { home: 'హోమ్', myJourney: 'నా ప్రయాణం', alerts: 'అలర్ట్స్', help: 'సహాయం' },
    features: {
      addConnection: { title: 'కనెక్షన్ చేర్చండి', desc: 'రైలు A, రైలు B వివరాలు నమోదు చేయండి' },
      myJourney: { title: 'నా ప్రయాణం', desc: 'సేవ్ చేసిన కనెక్షన్లను నిర్వహించండి' },
      connectionProtection: { title: 'కనెక్షన్ రక్షణ', desc: 'స్లాక్ & ప్రమాద స్థితి పర్యవేక్షణ' },
      planB: { title: 'ప్లాన్ B', desc: 'ప్రత్యామ్నాయ రైళ్లు & రోడ్డు మార్గాలు' },
      escapePlan: { title: 'ఎస్కేప్ ప్లాన్', desc: 'రైలు, బస్సు, మెట్రో & క్యాబ్ ఎంపికలు' },
      pnrAssistant: { title: 'PNR సహాయకుడు', desc: 'లింక్డ్ vs వేర్వేరు టికెట్ నియమాలు' },
      platformWatch: { title: 'ప్లాట్‌ఫారమ్ వాచ్', desc: 'ప్లాట్‌ఫారమ్ & ఫుట్‌బ్రిడ్జ్ సమయం' },
      liveAlerts: { title: 'లైవ్ అలర్ట్స్', desc: 'ముందస్తు కనెక్షన్ హెచ్చరికలు' },
      pickupMode: { title: 'పికప్ మోడ్', desc: 'కుటుంబంతో లైవ్ ETA లింక్ షేర్ చేయండి' },
      refundAssistant: { title: 'రీఫండ్ సహాయకుడు', desc: 'TDR నియమాలు & గడువు సమయం' },
      nightSafety: { title: 'రాత్రి భద్రత', desc: 'రాత్రి స్టేషన్ వేచి ఉండే భద్రత' },
      delayHistory: { title: 'ఆలస్య చరిత్ర', desc: 'చలికాలపు పొగమంచు ఆలస్య డేటా' },
      winterBuffer: { title: 'వింటర్ బఫర్', desc: 'పొగమంచు & భద్రతా అదనపు సమయం' },
      fogReplay: { title: 'ఫాగ్ రీప్లే', desc: '8 రైల్వే ఆలస్య పరిస్థితుల సిమ్యులేషన్' },
      settingsHelp: { title: 'సెట్టింగ్స్ & సహాయం', desc: 'భాష, డిఫాల్ట్‌లు & మార్గదర్శి' },
    },
    status: { SAFE: 'సురక్షితం', RISKY: 'ప్రమాదం', MISSED: 'మిస్ కావచ్చు', UNCERTAIN: 'అనిశ్చితం' },
    statusSummary: {
      SAFE: 'మీ కనెక్షన్ ప్రస్తుతం సురక్షితంగా ఉంది.',
      RISKY: 'మీ కనెక్షన్ ప్రమాదంలో ఉంది. మేము ప్రత్యామ్నాయాలను సిద్ధం చేస్తున్నాము.',
      MISSED: 'కనెక్షన్ మిస్ అయ్యే అవకాశం ఉంది. ప్లాన్ B మరియు ఎస్కేప్ ప్లాన్ చూడండి.',
      UNCERTAIN: 'అవసరమైన రైలు డేటా లేదు లేదా పాతది. స్టేషన్ ప్రకటనను తనిఖీ చేయండి.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'పర్యవేక్షణ యాక్టివ్',
      RISK_DETECTED: 'ప్రమాదం గుర్తించబడింది',
      ALTERNATIVES_READY: 'ప్రత్యామ్నాయాలు సిద్ధం',
      ACTION_REQUIRED: 'చర్య అవసరం',
    },
    empty: {
      title: 'ఇంకా కనెక్టింగ్ ప్రయాణం చేర్చబడలేదు',
      subtitle: 'ప్రమాద పర్యవేక్షణ మరియు ప్లాన్ B పొందడానికి మీ మొదటి రైలు A మరియు రైలు B చేర్చండి.',
      cta: 'కనెక్షన్ చేర్చండి',
    },
  }),
  gu: makeRegionalDict({
    corePromise: 'તમારું કનેક્શન. અમારી પ્રાથમિકતા.',
    supportingMessage:
      'અમે તમારી કનેક્ટિંગ ટ્રેનો પર નજર રાખીએ છીએ, જોખમનો અંદાજ લગાવીએ છીએ, વહેલી ચેતવણી આપીએ છીએ અને વિકલ્પો શોધવામાં મદદ કરીએ છીએ.',
    homeHeading: 'તમારી મુસાફરી, સુરક્ષિત.',
    homeSubtitle: 'કનેક્ટિંગ મુસાફરીમાં ક્યારેય એકલા ન પડો.',
    protectMyConnection: 'મારું કનેક્શન સુરક્ષિત કરો',
    viewProtection: 'સક્રિય સુરક્ષા જુઓ',
    back: 'પાછા',
    bottomNav: { home: 'હોમ', myJourney: 'મારી મુસાફરી', alerts: 'એલર્ટ', help: 'મદદ' },
    features: {
      addConnection: { title: 'કનેક્શન ઉમેરો', desc: 'ટ્રેન A, ટ્રેન B અને બદલવાનો સમય ભરો' },
      myJourney: { title: 'મારી મુસાફરી', desc: 'સાચવેલા કનેક્શન જુઓ અને મેનેજ કરો' },
      connectionProtection: { title: 'કનેક્શન સુરક્ષા', desc: 'લાઇવ સ્લેક અને જોખમ નિરીક્ષણ' },
      planB: { title: 'પ્લાન B', desc: 'વૈકલ્પિક ટ્રેનો અને રોડ વિકલ્પો' },
      escapePlan: { title: 'એસ્કેપ પ્લાન', desc: 'રેલ, બસ, મેટ્રો અને કેબ વિકલ્પો' },
      pnrAssistant: { title: 'PNR સહાયક', desc: 'લિંક્ડ વિરુદ્ધ અલગ ટિકિટ નિયમો' },
      platformWatch: { title: 'પ્લેટફોર્મ વોચ', desc: 'પ્લેટફોર્મ અને ફૂટબ્રિજ ચાલવાનો સમય' },
      liveAlerts: { title: 'લાઇવ એલર્ટ', desc: 'વહેલી જોખમ સૂચનાઓ' },
      pickupMode: { title: 'પિકઅપ મોડ', desc: 'પરિવાર સાથે લાઇવ આગમન લિંક શેર કરો' },
      refundAssistant: { title: 'રિફંડ સહાયક', desc: 'TDR નિયમો અને સમયમર્યાદા' },
      nightSafety: { title: 'નાઇટ સેફ્ટી', desc: 'મોડી રાત્રે સ્ટેશન સુરક્ષા માર્ગદર્શન' },
      delayHistory: { title: 'વિલંબ ઇતિહાસ', desc: 'શિયાળાના ધુમ્મસનો ઐતિહાસિક ડેટા' },
      winterBuffer: { title: 'વિન્ટર બફર', desc: 'ધુમ્મસ અને સુરક્ષા વધારાનો સમય' },
      fogReplay: { title: 'ફોગ રીપ્લે', desc: '8 રેલવે વિલંબ પરિસ્થિતિઓનું સિમ્યુલેશન' },
      settingsHelp: { title: 'સેટિંગ્સ અને મદદ', desc: 'ભાષા, પસંદગીઓ અને મુસાફર માર્ગદર્શિકા' },
    },
    status: { SAFE: 'સુરક્ષિત', RISKY: 'જોખમી', MISSED: 'ચૂકી શકો છો', UNCERTAIN: 'અનિશ્ચિત' },
    statusSummary: {
      SAFE: 'તમારું કનેક્શન હાલમાં સુરક્ષિત છે.',
      RISKY: 'તમારું કનેક્શન જોખમમાં છે. અમે વિકલ્પો તૈયાર કરી રહ્યા છીએ.',
      MISSED: 'કનેક્શન ચૂકી જવાની શક્યતા છે. પ્લાન B અને એસ્કેપ પ્લાન જુઓ.',
      UNCERTAIN: 'જરૂરી ટ્રેન ડેટા ઉપલબ્ધ નથી અથવા જૂનો છે. સ્ટેશન જાહેરાત તપાસો.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'નિરીક્ષણ સક્રિય',
      RISK_DETECTED: 'જોખમ જણાયું',
      ALTERNATIVES_READY: 'વિકલ્પો તૈયાર',
      ACTION_REQUIRED: 'પગલાં જરૂરી',
    },
    empty: {
      title: 'હજી સુધી કોઈ કનેક્ટિંગ મુસાફરી ઉમેરાઈ નથી',
      subtitle: 'જોખમ નિરીક્ષણ અને પ્લાન B શરૂ કરવા તમારી પહેલી ટ્રેન A અને ટ્રેન B ઉમેરો.',
      cta: 'કનેક્શન ઉમેરો',
    },
  }),
  kn: makeRegionalDict({
    corePromise: 'ನಿಮ್ಮ ಸಂಪರ್ಕ. ನಮ್ಮ ಆದ್ಯತೆ.',
    supportingMessage:
      'ನಿಮ್ಮ ಸಂಪರ್ಕ ರೈಲುಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ, ಅಪಾಯಗಳನ್ನು ಮುಂಚಿತವಾಗಿ ಅಂದಾಜಿಸಿ, ಎಚ್ಚರಿಕೆ ನೀಡಿ ಪರ್ಯಾಯ ಮಾರ್ಗಗಳನ್ನು ಸೂಚಿಸುತ್ತೇವೆ.',
    homeHeading: 'ನಿಮ್ಮ ಪ್ರಯಾಣ, ಸುರಕ್ಷಿತ.',
    homeSubtitle: 'ಸಂಪರ್ಕ ಪ್ರಯಾಣದಲ್ಲಿ ಎಂದಿಗೂ ಒಂಟಿಯಾಗಬೇಡಿ.',
    protectMyConnection: 'ನನ್ನ ಸಂಪರ್ಕ ರಕ್ಷಿಸಿ',
    viewProtection: 'ಸಕ್ರಿಯ ರಕ್ಷಣೆ ನೋಡಿ',
    back: 'ಹಿಂದೆ',
    bottomNav: { home: 'ಹೋಮ್', myJourney: 'ನನ್ನ ಪ್ರಯಾಣ', alerts: 'ಎಚ್ಚರಿಕೆ', help: 'ಸಹಾಯ' },
    features: {
      addConnection: { title: 'ಸಂಪರ್ಕ ಸೇರಿಸಿ', desc: 'ರೈಲು A, ರೈಲು B & ಬದಲಾವಣೆ ವಿವರಗಳು' },
      myJourney: { title: 'ನನ್ನ ಪ್ರಯಾಣ', desc: 'ಉಳಿಸಿದ ಸಂಪರ್ಕಗಳನ್ನು ನಿರ್ವಹಿಸಿ' },
      connectionProtection: { title: 'ಸಂಪರ್ಕ ರಕ್ಷಣೆ', desc: 'ಲೈವ್ ಅಂತರ & ಅಪಾಯ ಮೇಲ್ವಿಚಾರಣೆ' },
      planB: { title: 'ಪ್ಲಾನ್ B', desc: 'ಪರ್ಯಾಯ ರೈಲು & ರಸ್ತೆ ಮಾರ್ಗಗಳು' },
      escapePlan: { title: 'ಎಸ್ಕೇಪ್ ಪ್ಲಾನ್', desc: 'ರೈಲು, ಬಸ್, ಮೆಟ್ರೋ & ಕ್ಯಾಬ್ ಆಯ್ಕೆಗಳು' },
      pnrAssistant: { title: 'PNR ಸಹಾಯಕ', desc: 'ಲಿಂಕ್ಡ್ vs ಪ್ರತ್ಯೇಕ ಟಿಕೆಟ್ ನಿಯಮಗಳು' },
      platformWatch: { title: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ವಾಚ್', desc: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ & ಫುಟ್‌ಬ್ರಿಡ್ಜ್ ಸಮಯ' },
      liveAlerts: { title: 'ಲೈವ್ ಎಚ್ಚರಿಕೆಗಳು', desc: 'ಮುಂಚಿತ ಅಪಾಯದ ಸೂಚನೆಗಳು' },
      pickupMode: { title: 'ಪಿಕಪ್ ಮೋಡ್', desc: 'ಕುಟುಂಬದೊಂದಿಗೆ ಆಗಮನ ಲಿಂಕ್ ಹಂಚಿಕೊಳ್ಳಿ' },
      refundAssistant: { title: 'ಮರುಪಾವತಿ ಸಹಾಯಕ', desc: 'TDR ನಿಯಮಗಳು & ಸಮಯದ ಮಿತಿ' },
      nightSafety: { title: 'ರಾತ್ರಿ ಸುರಕ್ಷತೆ', desc: 'ರಾತ್ರಿ ನಿಲ್ದಾಣ ಕಾಯುವ ಸುರಕ್ಷತೆ' },
      delayHistory: { title: 'ವಿಳಂಬ ಇತಿಹಾಸ', desc: 'ಚಳಿಗಾಲದ ಮಂಜು ವಿಳಂಬ ದತ್ತಾಂಶ' },
      winterBuffer: { title: 'ವಿಂಟರ್ ಬಫರ್', desc: 'ಮಂಜು & ಸುರಕ್ಷತಾ ಹೆಚ್ಚುವರಿ ಸಮಯ' },
      fogReplay: { title: 'ಫಾಗ್ ರೀಪ್ಲೇ', desc: '8 ರೈಲ್ವೆ ವಿಳಂಬ ಸನ್ನಿವೇಶಗಳ ಸಿಮ್ಯುಲೇಶನ್' },
      settingsHelp: { title: 'ಸೆಟ್ಟಿಂಗ್ಸ್ & ಸಹಾಯ', desc: 'ಭಾಷೆ, ಆದ್ಯತೆಗಳು & ಮಾರ್ಗದರ್ಶಿ' },
    },
    status: { SAFE: 'ಸುರಕ್ಷಿತ', RISKY: 'ಅಪಾಯಕಾರಿ', MISSED: 'ತಪ್ಪುವ ಸಾಧ್ಯತೆ', UNCERTAIN: 'ಅನಿಶ್ಚಿತ' },
    statusSummary: {
      SAFE: 'ನಿಮ್ಮ ಸಂಪರ್ಕ ಪ್ರಸ್ತುತ ಸುರಕ್ಷಿತವಾಗಿದೆ.',
      RISKY: 'ನಿಮ್ಮ ಸಂಪರ್ಕ ಅಪಾಯದಲ್ಲಿದೆ. ನಾವು ಪರ್ಯಾಯಗಳನ್ನು ಸಿದ್ಧಪಡಿಸುತ್ತಿದ್ದೇವೆ.',
      MISSED: 'ಸಂಪರ್ಕ ತಪ್ಪುವ ಸಾಧ್ಯತೆ ಇದೆ. ಪ್ಲಾನ್ B ಮತ್ತು ಎಸ್ಕೇಪ್ ಪ್ಲಾನ್ ನೋಡಿ.',
      UNCERTAIN: 'ಅಗತ್ಯವಿರುವ ರೈಲು ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಹಳೆಯದಾಗಿದೆ. ನಿಲ್ದಾಣದ ಪ್ರಕಟಣೆ ಪರಿಶೀಲಿಸಿ.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'ಮೇಲ್ವಿಚಾರಣೆ ಸಕ್ರಿಯ',
      RISK_DETECTED: 'ಅಪಾಯ ಪತ್ತೆಯಾಗಿದೆ',
      ALTERNATIVES_READY: 'ಪರ್ಯಾಯಗಳು ಸಿದ್ಧ',
      ACTION_REQUIRED: 'ಕ್ರಮ ಅಗತ್ಯವಿದೆ',
    },
    empty: {
      title: 'ಇನ್ನೂ ಯಾವುದೇ ಸಂಪರ್ಕ ಪ್ರಯಾಣ ಸೇರಿಸಲಾಗಿಲ್ಲ',
      subtitle: 'ಅಪಾಯ ಮೇಲ್ವಿಚಾರಣೆ ಮತ್ತು ಪ್ಲಾನ್ B ಪಡೆಯಲು ನಿಮ್ಮ ಮೊದಲ ರೈಲು A ಮತ್ತು ರೈಲು B ಸೇರಿಸಿ.',
      cta: 'ಸಂಪರ್ಕ ಸೇರಿಸಿ',
    },
  }),
  ml: makeRegionalDict({
    corePromise: 'നിങ്ങളുടെ കണക്ഷൻ. ഞങ്ങളുടെ മുൻഗണന.',
    supportingMessage:
      'നിങ്ങളുടെ കണക്റ്റിംഗ് ട്രെയിനുകൾ നിരീക്ഷിച്ച്, അപകടസാധ്യത മുൻകൂട്ടി കണ്ട്, നേരത്തെ മുന്നറിയിപ്പും ബദൽ മാർഗങ്ങളും നൽകുന്നു.',
    homeHeading: 'നിങ്ങളുടെ യാത്ര, സുരക്ഷിതം.',
    homeSubtitle: 'കണക്റ്റിംഗ് യാത്രയിൽ ഒരിക്കലും ഒറ്റയ്ക്കാവരുത്.',
    protectMyConnection: 'എന്റെ കണക്ഷൻ സംരക്ഷിക്കുക',
    viewProtection: 'സജീവ സംരക്ഷണം കാണുക',
    back: 'തിരികെ',
    bottomNav: { home: 'ഹോം', myJourney: 'എന്റെ യാത്ര', alerts: 'അലർട്ടുകൾ', help: 'സഹായം' },
    features: {
      addConnection: { title: 'കണക്ഷൻ ചേർക്കുക', desc: 'ട്രെയിൻ A, ട്രെയിൻ B വിവരങ്ങൾ നൽകുക' },
      myJourney: { title: 'എന്റെ യാത്ര', desc: 'സേവ് ചെയ്ത യാത്രകൾ നിയന്ത്രിക്കുക' },
      connectionProtection: { title: 'കണക്ഷൻ സംരക്ഷണം', desc: 'സമയ ഇടവേളയും അപകട സാധ്യതയും' },
      planB: { title: 'പ്ലാൻ B', desc: 'ബദൽ ട്രെയിനുകളും റോഡ് മാർഗങ്ങളും' },
      escapePlan: { title: 'എസ്കേപ്പ് പ്ലാൻ', desc: 'ട്രെയിൻ, ബസ്, മെട്രോ, ക്യാബ് വഴികൾ' },
      pnrAssistant: { title: 'PNR സഹായി', desc: 'ലിങ്ക്ഡ് vs വേറിട്ട ടിക്കറ്റ് നിയമങ്ങൾ' },
      platformWatch: { title: 'പ്ലാറ്റ്‌ഫോം വാച്ച്', desc: 'പ്ലാറ്റ്‌ഫോമും ഫുട്ട്‌ബ്രിഡ്ജ് സമയവും' },
      liveAlerts: { title: 'ലൈവ് അലർട്ടുകൾ', desc: 'മുൻകൂർ മുന്നറിയിപ്പുകൾ' },
      pickupMode: { title: 'പിക്കപ്പ് മോഡ്', desc: 'കുടുംബവുമായി വരവ് സമയം പങ്കിടുക' },
      refundAssistant: { title: 'റീഫണ്ട് സഹായി', desc: 'TDR നിയമങ്ങളും സമയപരിധിയും' },
      nightSafety: { title: 'രാത്രി സുരക്ഷ', desc: 'രാത്രി സ്റ്റേഷൻ കാത്തിരിപ്പ് സുരക്ഷ' },
      delayHistory: { title: 'വൈകൽ ചരിത്രം', desc: 'മഞ്ഞുകാല വൈകൽ ചരിത്ര വിവരങ്ങൾ' },
      winterBuffer: { title: 'വിന്റർ ബഫർ', desc: 'മഞ്ഞുകാല അധിക സുരക്ഷാ സമയം' },
      fogReplay: { title: 'ഫോഗ് റീപ്ലേ', desc: '8 റെയിൽവേ സാഹചര്യങ്ങൾ പരീക്ഷിക്കുക' },
      settingsHelp: { title: 'സെറ്റിംഗ്സും സഹായവും', desc: 'ഭാഷ, ക്രമീകരണങ്ങൾ, മാർഗരേഖ' },
    },
    status: { SAFE: 'സുരക്ഷിതം', RISKY: 'അപകടസാധ്യത', MISSED: 'നഷ്ടപ്പെടാം', UNCERTAIN: 'അനിശ്ചിതം' },
    statusSummary: {
      SAFE: 'നിങ്ങളുടെ കണക്ഷൻ നിലവിൽ സുരക്ഷിതമാണ്.',
      RISKY: 'നിങ്ങളുടെ കണക്ഷൻ അപകടത്തിലാണ്. ഞങ്ങൾ ബദൽ മാർഗങ്ങൾ തയ്യാറാക്കുന്നു.',
      MISSED: 'കണക്ഷൻ നഷ്ടപ്പെടാൻ സാധ്യതയുണ്ട്. പ്ലാൻ B, എസ്കേപ്പ് പ്ലാൻ എന്നിവ കാണുക.',
      UNCERTAIN: 'ആവശ്യമായ ട്രെയിൻ വിവരങ്ങൾ ലഭ്യമല്ല അല്ലെങ്കിൽ പഴയതാണ്. സ്റ്റേഷൻ അറിയിപ്പ് പരിശോധിക്കുക.',
    },
    protectionState: {
      MONITORING_ACTIVE: 'നിരീക്ഷണം സജീവം',
      RISK_DETECTED: 'അപകടസാധ്യത കണ്ടെത്തി',
      ALTERNATIVES_READY: 'ബദലുകൾ തയ്യാർ',
      ACTION_REQUIRED: 'നടപടി ആവശ്യമാണ്',
    },
    empty: {
      title: 'ഇതുവരെ കണക്റ്റിംഗ് യാത്രയൊന്നും ചേർത്തിട്ടില്ല',
      subtitle: 'നിരീക്ഷണവും പ്ലാൻ B സഹായവും ലഭിക്കാൻ നിങ്ങളുടെ ആദ്യ ട്രെയിൻ A, ട്രെയിൻ B ചേർക്കുക.',
      cta: 'കണക്ഷൻ ചേർക്കുക',
    },
  }),
  pa: makeRegionalDict({
    corePromise: 'ਤੁਹਾਡਾ ਕਨੈਕਸ਼ਨ। ਸਾਡੀ ਤਰਜੀਹ।',
    supportingMessage:
      'ਅਸੀਂ ਤੁਹਾਡੀਆਂ ਦੋਵੇਂ ਕਨੈਕਟਿੰਗ ਰੇਲਾਂ ਦੀ ਨਿਗਰਾਨੀ ਕਰਦੇ ਹਾਂ, ਜੋਖਮ ਦਾ ਅਨੁਮਾਨ ਲਗਾਉਂਦੇ ਹਾਂ, ਸਮੇਂ ਸਿਰ ਚੇਤਾਵਨੀ ਦਿੰਦੇ ਹਾਂ ਅਤੇ ਬਦਲ ਲੱਭਣ ਵਿੱਚ ਮਦਦ ਕਰਦੇ ਹਾਂ।',
    homeHeading: 'ਤੁਹਾਡਾ ਸਫ਼ਰ, ਸੁਰੱਖਿਅਤ।',
    homeSubtitle: 'ਕਨੈਕਟਿੰਗ ਸਫ਼ਰ ਵਿੱਚ ਕਦੇ ਇਕੱਲੇ ਨਾ ਰਹੋ।',
    protectMyConnection: 'ਮੇਰਾ ਕਨੈਕਸ਼ਨ ਸੁਰੱਖਿਅਤ ਕਰੋ',
    viewProtection: 'ਸਰਗਰਮ ਸੁਰੱਖਿਆ ਵੇਖੋ',
    back: 'ਪਿੱਛੇ',
    bottomNav: { home: 'ਹੋਮ', myJourney: 'ਮੇਰਾ ਸਫ਼ਰ', alerts: 'ਚੇਤਾਵਨੀਆਂ', help: 'ਮਦਦ' },
    features: {
      addConnection: { title: 'ਕਨੈਕਸ਼ਨ ਜੋੜੋ', desc: 'ਟ੍ਰੇਨ A, ਟ੍ਰੇਨ B ਅਤੇ ਬਦਲਣ ਦਾ ਸਮਾਂ ਭਰੋ' },
      myJourney: { title: 'ਮੇਰਾ ਸਫ਼ਰ', desc: 'ਸੰਭਾਲੇ ਗਏ ਸਫ਼ਰ ਵੇਖੋ ਤੇ ਪ੍ਰਬੰਧਿਤ ਕਰੋ' },
      connectionProtection: { title: 'ਕਨੈਕਸ਼ਨ ਸੁਰੱਖਿਆ', desc: 'ਲਾਈਵ ਸਮਾਂ ਅਤੇ ਜੋਖਮ ਨਿਗਰਾਨੀ' },
      planB: { title: 'ਪਲਾਨ B', desc: 'ਬਦਲਵੀਆਂ ਟ੍ਰੇਨਾਂ ਅਤੇ ਸੜਕੀ ਵਿਕਲਪ' },
      escapePlan: { title: 'ਐਸਕੇਪ ਪਲਾਨ', desc: 'ਰੇਲ, ਬੱਸ, ਮੈਟਰੋ ਅਤੇ ਕੈਬ ਵਿਕਲਪ' },
      pnrAssistant: { title: 'PNR ਸਹਾਇਕ', desc: 'ਲਿੰਕਡ ਬਨਾਮ ਵੱਖਰੀ ਟਿਕਟ ਨਿਯਮ' },
      platformWatch: { title: 'ਪਲੇਟਫਾਰਮ ਵਾਚ', desc: 'ਪਲੇਟਫਾਰਮ ਅਤੇ ਫੁੱਟਬ੍ਰਿਜ ਸਮਾਂ' },
      liveAlerts: { title: 'ਲਾਈਵ ਚੇਤਾਵਨੀਆਂ', desc: 'ਸਮੇਂ ਤੋਂ ਪਹਿਲਾਂ ਜੋਖਮ ਸੂਚਨਾਵਾਂ' },
      pickupMode: { title: 'ਪਿਕਅੱਪ ਮੋਡ', desc: 'ਪਰਿਵਾਰ ਨਾਲ ਲਾਈਵ ਪਹੁੰਚਣ ਲਿੰਕ ਸਾਂਝਾ ਕਰੋ' },
      refundAssistant: { title: 'ਰਿਫੰਡ ਸਹਾਇਕ', desc: 'TDR ਨਿਯਮ ਅਤੇ ਆਖਰੀ ਸਮਾਂ' },
      nightSafety: { title: 'ਰਾਤ ਦੀ ਸੁਰੱਖਿਆ', desc: 'ਰਾਤ ਵੇਲੇ ਸਟੇਸ਼ਨ ਉਡੀਕ ਸੁਰੱਖਿਆ' },
      delayHistory: { title: 'ਦੇਰੀ ਇਤਿਹਾਸ', desc: 'ਸਰਦੀਆਂ ਦੀ ਧੁੰਦ ਦਾ ਇਤਿਹਾਸਕ ਡੇਟਾ' },
      winterBuffer: { title: 'ਵਿੰਟਰ ਬਫ਼ਰ', desc: 'ਧੁੰਦ ਅਤੇ ਸੁਰੱਖਿਆ ਵਾਧੂ ਸਮਾਂ' },
      fogReplay: { title: 'ਫੌਗ ਰੀਪਲੇ', desc: '8 ਰੇਲਵੇ ਦੇਰੀ ਸਥਿਤੀਆਂ ਦਾ ਅਭਿਆਸ' },
      settingsHelp: { title: 'ਸੈਟਿੰਗਾਂ ਤੇ ਮਦਦ', desc: 'ਭਾਸ਼ਾ, ਨਿਯਮ ਅਤੇ ਯਾਤਰੀ ਗਾਈਡ' },
    },
    status: { SAFE: 'ਸੁਰੱਖਿਅਤ', RISKY: 'ਜੋਖਮ ਭਰਿਆ', MISSED: 'ਛੁੱਟ ਸਕਦੀ ਹੈ', UNCERTAIN: 'ਅਨਿਸ਼ਚਿਤ' },
    statusSummary: {
      SAFE: 'ਤੁਹਾਡਾ ਕਨੈਕਸ਼ਨ ਇਸ ਸਮੇਂ ਸੁਰੱਖਿਅਤ ਹੈ।',
      RISKY: 'ਤੁਹਾਡਾ ਕਨੈਕਸ਼ਨ ਜੋਖਮ ਵਿੱਚ ਹੈ। ਅਸੀਂ ਬਦਲ ਤਿਆਰ ਕਰ ਰਹੇ ਹਾਂ।',
      MISSED: 'ਕਨੈਕਸ਼ਨ ਛੁੱਟਣ ਦੀ ਸੰਭਾਵਨਾ ਹੈ। ਪਲਾਨ B ਅਤੇ ਐਸਕੇਪ ਪਲਾਨ ਵੇਖੋ।',
      UNCERTAIN: 'ਲੋੜੀਂਦਾ ਟ੍ਰੇਨ ਡੇਟਾ ਉਪਲਬਧ ਨਹੀਂ ਜਾਂ ਪੁਰਾਣਾ ਹੈ। ਸਟੇਸ਼ਨ ਘੋਸ਼ਣਾ ਜ਼ਰੂਰ ਜਾਂਚੋ।',
    },
    protectionState: {
      MONITORING_ACTIVE: 'ਨਿਗਰਾਨੀ ਸਰਗਰਮ',
      RISK_DETECTED: 'ਜੋਖਮ ਪਛਾਣਿਆ ਗਿਆ',
      ALTERNATIVES_READY: 'ਬਦਲ ਤਿਆਰ',
      ACTION_REQUIRED: 'ਕਾਰਵਾਈ ਲੋੜੀਂਦੀ',
    },
    empty: {
      title: 'ਹਜੇ ਤੱਕ ਕੋਈ ਕਨੈਕਟਿੰਗ ਸਫ਼ਰ ਨਹੀਂ ਜੋੜਿਆ ਗਿਆ',
      subtitle: 'ਜੋਖਮ ਨਿਗਰਾਨੀ ਅਤੇ ਪਲਾਨ B ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਪਹਿਲੀ ਟ੍ਰੇਨ A ਅਤੇ ਟ੍ਰੇਨ B ਜੋੜੋ।',
      cta: 'ਕਨੈਕਸ਼ਨ ਜੋੜੋ',
    },
  }),
};

export function formatBilingualExplanation(
  lang: Language,
  evaluation: ConnectionEvaluation,
  journey: ConnectionJourney
): { headline: string; detail: string; nextAction: string } {
  const trainALabel = journey.trainA.trainNumber || journey.trainA.trainNumberOrName;
  const delayA = journey.trainA.expectedDelayMinutes ?? 0;
  const slack = evaluation.availableSlackMinutes;
  const transfer = evaluation.requiredTransferTotalMinutes;
  const station = journey.connectingStation;
  const deadline = evaluation.decisionDeadline;
  const ageLabel = evaluation.dataAgeLabel;

  if (lang === 'hi') {
    if (evaluation.status === 'SAFE') {
      return {
        headline: 'कनेक्शन सुरक्षित है',
        detail: `आपका कनेक्शन सुरक्षित है। पहली ट्रेन (${trainALabel}) ${delayA} मिनट लेट है और ट्रांसफर के बाद भी आपके पास ${slack} मिनट बचे हैं।`,
        nextAction: `${station} पर ${deadline} तक सामान्य निगरानी जारी रखें।`,
      };
    }
    if (evaluation.status === 'RISKY') {
      return {
        headline: 'कनेक्शन छूटने का जोखिम है',
        detail: `आपकी कनेक्टिंग ट्रेन छूटने का जोखिम है। पहली ट्रेन (${trainALabel}) ${delayA} मिनट लेट है और आपके पास सिर्फ़ ${slack} मिनट बचे हैं। ट्रेन A को ${station} पर ${deadline} तक पहुँचना होगा।`,
        nextAction: 'सामान पहले तैयार रखें और प्लान B विकल्प देख लें।',
      };
    }
    if (evaluation.status === 'MISSED') {
      return {
        headline: 'कनेक्शन छूटने की संभावना है',
        detail: `आपकी कनेक्टिंग ट्रेन छूटने की संभावना है। पहली ट्रेन (${trainALabel}) ${delayA} मिनट लेट है और ${transfer} मिनट के ट्रांसफर समय के बाद ${Math.abs(slack)} मिनट कम पड़ रहे हैं।`,
        nextAction: 'तुरंत प्लान B या एस्केप प्लान खोलें और रिफंड नियम देखें।',
      };
    }
    return {
      headline: 'कनेक्शन स्थिति अनिश्चित है',
      detail: `ताज़ा ट्रेन जानकारी उपलब्ध नहीं है या पुरानी (${ageLabel}) है। इसे लाइव डेटा मानकर निर्णय न लें।`,
      nextAction: 'स्टेशन की आधिकारिक घोषणा या NTES पर ताज़ा स्थिति जांचें।',
    };
  }

  if (evaluation.status === 'SAFE') {
    return {
      headline: 'Connection is Safe',
      detail: `Your connection is safe. Train A (${trainALabel}) is delayed by ${delayA} minutes and you have ${slack} minutes of buffer remaining. Train A must reach ${station} by ${deadline}.`,
      nextAction: 'Continue normal monitoring; share Pickup Mode link if needed.',
    };
  }
  if (evaluation.status === 'RISKY') {
    return {
      headline: 'Connection is Risky',
      detail: `Your connection is risky. Train A (${trainALabel}) is delayed by ${delayA} minutes and you have only ${slack} minutes remaining. Train A must reach ${station} by ${deadline}.`,
      nextAction: `Prepare luggage early and review Plan B alternatives before ${deadline}.`,
    };
  }
  if (evaluation.status === 'MISSED') {
    return {
      headline: 'Connection Likely Missed',
      detail: `Your connection is likely missed. Train A (${trainALabel}) is delayed by ${delayA} minutes and after ${transfer} minutes of transfer time you are short by ${Math.abs(slack)} minutes.`,
      nextAction: 'Open Plan B immediately for the next suitable train or check Refund Assistant.',
    };
  }
  return {
    headline: 'Connection Status Uncertain',
    detail: `Live train status is unavailable or older than 15 minutes (${ageLabel}). Older timings are shown for reference only.`,
    nextAction: 'Verify official railway announcement at the junction before deciding.',
  };
}
