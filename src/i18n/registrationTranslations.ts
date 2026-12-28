import type { AppLanguage } from '@/types/models';

export interface RegistrationLabels {
  basicContact: string;
  shopSetupFee: string;
  subscriptionFee: string;
  verificationPending: string;
  profileActive: string;
  profileActivityActive: string;
  yes: string;
  no: string;
  selectAll: string;
  createProfile: string;
  driverProfilePhoto: string;
  ownerDriverProfilePhoto: string;
  profilePhoto: string;
  termsText: string;
  // Section headings
  carRentalSection: string;
  tempoSection: string;
  housekeepingSection: string;
  babyCareSection: string;
  seniorCareSection: string;
  tradeSection: string;
  // Car Rental
  drivingExpYears: string;
  carBrandModel: string;
  seatingCapacity: string;
  manualEntry: string;
  longestTrip: string;
  outstationTravel: string;
  outsideMaharashtra: string;
  carPhotos4: string;
  // Tempo
  vehicleType: string;
  vehicleBrandModel: string;
  loadCapacity: string;
  vehicleSize: string;
  localCityTransport: string;
  outstationTransport: string;
  loadingUnloading: string;
  houseShifting: string;
  commercialGoods: string;
  vehiclePhotos4: string;
  // Caregivers & Housekeeping
  gender: string;
  age: string;
  workExpYears: string;
  workDetailsMulti: string;
  babyAgeGroup: string;
  workType: string;
  otherSpecify: string;
  // Trade (15 services)
  fullAddress: string;
  city: string;
  taluka: string;
  village: string;
  area: string;
  state: string;
  serviceAreas: string;
  workDetails: string;
  workExperience: string;
  daysLabel: string;
  workPhotos4: string;
  // ProfilePage My Service
  myService: string;
  serviceListing: string;
  live: string;
  suspended: string;
  viewListing: string;
}

