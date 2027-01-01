export const TERMS_AND_CONDITIONS_EN = `Apnocity is a platform that connects customers and service providers in one place. It provides customers with information, profiles, and contact details of various service providers.

Apnocity acts only as an information and contact platform. Customers and service providers are responsible for mutually deciding the nature of work, service charges, payments, availability, and all other terms.

The respective service provider shall be solely responsible for the quality of service, nature of work, pricing, timing, and transactions. Apnocity shall not be responsible for any transactions or disputes between customers and service providers.

All information, photographs, and contact details provided by service providers in their profiles must be accurate and genuine. Apnocity reserves the right to reject or deactivate any profile containing false or misleading information.

After payment of the Subscription Fee, the profile verification and approval process will be completed.`;

export const TERMS_AND_CONDITIONS_MR = `Apnocity हे ग्राहक आणि सेवा पुरवठादार यांना एकाच प्लॅटफॉर्मवर जोडणारे माध्यम आहे. Apnocity द्वारे सेवा पुरवठादारांची माहिती, प्रोफाइल आणि संपर्क क्रमांक ग्राहकांना उपलब्ध करून दिले जातात.

Apnocity हे केवळ माहिती आणि संपर्क उपलब्ध करून देण्याचे काम करते. ग्राहक आणि सेवा पुरवठादार यांच्यातील कामाचे स्वरूप, सेवा शुल्क, पैशांचे व्यवहार, उपलब्धता आणि इतर सर्व अटी दोन्ही पक्षांनी आपापसात ठरवायच्या आहेत.

सेवेची गुणवत्ता, कामाचे स्वरूप, दर, वेळ आणि व्यवहार यांची संपूर्ण जबाबदारी संबंधित सेवा पुरवठादाराची असेल. ग्राहक आणि सेवा पुरवठादार यांच्यात होणाऱ्या कोणत्याही व्यवहारासाठी किंवा वादासाठी Apnocity जबाबदार राहणार नाही.

सेवा पुरवठादाराने प्रोफाइलमध्ये दिलेली सर्व माहिती, फोटो आणि संपर्क क्रमांक अचूक व खरे असणे आवश्यक आहे. चुकीची किंवा दिशाभूल करणारी माहिती आढळल्यास Apnocity ला संबंधित प्रोफाइल नाकारण्याचा किंवा बंद करण्याचा अधिकार राहील.

Subscription Fee भरल्यानंतर प्रोफाइलची पडताळणी आणि मंजुरी प्रक्रिया पूर्ण केली जाईल.`;

export function getTermsText(lang: string = 'en'): string {
  return lang === 'mr' ? TERMS_AND_CONDITIONS_MR : TERMS_AND_CONDITIONS_EN;
}

export function getTermsTitle(lang: string = 'en'): string {
  return lang === 'mr' ? 'नियम व अटी (Terms & Conditions)' : 'Terms & Conditions';
}
