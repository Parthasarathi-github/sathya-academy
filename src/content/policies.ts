import type { Bi } from "@/lib/i18n";

// TODO: have these reviewed before going live (especially the refund rules).
export type Policy = { slug: string; title: Bi; sections: { heading: Bi; body: Bi }[] };

export const policies: Policy[] = [
  {
    slug: "privacy",
    title: { en: "Privacy Policy", ta: "தனியுரிமைக் கொள்கை" },
    sections: [
      {
        heading: { en: "Information we collect", ta: "நாங்கள் சேகரிக்கும் தகவல்கள்" },
        body: {
          en: "When you submit an enquiry or enrollment form we collect your name, phone number, email, age/date of birth, city/address, qualification and course preferences.",
          ta: "நீங்கள் விசாரணை அல்லது சேர்க்கை படிவத்தைச் சமர்ப்பிக்கும்போது உங்கள் பெயர், தொலைபேசி எண், மின்னஞ்சல், வயது/பிறந்த தேதி, ஊர்/முகவரி, கல்வித் தகுதி மற்றும் பயிற்சி விருப்பங்களைச் சேகரிக்கிறோம்.",
        },
      },
      {
        heading: { en: "How we use it", ta: "எவ்வாறு பயன்படுத்துகிறோம்" },
        body: {
          en: "Only to contact you about your enquiry, manage your admission, and share class updates. We never sell your data to anyone.",
          ta: "உங்கள் விசாரணை தொடர்பாக உங்களைத் தொடர்பு கொள்ள, சேர்க்கையை நிர்வகிக்க மற்றும் வகுப்பு தகவல்களைப் பகிர மட்டுமே. உங்கள் தகவல்களை யாருக்கும் விற்பதில்லை.",
        },
      },
      {
        heading: { en: "Your rights", ta: "உங்கள் உரிமைகள்" },
        body: {
          en: "You may ask us to correct or delete your information at any time by contacting our office.",
          ta: "எங்கள் அலுவலகத்தைத் தொடர்பு கொண்டு எப்போது வேண்டுமானாலும் உங்கள் தகவல்களைத் திருத்த அல்லது நீக்கக் கோரலாம்.",
        },
      },
    ],
  },
  {
    slug: "terms",
    title: { en: "Terms & Conditions", ta: "விதிமுறைகள் & நிபந்தனைகள்" },
    sections: [
      {
        heading: { en: "Admission", ta: "சேர்க்கை" },
        body: {
          en: "Admission is confirmed only after our team speaks with you and the fee payment is verified.",
          ta: "எங்கள் குழு உங்களுடன் பேசி, கட்டணம் சரிபார்க்கப்பட்ட பின்னரே சேர்க்கை உறுதி செய்யப்படும்.",
        },
      },
      {
        heading: { en: "Study materials", ta: "பாடக் குறிப்புகள்" },
        body: {
          en: "All study materials, videos and tests are for the enrolled student's personal use only and must not be shared or copied.",
          ta: "அனைத்து பாடக் குறிப்புகள், வீடியோக்கள் மற்றும் தேர்வுகள் சேர்ந்த மாணவரின் தனிப்பட்ட பயன்பாட்டிற்கு மட்டுமே; பகிரவோ நகலெடுக்கவோ கூடாது.",
        },
      },
      {
        heading: { en: "Results", ta: "முடிவுகள்" },
        body: {
          en: "We provide guidance and training; selection in any exam depends on the student's performance and the recruiting body.",
          ta: "நாங்கள் வழிகாட்டலும் பயிற்சியும் அளிக்கிறோம்; தேர்வில் தேர்ச்சி மாணவரின் செயல்திறன் மற்றும் தேர்வு நடத்தும் அமைப்பைப் பொறுத்தது.",
        },
      },
    ],
  },
  {
    slug: "refund",
    title: { en: "Refund Policy", ta: "பணம் திருப்பிச் செலுத்தும் கொள்கை" },
    sections: [
      {
        heading: { en: "Before course access", ta: "பயிற்சி அணுகலுக்கு முன்" },
        body: {
          en: "If you cancel before your course access is activated, the fee will be refunded after deducting a processing charge.",
          ta: "பயிற்சி அணுகல் செயல்படுத்தப்படும் முன் ரத்து செய்தால், செயலாக்கக் கட்டணம் கழித்து மீதித் தொகை திருப்பித் தரப்படும்.",
        },
      },
      {
        heading: { en: "After course access", ta: "பயிற்சி அணுகலுக்குப் பின்" },
        body: {
          en: "Fees are not refundable once your course access (videos, question bank and tests) has been activated.",
          ta: "பயிற்சி அணுகல் (வீடியோக்கள், வினா வங்கி மற்றும் தேர்வுகள்) செயல்படுத்தப்பட்ட பின் கட்டணம் திருப்பித் தரப்படாது.",
        },
      },
    ],
  },
];

export function getPolicy(slug: string): Policy | undefined {
  return policies.find((p) => p.slug === slug);
}