const LABELS: Record<AppLanguage, RegistrationLabels> = {
  en: {
    basicContact: 'Basic & Contact Details',
    shopSetupFee: 'Shop Setup Fee',
    subscriptionFee: 'Subscription Fee',
    verificationPending: 'Verification: Pending',
    profileActive: 'Profile Status: Active',
    profileActivityActive: 'Profile Activity: Active',
    yes: 'Yes',
    no: 'No',
    selectAll: 'Select All',
    createProfile: 'Create Profile',
    driverProfilePhoto: 'Driver Profile Photo *',
    ownerDriverProfilePhoto: 'Owner / Driver Profile Photo *',
    profilePhoto: 'Profile Photo *',
    termsText:
      'I agree to the Terms & Conditions and confirm that all details provided are accurate. My verification status will remain Pending until reviewed by the Admin.',
    carRentalSection: 'Four Wheeler / Car Rental Details',
    tempoSection: 'Tempo — Goods Transport & Shifting Details',
    housekeepingSection: 'Housekeeping Service Profile Details',
    babyCareSection: 'Baby Caregiver Profile Details',
    seniorCareSection: 'Senior & Patient Caregiver Profile Details',
    tradeSection: 'Location, Work & Availability Details',
    drivingExpYears: 'Driving Experience (Years)',
    carBrandModel: 'Car Brand & Model Name',
    seatingCapacity: 'Seating Capacity',
    manualEntry: '+ Manual Entry',
    longestTrip: 'Longest Trip Travelled (Destination / City Name)',
    outstationTravel: 'Outstation Travel Available',
    outsideMaharashtra: 'Outside Maharashtra Travel',
    carPhotos4: 'Car Photos (4 Photos)',
    vehicleType: 'Vehicle Type',
    vehicleBrandModel: 'Vehicle Brand & Model Name',
    loadCapacity: 'Load Capacity (KG / Ton)',
    vehicleSize: 'Vehicle Size',
    localCityTransport: 'Local City Transport Available',
    outstationTransport: 'Outstation Transport Available',
    loadingUnloading: 'Loading & Unloading Service Available',
    houseShifting: 'House Shifting Service Available',
    commercialGoods: 'Shop & Commercial Goods Transport Available',
    vehiclePhotos4: 'Vehicle Photos (4 Photos)',
    gender: 'Gender',
    age: 'Age',
    workExpYears: 'Work Experience (Years)',
    workDetailsMulti: 'Work Details (Select one or more)',
    babyAgeGroup: 'Age Group of Babies',
    workType: 'Work Type',
    otherSpecify: 'Please specify other work detail',
    fullAddress: 'Full Address',
    city: 'City',
    taluka: 'Taluka',
    village: 'Village',
    area: 'Area',
    state: 'State',
    serviceAreas: 'Service Areas',
    workDetails: 'Work Details',
    workExperience: 'Work Experience',
    daysLabel: 'Days (Working Days)',
    workPhotos4: 'Work Photos (4 Photos)',
    myService: 'My Service',
    serviceListing: 'Service Listing',
    live: 'Live',
    suspended: 'Suspended',
    viewListing: 'View Listing',
  },
  mr: {
    basicContact: 'मूळ आणि संपर्क तपशील',
    shopSetupFee: 'शॉप सेटअप शुल्क',
    subscriptionFee: 'सदस्यत्व शुल्क',
    verificationPending: 'पडताळणी: प्रलंबित',
    profileActive: 'प्रोफाइल स्थिती: सक्रिय',
    profileActivityActive: 'प्रोफाइल सक्रियता: सक्रिय',
    yes: 'होय',
    no: 'नाही',
    selectAll: 'सर्व निवडा',
    createProfile: 'प्रोफाइल तयार करा',
    driverProfilePhoto: 'ड्रायव्हर प्रोफाइल फोटो *',
    ownerDriverProfilePhoto: 'मालक / ड्रायव्हर प्रोफाइल फोटो *',
    profilePhoto: 'प्रोफाइल फोटो *',
    termsText:
      'मी अटी व शर्ती मान्य करतो/करते आणि दिलेली सर्व माहिती अचूक असल्याची खात्री देतो/देते. अ‍ॅडमिन तपासणी पूर्ण होईपर्यंत पडताळणी स्थिती प्रलंबित राहील.',
    carRentalSection: 'चारचाकी / कार रेंटल तपशील',
    tempoSection: 'टेम्पो — मालवाहतूक व शिफ्टिंग तपशील',
    housekeepingSection: 'हाऊसकीपिंग सेवा प्रोफाइल तपशील',
    babyCareSection: 'बेबी केअरगिव्हर प्रोफाइल तपशील',
    seniorCareSection: 'वृद्ध व रुग्ण सेवा प्रोफाइल तपशील',
    tradeSection: 'पत्ता, काम आणि उपलब्धता तपशील',
    drivingExpYears: 'ड्रायव्हिंग अनुभव (वर्षे)',
    carBrandModel: 'कार ब्रँड आणि मॉडेल नाव',
    seatingCapacity: 'आसन क्षमता',
    manualEntry: '+ स्वतः लिहा',
    longestTrip: 'सर्वात लांब प्रवास (ठिकाण / शहराचे नाव)',
    outstationTravel: 'बाहेरगाव प्रवास उपलब्ध',
    outsideMaharashtra: 'महाराष्ट्राबाहेर प्रवास उपलब्ध',
    carPhotos4: 'कारचे फोटो (४ फोटो)',
    vehicleType: 'वाहनाचा प्रकार',
    vehicleBrandModel: 'वाहन ब्रँड आणि मॉडेल नाव',
    loadCapacity: 'वजन क्षमता (किलो / टन)',
    vehicleSize: 'वाहनाचा आकार',
    localCityTransport: 'स्थानिक शहर वाहतूक उपलब्ध',
    outstationTransport: 'बाहेरगाव वाहतूक उपलब्ध',
    loadingUnloading: 'लोडिंग आणि अनलोडिंग सेवा उपलब्ध',
    houseShifting: 'घर शिफ्टिंग सेवा उपलब्ध',
    commercialGoods: 'दुकान व व्यावसायिक मालवाहतूक उपलब्ध',
    vehiclePhotos4: 'वाहनाचे फोटो (४ फोटो)',
    gender: 'लिंग',
    age: 'वय',
    workExpYears: 'कामाचा अनुभव (वर्षे)',
    workDetailsMulti: 'कामाचा तपशील (एक किंवा अधिक निवडा)',
    babyAgeGroup: 'बाळांचे वयोगट',
    workType: 'कामाचा प्रकार',
    otherSpecify: 'कृपया इतर काम नमूद करा',
    fullAddress: 'पूर्ण पत्ता',
    city: 'शहर',
    taluka: 'तालुका',
    village: 'गाव',
    area: 'परिसर',
    state: 'राज्य',
    serviceAreas: 'सेवा परिसर',
    workDetails: 'कामाचा तपशील',
    workExperience: 'कामाचा अनुभव',
    daysLabel: 'दिवस (कामाचे दिवस)',
    workPhotos4: 'कामाचे फोटो (४ फोटो)',
    myService: 'माझी सेवा',
    serviceListing: 'सेवा नोंदणी',
    live: 'सक्रिय',
    suspended: 'निलंबित',
    viewListing: 'नोंदणी पहा',
  },
  hi: {
    basicContact: 'मूल और संपर्क विवरण',
    shopSetupFee: 'शॉप सेटअप शुल्क',
    subscriptionFee: 'सदस्यता शुल्क',
    verificationPending: 'सत्यापन: लंबित',
    profileActive: 'प्रोफाइल स्थिति: सक्रिय',
    profileActivityActive: 'प्रोफाइल सक्रियता: सक्रिय',
    yes: 'हाँ',
    no: 'नहीं',
    selectAll: 'सभी चुनें',
    createProfile: 'प्रोफाइल बनाएं',
    driverProfilePhoto: 'ड्राइवर प्रोफाइल फोटो *',
    ownerDriverProfilePhoto: 'मालिक / ड्राइवर प्रोफाइल फोटो *',
    profilePhoto: 'प्रोफाइल फोटो *',
    termsText:
      'मैं नियम व शर्तों से सहमत हूँ और पुष्टि करता/करती हूँ कि दी गई सभी जानकारी सही है। एडमिन समीक्षा पूरी होने तक सत्यापन स्थिति लंबित रहेगी।',
    carRentalSection: 'फोर व्हीलर / कार रेंटल विवरण',
    tempoSection: 'टेम्पो — माल परिवहन एवं शिफ्टिंग विवरण',
    housekeepingSection: 'हाउसकीपिंग सेवा प्रोफाइल विवरण',
    babyCareSection: 'बेबी केयरगिवर प्रोफाइल विवरण',
    seniorCareSection: 'वरिष्ठ एवं रोगी देखभाल प्रोफाइल विवरण',
    tradeSection: 'पता, काम और उपलब्धता विवरण',
    drivingExpYears: 'ड्राइविंग अनुभव (वर्ष)',
    carBrandModel: 'कार ब्रांड और मॉडल नाम',
    seatingCapacity: 'बैठने की क्षमता',
    manualEntry: '+ स्वयं दर्ज करें',
    longestTrip: 'सबसे लंबी यात्रा (स्थान / शहर का नाम)',
    outstationTravel: 'बाहरगांव यात्रा उपलब्ध',
    outsideMaharashtra: 'महाराष्ट्र के बाहर यात्रा उपलब्ध',
    carPhotos4: 'कार की फोटो (4 फोटो)',
    vehicleType: 'वाहन का प्रकार',
    vehicleBrandModel: 'वाहन ब्रांड और मॉडल नाम',
    loadCapacity: 'भार क्षमता (किलो / टन)',
    vehicleSize: 'वाहन का आकार',
    localCityTransport: 'स्थानीय शहर परिवहन उपलब्ध',
    outstationTransport: 'बाहरगांव परिवहन उपलब्ध',
    loadingUnloading: 'लोडिंग और अनलोडिंग सेवा उपलब्ध',
    houseShifting: 'घर शिफ्टिंग सेवा उपलब्ध',
    commercialGoods: 'दुकान और व्यावसायिक माल परिवहन उपलब्ध',
    vehiclePhotos4: 'वाहन की फोटो (4 फोटो)',
    gender: 'लिंग',
    age: 'उम्र',
    workExpYears: 'कार्य अनुभव (वर्ष)',
    workDetailsMulti: 'कार्य विवरण (एक या अधिक चुनें)',
    babyAgeGroup: 'बच्चों का आयु वर्ग',
    workType: 'कार्य का प्रकार',
    otherSpecify: 'कृपया अन्य काम बताएं',
    fullAddress: 'पूरा पता',
    city: 'शहर',
    taluka: 'तालुका',
    village: 'गाँव',
    area: 'क्षेत्र',
    state: 'राज्य',
    serviceAreas: 'सेवा क्षेत्र',
    workDetails: 'कार्य विवरण',
    workExperience: 'कार्य अनुभव',
    daysLabel: 'दिन (कार्य दिवस)',
    workPhotos4: 'काम की फोटो (4 फोटो)',
    myService: 'मेरी सेवा',
    serviceListing: 'सेवा सूची',
    live: 'सक्रिय',
    suspended: 'निलंबित',
    viewListing: 'सूची देखें',
  },
};

export function getRegistrationLabels(lang: AppLanguage): RegistrationLabels {
  return LABELS[lang] || LABELS.en;
}
