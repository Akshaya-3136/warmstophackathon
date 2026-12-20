import type { LanguageCode, ShelterCategory, VerificationStatus, AvailabilityConfidence, EssentialItemType } from '../types.ts';

export interface Translations {
  nav: {
    home: string;
    warmstay: string;
    warmkit: string;
    warmconnect: string;
    partner: string;
    dashboard: string;
    signIn: string;
  };
  hero: {
    heading: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    locateBtn: string;
    searchPlaceholder: string;
    allStates: string;
    allCities: string;
    searchBtn: string;
  };
  home: {
    warmstayTitle: string;
    warmstayBody: string;
    warmstayCta: string;
    warmkitTitle: string;
    warmkitBody: string;
    warmkitCta: string;
    warmconnectTitle: string;
    warmconnectBody: string;
    warmconnectCta: string;
    trustTitle: string;
    trustSubtitle: string;
    typeATitle: string;
    typeABody: string;
    typeBTitle: string;
    typeBBody: string;
    howTitle: string;
    howStep1Title: string;
    howStep1Body: string;
    howStep2Title: string;
    howStep2Body: string;
    howStep3Title: string;
    howStep3Body: string;
    orgsTitle: string;
    orgsSubtitle: string;
    partnerTitle: string;
    partnerBody: string;
    partnerCta: string;
  };
  warmstay: {
    title: string;
    subtitle: string;
    detectLocation: string;
    detecting: string;
    allCategories: string;
    viewDetails: string;
    directions: string;
    reserveBtn: string;
    reservationUnsupported: string;
    emptyState: string;
    emptyHelper: string;
    typeALabel: string;
    typeBLabel: string;
    lastUpdated: string;
    neverConfirmed: string;
    sourceLabel: string;
    bedsAvailable: string;
    mapTitle: string;
    mapNote: string;
    close: string;
  };
  warmkit: {
    title: string;
    subtitle: string;
    allItems: string;
    requestItem: string;
    campaignOnlyNote: string;
    confirmedStock: string;
    donation: string;
    borrow: string;
    emptyState: string;
    collectionPoint: string;
    orgDirectoryTitle: string;
    orgDirectorySubtitle: string;
  };
  warmconnect: {
    title: string;
    subtitle: string;
    selectLanguage: string;
    reviewNote: string;
    instructionsTitle: string;
    instruction1: string;
    instruction2: string;
    instruction3: string;
    instruction4: string;
    helplinesTitle: string;
  };
  partner: {
    title: string;
    subtitle: string;
    submitBtn: string;
    submittedMsg: string;
    orgName: string;
    orgType: string;
    address: string;
    city: string;
    state: string;
    phone: string;
    email: string;
    website: string;
    services: string;
    activity: string;
  };
  status: Record<VerificationStatus, string>;
  confidence: Record<AvailabilityConfidence, string>;
  categories: Record<ShelterCategory, string>;
  itemTypes: Record<EssentialItemType, string>;
  footer: {
    tagline: string;
    honestyNote: string;
    rights: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    nav: {
      home: 'Home',
      warmstay: 'WarmStay',
      warmkit: 'WarmKit',
      warmconnect: 'WarmConnect',
      partner: 'Partner',
      dashboard: 'Dashboard',
      signIn: 'Sign In',
    },
    hero: {
      heading: 'Find Warmth. Share Kindness.',
      subtitle:
        'Discover trusted winter shelters, essential clothing, and community support near you.',
      primaryCta: 'Find Winter Support',
      secondaryCta: 'Explore Winter Essentials',
      locateBtn: 'Use my location',
      searchPlaceholder: 'Search city, area, or shelter name',
      allStates: 'All states',
      allCities: 'All cities',
      searchBtn: 'Search',
    },
    home: {
      warmstayTitle: 'WarmStay',
      warmstayBody:
        'Search published government night shelters, hospital attendant facilities, and approved warming spaces across six states with honest live status.',
      warmstayCta: 'Browse Shelters',
      warmkitTitle: 'WarmKit',
      warmkitBody:
        'Find winter blankets, jackets, sweaters, gloves, socks, and thermal wear from genuine organisations without needing to buy them.',
      warmkitCta: 'Explore Essentials',
      warmconnectTitle: 'WarmConnect',
      warmconnectBody:
        'Switch smoothly between English, Hindi, and Telugu so vital shelter details and safety guidance stay clear and accessible.',
      warmconnectCta: 'Choose Language',
      trustTitle: 'Two Layers of Honest Information',
      trustSubtitle:
        'A published shelter address does not guarantee a bed tonight. WarmStop keeps source identity separate from changing live availability.',
      typeATitle: 'Verified & Source-Listed Identity',
      typeABody:
        'Addresses, organisation names, categories, helplines, and original source links from DAY-NULM, GHMC, DUSIB, GCC, BBMP, GVMC, VMC, BMC, and PMC. Public records are labeled Source-listed until an admin reviews them.',
      typeBTitle: 'Live-Updated Availability',
      typeBBody:
        'Bed availability, closures, and winter clothing stock only change when confirmed by an authorised organisation or provider API. When unconfirmed, WarmStop openly shows Availability unknown.',
      howTitle: 'How WarmStop Works',
      howStep1Title: '01. Share or Select Location',
      howStep1Body:
        'Grant location permission to locate nearby records or manually choose your state and city.',
      howStep2Title: '02. Inspect Verification & Status',
      howStep2Body:
        'Check the original source, verification label, helplines, and when availability was last confirmed.',
      howStep3Title: '03. Request or Connect Directly',
      howStep3Body:
        'Call the official helpline, open directions, or submit a request where online booking or inventory is enabled.',
      orgsTitle: 'Published Winter Support Organisations',
      orgsSubtitle:
        'Real charitable organisations with publicly documented winter relief programs. Campaign listings never show invented current stock.',
      partnerTitle: 'Operate a Shelter or Warming Space?',
      partnerBody:
        'Register your government facility, NGO, or community organisation. After admin verification, update real-time bed counts and winter essentials inventory directly.',
      partnerCta: 'Become a Partner',
    },
    warmstay: {
      title: 'WarmStay — Shelters & Warming Spaces',
      subtitle:
        'Published overnight shelters, hospital attendant units, and approved community warming spaces.',
      detectLocation: 'Detect my location',
      detecting: 'Locating…',
      allCategories: 'All categories',
      viewDetails: 'View details',
      directions: 'Directions',
      reserveBtn: 'Request stay',
      reservationUnsupported:
        'Online booking is not enabled for this facility. Please confirm directly using the listed helpline or address.',
      emptyState: 'No verified winter-support locations are currently available in this area.',
      emptyHelper: 'Try clearing filters or selecting another state or city.',
      typeALabel: 'Source-listed / Identity details',
      typeBLabel: 'Live availability status',
      lastUpdated: 'Last live update',
      neverConfirmed: 'No live update yet',
      sourceLabel: 'Source',
      bedsAvailable: 'Reported beds available',
      mapTitle: 'Interactive Shelter Map',
      mapNote:
        'OpenStreetMap provides base geography only. Markers represent imported records with approximate area coordinates when exact coordinates are not published.',
      close: 'Close',
    },
    warmkit: {
      title: 'WarmKit — Winter Essentials',
      subtitle:
        'Blankets, jackets, sweaters, gloves, socks, and thermal wear from genuine organisations.',
      allItems: 'All items',
      requestItem: 'Request item',
      campaignOnlyNote:
        'Published campaign — live quantity requires confirmation directly with the organisation.',
      confirmedStock: 'Reported available',
      donation: 'Donation (free)',
      borrow: 'Available to borrow',
      emptyState: 'No winter essential listings match your current filters.',
      collectionPoint: 'Collection / office location',
      orgDirectoryTitle: 'Organisations Documenting Winter Programs',
      orgDirectorySubtitle:
        'Official addresses, contacts, and source links. Historical campaign figures are never shown as current inventory.',
    },
    warmconnect: {
      title: 'WarmConnect — Multilingual Support',
      subtitle:
        'Read key navigation, instructions, and support steps in English, Hindi, or Telugu.',
      selectLanguage: 'Choose your preferred language',
      reviewNote:
        'Official shelter names, street addresses, phone numbers, and government URLs remain in their original form so nothing loses accuracy when travelling or calling.',
      instructionsTitle: 'Essential Guidance Before Visiting a Shelter',
      instruction1:
        'Check whether the listing is marked Overnight Shelter, Hospital Attendant Shelter, or Temporary Warming Space before travelling.',
      instruction2:
        'If availability shows "Availability unknown" or "Needs confirmation", call the listed helpline before walking long distances at night.',
      instruction3:
        'Carry any basic photo ID (such as Aadhaar) if available, as many municipal shelters request it during registration.',
      instruction4:
        'Never pay a fee for a free municipal shelter bed or donated winter blanket. Use official helplines to report issues.',
      helplinesTitle: 'Official Municipal Helplines',
    },
    partner: {
      title: 'Become a Participating Organisation',
      subtitle:
        'Submit your organisation details for administrator review. Applications are never automatically marked verified.',
      submitBtn: 'Submit Application for Review',
      submittedMsg:
        'Application received with status Pending verification. An administrator will review it before listings become Verified.',
      orgName: 'Organisation name',
      orgType: 'Organisation type',
      address: 'Street address',
      city: 'City',
      state: 'State',
      phone: 'Contact phone',
      email: 'Official email',
      website: 'Official website (optional)',
      services: 'Services provided (comma separated)',
      activity: 'Describe your winter-support activities',
    },
    status: {
      source_listed: 'Source-listed',
      pending_verification: 'Pending verification',
      verified: 'Verified',
      rejected: 'Rejected',
      needs_reverification: 'Needs re-verification',
      inactive: 'Inactive',
    },
    confidence: {
      confirmed_by_provider: 'Confirmed by provider',
      reported_by_organisation: 'Reported by organisation',
      unknown: 'Availability unknown',
      needs_confirmation: 'Needs confirmation',
      temporarily_unavailable: 'Temporarily unavailable',
    },
    categories: {
      overnight_shelter: 'Overnight shelter',
      hospital_attendant_shelter: 'Hospital attendant shelter',
      family_shelter: 'Family shelter',
      womens_shelter: 'Women’s shelter',
      special_shelter: 'Special care shelter',
      temporary_warming_space: 'Temporary warming space',
    },
    itemTypes: {
      blanket: 'Blankets',
      jacket: 'Jackets',
      sweater: 'Sweaters',
      gloves: 'Gloves',
      socks: 'Socks',
      thermal_wear: 'Thermal wear',
    },
    footer: {
      tagline: 'WarmStop — Intelligent Community Warming Network',
      honestyNote:
        'Public shelter addresses are sourced from official municipal records and open-data portals. Live occupancy is displayed only when confirmed by an authorised operator or provider.',
      rights: '© 2026 WarmStop. Built for dignified winter community support.',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      warmstay: 'वॉर्मस्टे',
      warmkit: 'वॉर्मकिट',
      warmconnect: 'वॉर्मकनेक्ट',
      partner: 'सहयोगी बनें',
      dashboard: 'डैशबोर्ड',
      signIn: 'साइन इन',
    },
    hero: {
      heading: 'गर्माहट खोजें। दया बाँटें।',
      subtitle:
        'अपने आस-पास विश्वसनीय शीतकालीन आश्रय, आवश्यक गर्म कपड़े और सामुदायिक सहायता खोजें।',
      primaryCta: 'शीतकालीन सहायता खोजें',
      secondaryCta: 'गर्म कपड़े देखें',
      locateBtn: 'मेरा स्थान उपयोग करें',
      searchPlaceholder: 'शहर, क्षेत्र या आश्रय का नाम खोजें',
      allStates: 'सभी राज्य',
      allCities: 'सभी शहर',
      searchBtn: 'खोजें',
    },
    home: {
      warmstayTitle: 'वॉर्मस्टे (WarmStay)',
      warmstayBody:
        'छह राज्यों में प्रकाशित सरकारी रैन बसेरों, अस्पताल परिचारक आश्रयों और स्वीकृत वार्मिंग स्थानों की सटीक जानकारी और वास्तविक उपलब्धता देखें।',
      warmstayCta: 'आश्रय देखें',
      warmkitTitle: 'वॉर्मकिट (WarmKit)',
      warmkitBody:
        'बिना खरीदे विश्वसनीय संस्थाओं से कंबल, जैकेट, स्वेटर, दस्ताने, मोज़े और थर्मल कपड़े खोजें और अनुरोध करें।',
      warmkitCta: 'आवश्यक सामग्री देखें',
      warmconnectTitle: 'वॉर्मकनेक्ट (WarmConnect)',
      warmconnectBody:
        'महत्वपूर्ण आश्रय जानकारी और सुरक्षा निर्देश स्पष्ट रखने के लिए अंग्रेज़ी, हिंदी और तेलुगु में भाषा बदलें।',
      warmconnectCta: 'भाषा चुनें',
      trustTitle: 'विश्वसनीय जानकारी की दो श्रेणियाँ',
      trustSubtitle:
        'सरकारी सूची में नाम होने का अर्थ आज रात बिस्तर की गारंटी नहीं है। हम सत्यापित विवरण को लाइव उपलब्धता से अलग रखते हैं।',
      typeATitle: 'सत्यापित और स्रोत-सूचीबद्ध जानकारी',
      typeABody:
        'DAY-NULM, GHMC, DUSIB, GCC, BBMP, GVMC, VMC, BMC और PMC के आधिकारिक पते, हेल्पलाइन और मूल लिंक। प्रशासनिक जाँच से पहले इन्हें "स्रोत-सूचीबद्ध" दिखाया जाता है।',
      typeBTitle: 'लाइव-अपडेट की गई उपलब्धता',
      typeBBody:
        'खाली बिस्तर और कपड़ों का स्टॉक केवल अधिकृत संस्था द्वारा अपडेट करने पर बदलता है। पुष्टि न होने पर हम "उपलब्धता अज्ञात" दिखाते हैं।',
      howTitle: 'वॉर्मस्टॉप कैसे काम करता है',
      howStep1Title: '01. स्थान साझा करें या चुनें',
      howStep1Body: 'पास के आश्रय खोजने के लिए लोकेशन अनुमति दें या राज्य और शहर चुनें।',
      howStep2Title: '02. सत्यापन और स्थिति जाँचें',
      howStep2Body: 'मूल स्रोत, सत्यापन स्थिति, हेल्पलाइन और अंतिम अपडेट समय देखें।',
      howStep3Title: '03. सीधे संपर्क या अनुरोध करें',
      howStep3Body: 'आधिकारिक हेल्पलाइन पर कॉल करें, दिशा-निर्देश खोलें या उपलब्ध होने पर अनुरोध भेजें।',
      orgsTitle: 'शीतकालीन सहायता करने वाली संस्थाएँ',
      orgsSubtitle:
        'सार्वजनिक रूप से प्रकाशित राहत कार्यक्रमों वाली वास्तविक संस्थाएँ। पुराने अभियानों को वर्तमान स्टॉक के रूप में नहीं दिखाया जाता।',
      partnerTitle: 'क्या आप आश्रय या वार्मिंग स्थान चलाते हैं?',
      partnerBody:
        'अपनी संस्था को पंजीकृत करें। व्यवस्थापक सत्यापन के बाद आप लाइव बिस्तर संख्या और सामग्री स्टॉक अपडेट कर सकते हैं।',
      partnerCta: 'सहयोगी बनें',
    },
    warmstay: {
      title: 'वॉर्मस्टे — आश्रय और वार्मिंग स्थान',
      subtitle: 'प्रकाशित रात्रि आश्रय, अस्पताल परिचारक केंद्र और सामुदायिक वार्मिंग स्थान।',
      detectLocation: 'मेरा स्थान पहचानें',
      detecting: 'खोजा जा रहा है…',
      allCategories: 'सभी श्रेणियाँ',
      viewDetails: 'विवरण देखें',
      directions: 'दिशा-निर्देश',
      reserveBtn: 'ठहरने का अनुरोध करें',
      reservationUnsupported:
        'इस केंद्र के लिए ऑनलाइन बुकिंग उपलब्ध नहीं है। कृपया दी गई हेल्पलाइन या पते पर सीधे पुष्टि करें।',
      emptyState: 'इस क्षेत्र में अभी कोई सत्यापित शीतकालीन सहायता स्थान उपलब्ध नहीं है।',
      emptyHelper: 'कृपया फ़िल्टर साफ़ करें या कोई दूसरा राज्य या शहर चुनें।',
      typeALabel: 'स्रोत-सूचीबद्ध / पहचान विवरण',
      typeBLabel: 'लाइव उपलब्धता स्थिति',
      lastUpdated: 'अंतिम लाइव अपडेट',
      neverConfirmed: 'अभी तक लाइव अपडेट नहीं',
      sourceLabel: 'स्रोत',
      bedsAvailable: 'रिपोर्ट किए गए उपलब्ध बिस्तर',
      mapTitle: 'इंटरैक्टिव आश्रय मानचित्र',
      mapNote: 'OpenStreetMap केवल मानचित्र प्रदान करता है। मार्कर आयातित रिकॉर्ड दर्शाते हैं।',
      close: 'बंद करें',
    },
    warmkit: {
      title: 'वॉर्मकिट — शीतकालीन आवश्यक वस्तुएँ',
      subtitle: 'वास्तविक संस्थाओं से कंबल, जैकेट, स्वेटर, दस्ताने, मोज़े और थर्मल कपड़े।',
      allItems: 'सभी वस्तुएँ',
      requestItem: 'वस्तु का अनुरोध करें',
      campaignOnlyNote: 'प्रकाशित अभियान — वर्तमान स्टॉक की पुष्टि सीधे संस्था से करें।',
      confirmedStock: 'उपलब्ध बताया गया',
      donation: 'निःशुल्क दान',
      borrow: 'उधार लेने के लिए',
      emptyState: 'आपकी खोज से मेल खाने वाली कोई सामग्री सूची नहीं मिली।',
      collectionPoint: 'संग्रहण / कार्यालय पता',
      orgDirectoryTitle: 'शीतकालीन कार्यक्रम चलाने वाली संस्थाएँ',
      orgDirectorySubtitle: 'आधिकारिक पते, संपर्क और मूल लिंक।',
    },
    warmconnect: {
      title: 'वॉर्मकनेक्ट — बहुभाषी सहायता',
      subtitle: 'अंग्रेज़ी, हिंदी या तेलुगु में मुख्य निर्देश और सहायता विकल्प पढ़ें।',
      selectLanguage: 'अपनी पसंदीदा भाषा चुनें',
      reviewNote:
        'आधिकारिक आश्रयों के नाम, पते, फ़ोन नंबर और सरकारी वेबसाइट लिंक मूल रूप में रखे जाते हैं ताकि संपर्क करने में कोई भ्रम न हो।',
      instructionsTitle: 'आश्रय जाने से पहले महत्वपूर्ण निर्देश',
      instruction1: 'जाने से पहले देख लें कि स्थान रात्रि आश्रय है या अस्थायी वार्मिंग स्पेस।',
      instruction2: 'यदि उपलब्धता अज्ञात है, तो रात में दूर जाने से पहले हेल्पलाइन पर कॉल करें।',
      instruction3: 'यदि उपलब्ध हो तो कोई पहचान पत्र (जैसे आधार) साथ रखें।',
      instruction4: 'सरकारी आश्रय या दान किए गए कंबल के लिए कभी शुल्क न दें।',
      helplinesTitle: 'आधिकारिक नगर निगम हेल्पलाइन',
    },
    partner: {
      title: 'सहयोगी संस्था के रूप में जुड़ें',
      subtitle: 'व्यवस्थापक समीक्षा के लिए अपनी संस्था का विवरण भेजें। कोई भी आवेदन स्वतः सत्यापित नहीं होता।',
      submitBtn: 'समीक्षा के लिए आवेदन भेजें',
      submittedMsg: 'आपका आवेदन "सत्यापन लंबित" स्थिति में प्राप्त हो गया है।',
      orgName: 'संस्था का नाम',
      orgType: 'संस्था का प्रकार',
      address: 'पता',
      city: 'शहर',
      state: 'राज्य',
      phone: 'संपर्क फ़ोन',
      email: 'आधिकारिक ईमेल',
      website: 'आधिकारिक वेबसाइट (वैकल्पिक)',
      services: 'दी जाने वाली सेवाएँ (अल्पविराम से अलग करें)',
      activity: 'अपनी शीतकालीन सहायता गतिविधियों का विवरण दें',
    },
    status: {
      source_listed: 'स्रोत-सूचीबद्ध',
      pending_verification: 'सत्यापन लंबित',
      verified: 'सत्यापित',
      rejected: 'अस्वीकृत',
      needs_reverification: 'पुनः सत्यापन आवश्यक',
      inactive: 'निष्क्रिय',
    },
    confidence: {
      confirmed_by_provider: 'प्रदाता द्वारा पुष्टि की गई',
      reported_by_organisation: 'संस्था द्वारा रिपोर्ट की गई',
      unknown: 'उपलब्धता अज्ञात',
      needs_confirmation: 'पुष्टि आवश्यक है',
      temporarily_unavailable: 'अस्थायी रूप से अनुपलब्ध',
    },
    categories: {
      overnight_shelter: 'रात्रि आश्रय',
      hospital_attendant_shelter: 'अस्पताल परिचारक आश्रय',
      family_shelter: 'परिवार आश्रय',
      womens_shelter: 'महिला आश्रय',
      special_shelter: 'विशेष देखभाल आश्रय',
      temporary_warming_space: 'अस्थायी वार्मिंग स्थान',
    },
    itemTypes: {
      blanket: 'कंबल',
      jacket: 'जैकेट',
      sweater: 'स्वेटर',
      gloves: 'दस्ताने',
      socks: 'मोज़े',
      thermal_wear: 'थर्मल कपड़े',
    },
    footer: {
      tagline: 'वॉर्मस्टॉप — सामुदायिक शीतकालीन सहायता नेटवर्क',
      honestyNote:
        'आश्रयों के पते आधिकारिक सरकारी अभिलेखों से लिए गए हैं। लाइव उपलब्धता केवल अधिकृत पुष्टि के बाद दिखाई जाती है।',
      rights: '© 2026 WarmStop.',
    },
  },
  te: {
    nav: {
      home: 'హోమ్',
      warmstay: 'వార్మ్‌స్టే',
      warmkit: 'వార్మ్‌కిట్',
      warmconnect: 'వార్మ్‌కనెక్ట్',
      partner: 'భాగస్వామి అవ్వండి',
      dashboard: 'డ్యాష్‌బోర్డ్',
      signIn: 'సైన్ ఇన్',
    },
    hero: {
      heading: 'వెచ్చదనాన్ని పొందండి. దయను పంచండి.',
      subtitle:
        'మీ సమీపంలో విశ్వసనీయ శీతాకాల ఆశ్రయాలు, అవసరమైన దుస్తులు మరియు కమ్యూనిటీ సహాయాన్ని కనుగొనండి.',
      primaryCta: 'శీతాకాల సహాయం కనుగొనండి',
      secondaryCta: 'దుస్తుల వివరాలు చూడండి',
      locateBtn: 'నా స్థానాన్ని ఉపయోగించండి',
      searchPlaceholder: 'నగరం, ప్రాంతం లేదా ఆశ్రయం పేరు వెతకండి',
      allStates: 'అన్ని రాష్ట్రాలు',
      allCities: 'అన్ని నగరాలు',
      searchBtn: 'వెతకండి',
    },
    home: {
      warmstayTitle: 'వార్మ్‌స్టే (WarmStay)',
      warmstayBody:
        'ఆరు రాష్ట్రాలలో ప్రచురించబడిన ప్రభుత్వ రాత్రి ఆశ్రయాలు, ఆసుపత్రి అటెండెంట్ వసతులు మరియు ఆమోదించిన వార్మింగ్ స్థలాలను నిజాయితీ లైవ్ స్థితితో చూడండి.',
      warmstayCta: 'ఆశ్రయాలను చూడండి',
      warmkitTitle: 'వార్మ్‌కిట్ (WarmKit)',
      warmkitBody:
        'కొనుగోలు చేయాల్సిన అవసరం లేకుండా విశ్వసనీయ సంస్థల నుండి దుప్పట్లు, జాకెట్లు, స్వెటర్లు, గ్లౌజ్, సాక్స్ మరియు థర్మల్ దుస్తులను పొందండి.',
      warmkitCta: 'వస్తువులను చూడండి',
      warmconnectTitle: 'వార్మ్‌కనెక్ట్ (WarmConnect)',
      warmconnectBody:
        'ముఖ్యమైన ఆశ్రయ వివరాలు మరియు సూచనలను ఇంగ్లీష్, హిందీ మరియు తెలుగులో సులభంగా చదవండి.',
      warmconnectCta: 'భాషను ఎంచుకోండి',
      trustTitle: 'నిజాయితీ గల సమాచారపు రెండు విభాగాలు',
      trustSubtitle:
        'ఆశ్రయం చిరునామా ఉన్నంత మాత్రాన ఈ రాత్రి పడక ఖాళీగా ఉందని అర్థం కాదు. మూల వివరాలను మరియు లైవ్ లభ్యతను మేము వేరుగా చూపుతాము.',
      typeATitle: 'ధృవీకరించిన & మూల-జాబితా సమాచారం',
      typeABody:
        'DAY-NULM, GHMC, DUSIB, GCC, BBMP, GVMC, VMC, BMC మరియు PMC అధికారిక చిరునామాలు, హెల్ప్‌లైన్లు మరియు మూల లింకులు.',
      typeBTitle: 'లైవ్-అప్‌డేట్ లభ్యత',
      typeBBody:
        'పడకల లభ్యత మరియు దుస్తుల నిల్వలు ఆమోదించబడిన సంస్థ అప్‌డేట్ చేసినప్పుడే మారుతాయి. లేకపోతే "లభ్యత తెలియదు" అని చూపుతాము.',
      howTitle: 'వార్మ్‌స్టాప్ ఎలా పనిచేస్తుంది',
      howStep1Title: '01. స్థానాన్ని పంచుకోండి లేదా ఎంచుకోండి',
      howStep1Body: 'సమీప ఆశ్రయాల కోసం లొకేషన్ అనుమతి ఇవ్వండి లేదా రాష్ట్రం మరియు నగరం ఎంచుకోండి.',
      howStep2Title: '02. ధృవీకరణ & స్థితిని తనిఖీ చేయండి',
      howStep2Body: 'అసలు మూలం, హెల్ప్‌లైన్ మరియు చివరిగా ఎప్పుడు అప్‌డేట్ చేయబడిందో చూడండి.',
      howStep3Title: '03. నేరుగా సంప్రదించండి లేదా అభ్యర్థించండి',
      howStep3Body: 'హెల్ప్‌లైన్‌కు కాల్ చేయండి, దిశలను చూడండి లేదా ఆన్‌లైన్ అభ్యర్థన పంపండి.',
      orgsTitle: 'శీతాకాల సహాయ సంస్థలు',
      orgsSubtitle:
        'అధికారికంగా ప్రచురించబడిన శీతాకాల కార్యక్రమాలతో ఉన్న నిజమైన సంస్థలు.',
      partnerTitle: 'మీరు ఆశ్రయం లేదా వార్మింగ్ స్థలాన్ని నడుపుతున్నారా?',
      partnerBody:
        'మీ సంస్థను నమోదు చేసుకోండి. అడ్మిన్ ధృవీకరణ తర్వాత మీరు లైవ్ పడకల సంఖ్య మరియు వస్తువుల నిల్వలను అప్‌డేట్ చేయవచ్చు.',
      partnerCta: 'భాగస్వామి అవ్వండి',
    },
    warmstay: {
      title: 'వార్మ్‌స్టే — ఆశ్రయాలు & వార్మింగ్ స్థలాలు',
      subtitle: 'ప్రచురించబడిన రాత్రి ఆశ్రయాలు, ఆసుపత్రి అటెండెంట్ యూనిట్లు మరియు వార్మింగ్ కేంద్రాలు.',
      detectLocation: 'నా స్థానాన్ని గుర్తించండి',
      detecting: 'గుర్తిస్తున్నాము…',
      allCategories: 'అన్ని వర్గాలు',
      viewDetails: 'వివరాలు చూడండి',
      directions: 'దిశలు',
      reserveBtn: 'వసతి అభ్యర్థించండి',
      reservationUnsupported:
        'ఈ కేంద్రానికి ఆన్‌లైన్ బుకింగ్ లేదు. దయచేసి ఇచ్చిన హెల్ప్‌లైన్ లేదా చిరునామా ద్వారా నిర్ధారించుకోండి.',
      emptyState: 'ఈ ప్రాంతంలో ప్రస్తుతం ధృవీకరించిన శీతాకాల సహాయ స్థలాలు అందుబాటులో లేవు.',
      emptyHelper: 'ఫిల్టర్‌లను క్లియర్ చేయండి లేదా మరొక రాష్ట్రం లేదా నగరాన్ని ఎంచుకోండి.',
      typeALabel: 'మూల-జాబితా / గుర్తింపు వివరాలు',
      typeBLabel: 'లైవ్ లభ్యత స్థితి',
      lastUpdated: 'చివరి లైవ్ అప్‌డేట్',
      neverConfirmed: 'ఇంకా లైవ్ అప్‌డేట్ లేదు',
      sourceLabel: 'మూలం',
      bedsAvailable: 'నివేదించిన ఖాళీ పడకలు',
      mapTitle: 'ఇంటరాక్టివ్ ఆశ్రయ మ్యాప్',
      mapNote: 'OpenStreetMap భూగోళ మ్యాప్‌ను మాత్రమే అందిస్తుంది.',
      close: 'మూసివేయి',
    },
    warmkit: {
      title: 'వార్మ్‌కిట్ — శీతాకాల అవసర వస్తువులు',
      subtitle: 'నిజమైన సంస్థల నుండి దుప్పట్లు, జాకెట్లు, స్వెటర్లు, గ్లౌజ్, సాక్స్ మరియు థర్మల్ దుస్తులు.',
      allItems: 'అన్ని వస్తువులు',
      requestItem: 'వస్తువును అభ్యర్థించండి',
      campaignOnlyNote: 'ప్రచురించిన ప్రచారం — ప్రస్తుత నిల్వను సంస్థతో నేరుగా నిర్ధారించుకోండి.',
      confirmedStock: 'అందుబాటులో ఉన్నవి',
      donation: 'ఉచిత వితరణ',
      borrow: 'అరువుగా తీసుకోవచ్చు',
      emptyState: 'మీ ఫిల్టర్‌లకు సరిపోయే వస్తువులు లేవు.',
      collectionPoint: 'సేకరణ / కార్యాలయ చిరునామా',
      orgDirectoryTitle: 'శీతాకాల కార్యక్రమాలు నిర్వహిస్తున్న సంస్థలు',
      orgDirectorySubtitle: 'అధికారిక చిరునామాలు, ఫోన్ నంబర్లు మరియు మూల లింకులు.',
    },
    warmconnect: {
      title: 'వార్మ్‌కనెక్ట్ — బహుభాషా సహాయం',
      subtitle: 'ఇంగ్లీష్, హిందీ లేదా తెలుగులో ముఖ్య సూచనలను చదవండి.',
      selectLanguage: 'మీకు కావలసిన భాషను ఎంచుకోండి',
      reviewNote:
        'అధికారిక ఆశ్రయ పేర్లు, చిరునామాలు, ఫోన్ నంబర్లు మరియు వెబ్‌సైట్ లింకులు స్పష్టత కోసం అసలు రూపంలోనే ఉంటాయి.',
      instructionsTitle: 'ఆశ్రయానికి వెళ్లే ముందు ముఖ్య సూచనలు',
      instruction1: 'రాత్రి ఆశ్రయమా లేక తాత్కాలిక వార్మింగ్ స్థలమా అని ముందుగా చూడండి.',
      instruction2: 'లభ్యత తెలియకపోతే రాత్రి ప్రయాణించే ముందు హెల్ప్‌లైన్‌కు కాల్ చేయండి.',
      instruction3: 'అందుబాటులో ఉంటే గుర్తింపు కార్డు (ఆధార్ వంటిది) వెంట తీసుకెళ్లండి.',
      instruction4: 'ఉచిత ప్రభుత్వ ఆశ్రయం లేదా వితరణ దుప్పటి కోసం డబ్బు చెల్లించకండి.',
      helplinesTitle: 'అధికారిక మునిసిపల్ హెల్ప్‌లైన్లు',
    },
    partner: {
      title: 'భాగస్వామి సంస్థగా చేరండి',
      subtitle: 'అడ్మిన్ సమీక్ష కోసం మీ సంస్థ వివరాలను సమర్పించండి. దరఖాస్తులు స్వయంచాలకంగా ధృవీకరించబడవు.',
      submitBtn: 'సమీక్ష కోసం సమర్పించండి',
      submittedMsg: 'మీ దరఖాస్తు "ధృవీకరణ పెండింగ్‌లో ఉంది" స్థితిలో స్వీకరించబడింది.',
      orgName: 'సంస్థ పేరు',
      orgType: 'సంస్థ రకం',
      address: 'చిరునామా',
      city: 'నగరం',
      state: 'రాష్ట్రం',
      phone: 'ఫోన్ నంబర్',
      email: 'అధికారిక ఇమెయిల్',
      website: 'వెబ్‌సైట్ (ఐచ్ఛికం)',
      services: 'అందించే సేవలు (కామాతో వేరు చేయండి)',
      activity: 'మీ శీతాకాల సహాయ కార్యక్రమాలను వివరించండి',
    },
    status: {
      source_listed: 'మూల-జాబితా',
      pending_verification: 'ధృవీకరణ పెండింగ్',
      verified: 'ధృవీకరించబడింది',
      rejected: 'తిరస్కరించబడింది',
      needs_reverification: 'పునఃధృవీకరణ అవసరం',
      inactive: 'క్రియాశీలం కాదు',
    },
    confidence: {
      confirmed_by_provider: 'ప్రదాత నిర్ధారించారు',
      reported_by_organisation: 'సంస్థ నివేదించింది',
      unknown: 'లభ్యత తెలియదు',
      needs_confirmation: 'నిర్ధారణ అవసరం',
      temporarily_unavailable: 'తాత్కాలికంగా అందుబాటులో లేదు',
    },
    categories: {
      overnight_shelter: 'రాత్రి ఆశ్రయం',
      hospital_attendant_shelter: 'ఆసుపత్రి అటెండెంట్ ఆశ్రయం',
      family_shelter: 'కుటుంబ ఆశ్రయం',
      womens_shelter: 'మహిళా ఆశ్రయం',
      special_shelter: 'ప్రత్యేక సంరక్షణ ఆశ్రయం',
      temporary_warming_space: 'తాత్కాలిక వార్మింగ్ స్థలం',
    },
    itemTypes: {
      blanket: 'దుప్పట్లు',
      jacket: 'జాకెట్లు',
      sweater: 'స్వెటర్లు',
      gloves: 'గ్లౌజ్',
      socks: 'సాక్స్',
      thermal_wear: 'థర్మల్ దుస్తులు',
    },
    footer: {
      tagline: 'వార్మ్‌స్టాప్ — కమ్యూనిటీ శీతాకాల సహాయ నెట్‌వర్క్',
      honestyNote:
        'ఆశ్రయాల చిరునామాలు అధికారిక ప్రభుత్వ రికార్డుల నుండి సేకరించబడ్డాయి. లైవ్ లభ్యత నిర్ధారణ తర్వాతే చూపబడుతుంది.',
      rights: '© 2026 WarmStop.',
    },
  },
};
