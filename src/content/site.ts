/**
 * ============================================================
 *  SITE CONTENT — edit this file to update the website.
 *  Every item marked "TODO" is a placeholder that MUST be
 *  replaced with real information before going live.
 *  Text is given in English (en) and Tamil (ta).
 * ============================================================
 */
import type { IconName } from "@/components/icons";
import type { Bi } from "@/lib/i18n";
import { type ExamDetail, policeExams, rrbExams, sscExams, tetExams, tnpscExams } from "./exams";


export const site = {
  name: { en: "SS Study Center", ta: "எஸ்.எஸ். ஸ்டடி சென்டர்" } as Bi, // TODO: final name
  shortName: "SS Study Center",
  tagline: {
    en: "Your trusted path to a Government Job",
    ta: "அரசு வேலைக்கான உங்கள் நம்பகமான பாதை",
  } as Bi,
  description: {
    en: "SS Study Center, Dharmapuri — affordable online coaching for TNPSC, SSC, RRB, TNUSRB / Uniform Services and TET exams. Video lessons you can watch anytime, a complete question bank, online mock tests and progress tracking — learn from anywhere in Tamil Nadu.",
    ta: "எஸ்.எஸ். ஸ்டடி சென்டர், தருமபுரி — TNPSC, SSC, RRB, TNUSRB / சீருடைப் பணிகள் மற்றும் TET தேர்வுகளுக்கு குறைந்த கட்டணத்தில் ஆன்லைன் பயிற்சி. எப்போது வேண்டுமானாலும் பார்க்கக்கூடிய வீடியோ வகுப்புகள், முழுமையான வினா வங்கி, ஆன்லைன் மாதிரித் தேர்வுகள் மற்றும் முன்னேற்றக் கண்காணிப்பு — தமிழ்நாட்டின் எந்த இடத்திலிருந்தும் படிக்கலாம்.",
  } as Bi,
  url: "https://sathyaacademy.online",
  contact: {
    phone: "+91 90000 00000", // TODO
    phoneHref: "+919000000000", // TODO: same number, digits only with country code
    whatsapp: "919000000000", // TODO: digits only with country code (used for wa.me link)
    email: "info@sathyaacademy.online", // TODO
    address: {
      en: "No. 1, Main Road, Dharmapuri, Tamil Nadu – 636701", // TODO
      ta: "எண் 1, மெயின் ரோடு, தருமபுரி, தமிழ்நாடு – 636701",
    } as Bi,
    hours: {
      en: "Monday – Sunday: 9:00 AM – 8:00 PM",
      ta: "திங்கள் – ஞாயிறு: காலை 9:00 – இரவு 8:00",
    } as Bi,
  },
  social: {
    youtube: "", // TODO: add links; empty ones are hidden
    instagram: "",
    facebook: "",
    telegram: "",
  },
  // TODO: real numbers
  stats: [
    { value: "1+", label: { en: "Years of Experience", ta: "ஆண்டு அனுபவம்" } },
    { value: "150+", label: { en: "Students Trained", ta: "பயிற்சி பெற்ற மாணவர்கள்" } },
    { value: "20+", label: { en: "Government Jobs Secured", ta: "அரசு வேலை பெற்றவர்கள்" } },
    { value: "100+", label: { en: "Mock Tests Every Year", ta: "ஆண்டுக்கு மாதிரித் தேர்வுகள்" } },
  ] as { value: string; label: Bi }[],
};

/**
 * Exam boards shown on the home page. These are text badges, not official logos —
 * government emblems/logos should only be used with permission.
 */
export const examBoards: { code: string; name: Bi; course: string }[] = [
  { code: "TNPSC", name: { en: "Tamil Nadu Public Service Commission", ta: "தமிழ்நாடு அரசுப் பணியாளர் தேர்வாணையம்" }, course: "tnpsc" },
  { code: "TNUSRB", name: { en: "TN Uniformed Services Recruitment Board", ta: "தமிழ்நாடு சீருடைப் பணியாளர் தேர்வு வாரியம்" }, course: "police" },
  { code: "TN TRB", name: { en: "Teachers Recruitment Board · TET", ta: "ஆசிரியர் தேர்வு வாரியம் · TET" }, course: "tet" },
  { code: "SSC", name: { en: "Staff Selection Commission", ta: "பணியாளர் தேர்வாணையம்" }, course: "ssc" },
  { code: "RRB", name: { en: "Railway Recruitment Boards", ta: "ரயில்வே தேர்வு வாரியங்கள்" }, course: "rrb" },
];

export const whyChooseUs: { title: Bi; text: Bi; icon: IconName }[] = [
  {
    icon: "play",
    title: { en: "Watch Anytime, Anywhere", ta: "எப்போதும், எங்கிருந்தும் பாருங்கள்" },
    text: {
      en: "Video lessons on your phone or laptop — pause, rewatch and learn at your own pace. No travel, no fixed timings.",
      ta: "மொபைல் அல்லது லேப்டாப்பில் வீடியோ வகுப்புகள் — நிறுத்தி, மீண்டும் பார்த்து, உங்கள் வேகத்தில் படியுங்கள். பயணம் இல்லை, குறிப்பிட்ட நேரம் இல்லை.",
    },
  },
  {
    icon: "wallet",
    title: { en: "Affordable Fees", ta: "குறைந்த கட்டணம்" },
    text: {
      en: "Quality coaching at a student-friendly price.",
      ta: "மாணவர்களுக்கு ஏற்ற கட்டணத்தில் தரமான பயிற்சி.",
    },
  },
  {
    icon: "book",
    title: { en: "Complete Question Bank", ta: "முழுமையான வினா வங்கி" },
    text: {
      en: "Topic-wise questions with previous-year papers and answers.",
      ta: "முந்தைய ஆண்டு வினாத்தாள்கள் மற்றும் விடைகளுடன் தலைப்பு வாரியான வினாக்கள்.",
    },
  },
  {
    icon: "clipboard",
    title: { en: "Online Mock Tests", ta: "ஆன்லைன் மாதிரித் தேர்வுகள்" },
    text: {
      en: "Regular tests in real exam format with instant results.",
      ta: "உண்மையான தேர்வு வடிவில் உடனடி முடிவுகளுடன் தொடர் தேர்வுகள்.",
    },
  },
  {
    icon: "chart",
    title: { en: "Progress Tracking", ta: "முன்னேற்றக் கண்காணிப்பு" },
    text: {
      en: "See your scores, accuracy and weak topics after every test.",
      ta: "ஒவ்வொரு தேர்வுக்குப் பிறகும் மதிப்பெண், துல்லியம் மற்றும் பலவீனமான தலைப்புகளைப் பாருங்கள்.",
    },
  },
  {
    icon: "award",
    title: { en: "Experienced Faculty", ta: "அனுபவமிக்க ஆசிரியர்கள்" },
    text: {
      en: "Learn from teachers who know the exam pattern inside out, with exam-focused notes in Tamil and English.",
      ta: "தேர்வு முறையை நன்கு அறிந்த ஆசிரியர்களிடம், தமிழ் மற்றும் ஆங்கிலத்தில் தேர்வு சார்ந்த குறிப்புகளுடன் கற்றுக்கொள்ளுங்கள்.",
    },
  },
];

export type Course = {
  slug: string;
  icon: IconName;
  name: Bi;
  summary: Bi;
  description: Bi;
  exams: string[];
  eligibility: Bi[];
  pattern: Bi[];
  syllabus: Bi[];
  features: Bi[];
  details?: ExamDetail[];
};

const commonFeatures: Bi[] = [
  { en: "Video lessons — watch anytime, any number of times", ta: "வீடியோ வகுப்புகள் — எப்போது வேண்டுமானாலும், எத்தனை முறையும் பார்க்கலாம்" },
  { en: "Downloadable PDF study materials", ta: "பதிவிறக்கக்கூடிய PDF பாடக் குறிப்புகள்" },
  { en: "Question bank with previous-year questions", ta: "முந்தைய ஆண்டு வினாக்களுடன் வினா வங்கி" },
  { en: "Weekly & full-length online mock tests", ta: "வாராந்திர & முழு ஆன்லைன் மாதிரித் தேர்வுகள்" },
  { en: "Progress tracking after every test", ta: "ஒவ்வொரு தேர்வுக்குப் பிறகும் முன்னேற்றக் கண்காணிப்பு" },
  { en: "Daily current affairs", ta: "தினசரி நடப்பு நிகழ்வுகள்" },
];

export const courses: Course[] = [
  {
    slug: "tnpsc",
    icon: "landmark",
    name: { en: "TNPSC", ta: "TNPSC" },
    summary: {
      en: "Group I, II/IIA, III-A, IV & VAO, Executive Officer, Engineering, Jailor and Departmental exams — in Tamil and English medium.",
      ta: "குரூப் I, II/IIA, III-A, IV & VAO, செயல் அலுவலர், பொறியியல், சிறை அலுவலர் மற்றும் துறைத் தேர்வுகள் — தமிழ் மற்றும் ஆங்கில வழியில்.",
    },
    description: {
      en: "Complete preparation for Tamil Nadu Public Service Commission exams — from fundamentals to full-length mock tests, with special focus on Tamil, Tamil Nadu history & culture and current affairs.",
      ta: "தமிழ்நாடு அரசுப் பணியாளர் தேர்வாணையத் தேர்வுகளுக்கான முழுமையான பயிற்சி — அடிப்படையிலிருந்து முழு மாதிரித் தேர்வுகள் வரை, தமிழ், தமிழக வரலாறு & பண்பாடு மற்றும் நடப்பு நிகழ்வுகளுக்கு சிறப்பு கவனம்.",
    },
    exams: ["Group I", "Group II / IIA", "Group III-A", "Group IV & VAO", "Executive Officer", "Engineering Services", "Jailor", "Departmental Exams"],
    details: tnpscExams,
    eligibility: [
      { en: "Group IV / VAO: SSLC (10th) pass", ta: "குரூப் IV / VAO: 10ஆம் வகுப்பு தேர்ச்சி" },
      { en: "Group III-A: 10th / 12th pass", ta: "குரூப் III-A: 10ஆம் / 12ஆம் வகுப்பு தேர்ச்சி" },
      { en: "Group I, II & IIA, Jailor, Executive Officer: Degree", ta: "குரூப் I, II & IIA, சிறை அலுவலர், செயல் அலுவலர்: பட்டம்" },
      { en: "Engineering Services: Degree in Engineering", ta: "பொறியியல் பணிகள்: பொறியியல் பட்டம்" },
      { en: "Age limits as per official notification", ta: "வயது வரம்பு அதிகாரப்பூர்வ அறிவிப்பின்படி" },
    ],
    pattern: [
      { en: "Objective-type preliminary / written exam", ta: "கொள்குறி வகை முதல்நிலை / எழுத்துத் தேர்வு" },
      { en: "Mains (descriptive) for Group 1 & 2", ta: "குரூப் 1 & 2-க்கு முதன்மைத் தேர்வு (விரிவான விடை)" },
      { en: "Interview for selected posts", ta: "குறிப்பிட்ட பணிகளுக்கு நேர்காணல்" },
    ],
    syllabus: [
      { en: "General Tamil / General English", ta: "பொதுத் தமிழ் / பொது ஆங்கிலம்" },
      { en: "History, Culture & Heritage of Tamil Nadu", ta: "தமிழ்நாட்டின் வரலாறு, பண்பாடு & மரபு" },
      { en: "Indian Polity", ta: "இந்திய அரசியலமைப்பு" },
      { en: "Indian & Tamil Nadu Economy", ta: "இந்திய & தமிழ்நாடு பொருளாதாரம்" },
      { en: "Geography", ta: "புவியியல்" },
      { en: "General Science", ta: "பொது அறிவியல்" },
      { en: "Aptitude & Mental Ability", ta: "திறனறிவு & மனக்கணக்கு" },
      { en: "Current Affairs", ta: "நடப்பு நிகழ்வுகள்" },
    ],
    features: [
      ...commonFeatures,
      { en: "Mains answer writing practice", ta: "முதன்மைத் தேர்வு விடை எழுதும் பயிற்சி" },
    ],
  },
  {
    slug: "ssc",
    icon: "briefcase",
    name: { en: "SSC", ta: "SSC" },
    summary: {
      en: "CGL, CHSL, MTS, Stenographer, CPO & GD Constable coaching for Central Government jobs.",
      ta: "மத்திய அரசு வேலைக்கான CGL, CHSL, MTS, சுருக்கெழுத்தர், CPO & GD கான்ஸ்டபிள் பயிற்சி.",
    },
    description: {
      en: "Staff Selection Commission exam coaching with strong focus on Quantitative Aptitude, Reasoning and English, plus speed and accuracy training through computer-based mock tests.",
      ta: "கணிதத் திறன், காரணவியல் மற்றும் ஆங்கிலத்தில் சிறப்பு கவனத்துடன் பணியாளர் தேர்வாணையத் தேர்வுப் பயிற்சி; கணினி வழி மாதிரித் தேர்வுகள் மூலம் வேகம் & துல்லியம்.",
    },
    exams: ["CGL", "CHSL", "MTS", "Stenographer", "CPO", "GD Constable"],
    details: sscExams,
    eligibility: [
      { en: "MTS / GD: 10th pass", ta: "MTS / GD: 10ஆம் வகுப்பு தேர்ச்சி" },
      { en: "CHSL / Stenographer: 12th pass", ta: "CHSL / சுருக்கெழுத்தர்: 12ஆம் வகுப்பு தேர்ச்சி" },
      { en: "CGL / CPO: Any degree", ta: "CGL / CPO: ஏதேனும் ஒரு பட்டம்" },
    ],
    pattern: [
      { en: "Computer-based tests (Tier 1 / Tier 2)", ta: "கணினி வழித் தேர்வுகள் (நிலை 1 / நிலை 2)" },
      { en: "Skill / typing test for some posts", ta: "சில பணிகளுக்கு திறன் / தட்டச்சுத் தேர்வு" },
      { en: "Physical test for GD Constable", ta: "GD கான்ஸ்டபிளுக்கு உடற்தகுதித் தேர்வு" },
    ],
    syllabus: [
      { en: "Quantitative Aptitude", ta: "கணிதத் திறன்" },
      { en: "General Intelligence & Reasoning", ta: "பொது நுண்ணறிவு & காரணவியல்" },
      { en: "English Language & Comprehension", ta: "ஆங்கில மொழி & புரிதல்" },
      { en: "General Awareness", ta: "பொது விழிப்புணர்வு" },
      { en: "Computer Knowledge", ta: "கணினி அறிவு" },
    ],
    features: [...commonFeatures, { en: "Online CBT practice tests", ta: "ஆன்லைன் கணினி வழிப் பயிற்சித் தேர்வுகள்" }],
  },
  {
    slug: "rrb",
    icon: "train",
    name: { en: "RRB (Railway)", ta: "RRB (ரயில்வே)" },
    summary: {
      en: "NTPC & Group D coaching for Railway Recruitment Board exams.",
      ta: "ரயில்வே தேர்வு வாரியத்தின் NTPC & குரூப் D பயிற்சி.",
    },
    description: {
      en: "Railway exam coaching covering Mathematics, Reasoning, General Science and General Awareness with topic-wise tests and full-length CBT mocks.",
      ta: "கணிதம், காரணவியல், பொது அறிவியல் மற்றும் பொது விழிப்புணர்வு உள்ளடக்கிய ரயில்வே தேர்வுப் பயிற்சி; பாட வாரியான தேர்வுகள் மற்றும் முழு கணினி வழி மாதிரித் தேர்வுகள்.",
    },
    exams: ["NTPC", "Group D"],
    details: rrbExams,
    eligibility: [
      { en: "Group D: 10th / ITI", ta: "குரூப் D: 10ஆம் வகுப்பு / ITI" },
      { en: "NTPC: 12th / Degree (as per post)", ta: "NTPC: 12ஆம் வகுப்பு / பட்டம் (பணிக்கேற்ப)" },
    ],
    pattern: [
      { en: "Computer-based tests (CBT 1 / CBT 2)", ta: "கணினி வழித் தேர்வுகள் (CBT 1 / CBT 2)" },
      { en: "Typing / aptitude / physical test as per post", ta: "பணிக்கேற்ப தட்டச்சு / திறனறிவு / உடற்தகுதித் தேர்வு" },
      { en: "Document verification & medical", ta: "சான்றிதழ் சரிபார்ப்பு & மருத்துவப் பரிசோதனை" },
    ],
    syllabus: [
      { en: "Mathematics", ta: "கணிதம்" },
      { en: "General Intelligence & Reasoning", ta: "பொது நுண்ணறிவு & காரணவியல்" },
      { en: "General Science", ta: "பொது அறிவியல்" },
      { en: "General Awareness & Current Affairs", ta: "பொது விழிப்புணர்வு & நடப்பு நிகழ்வுகள்" },
    ],
    features: commonFeatures,
  },
  {
    slug: "police",
    icon: "shield",
    name: { en: "TNUSRB (Uniform Services)", ta: "TNUSRB (சீருடைப் பணிகள்)" },
    summary: {
      en: "TNUSRB SI, Finger Print & Technical SI, DSP, Special Branch, SSC GD and Jailor coaching with physical test guidance.",
      ta: "TNUSRB SI, விரல்ரேகை & தொழில்நுட்ப SI, DSP, சிறப்புப் பிரிவு, SSC GD மற்றும் சிறை அலுவலர் பயிற்சி — உடற்தகுதித் தேர்வு வழிகாட்டலுடன்.",
    },
    description: {
      en: "Coaching for Tamil Nadu Uniformed Services Recruitment Board exams — written exam preparation plus guidance for physical measurement and endurance tests.",
      ta: "தமிழ்நாடு சீருடைப் பணியாளர் தேர்வு வாரியத் தேர்வுகளுக்கான பயிற்சி — எழுத்துத் தேர்வுப் பயிற்சியுடன் உடல் அளவீடு மற்றும் உடற்தகுதித் தேர்வுக்கான வழிகாட்டல்.",
    },
    exams: ["TNUSRB SI", "Finger Print SI", "Technical SI", "Group I (DSP)", "Group II (Special Branch)", "SSC GD", "Jailor"],
    details: policeExams,
    eligibility: [
      { en: "SSC GD: 10th pass", ta: "SSC GD: 10ஆம் வகுப்பு தேர்ச்சி" },
      { en: "SI, DSP, Special Branch, Jailor: Any degree", ta: "SI, DSP, சிறப்புப் பிரிவு, சிறை அலுவலர்: ஏதேனும் ஒரு பட்டம்" },
      { en: "Finger Print SI: Science degree; Technical SI: Diploma / Engineering in ECE", ta: "விரல்ரேகை SI: அறிவியல் பட்டம்; தொழில்நுட்ப SI: ECE டிப்ளமோ / பொறியியல்" },
      { en: "Physical standards as per notification", ta: "உடல் தகுதி அளவுகள் அறிவிப்பின்படி" },
    ],
    pattern: [
      { en: "Tamil eligibility test & written exam", ta: "தமிழ் தகுதித் தேர்வு & எழுத்துத் தேர்வு" },
      { en: "Physical Measurement & Endurance / Efficiency Tests", ta: "உடல் அளவீடு & உடற்திறன் தேர்வுகள்" },
      { en: "Certificate verification", ta: "சான்றிதழ் சரிபார்ப்பு" },
    ],
    syllabus: [
      { en: "General Knowledge", ta: "பொது அறிவு" },
      { en: "Psychology (logical & numerical analysis, communication)", ta: "உளவியல் (தர்க்க & எண் பகுப்பாய்வு, தொடர்புத் திறன்)" },
      { en: "General Tamil", ta: "பொதுத் தமிழ்" },
      { en: "Current Affairs", ta: "நடப்பு நிகழ்வுகள்" },
    ],
    features: [...commonFeatures, { en: "Physical test preparation plan & tips", ta: "உடற்தகுதித் தேர்வுக்கான பயிற்சித் திட்டம் & குறிப்புகள்" }],
  },
  {
    slug: "tet",
    icon: "graduation",
    name: { en: "TET", ta: "ஆசிரியர் தகுதித் தேர்வு (TET)" },
    summary: {
      en: "TN TET Paper I coaching for aspiring teachers.",
      ta: "ஆசிரியராக விரும்புவோருக்கான TN TET தாள் I பயிற்சி.",
    },
    description: {
      en: "Teacher Eligibility Test coaching with strong focus on Child Development & Pedagogy, languages and subject content, with regular model exams.",
      ta: "குழந்தை மேம்பாடு & கற்பித்தல் முறை, மொழிகள் மற்றும் பாட உள்ளடக்கத்தில் சிறப்பு கவனத்துடன் ஆசிரியர் தகுதித் தேர்வுப் பயிற்சி; தொடர் மாதிரித் தேர்வுகள்.",
    },
    exams: ["Paper I"],
    details: tetExams,
    eligibility: [
      { en: "Paper I: D.T.Ed / D.El.Ed", ta: "தாள் I: D.T.Ed / D.El.Ed" },
      { en: "Paper II: Degree with B.Ed", ta: "தாள் II: பட்டத்துடன் B.Ed" },
    ],
    pattern: [
      { en: "Objective-type written exam", ta: "கொள்குறி வகை எழுத்துத் தேர்வு" },
      { en: "Qualifying exam — minimum pass marks as per notification", ta: "தகுதித் தேர்வு — குறைந்தபட்ச தேர்ச்சி மதிப்பெண் அறிவிப்பின்படி" },
    ],
    syllabus: [
      { en: "Child Development & Pedagogy", ta: "குழந்தை மேம்பாடு & கற்பித்தல் முறை" },
      { en: "Language I – Tamil", ta: "மொழி I – தமிழ்" },
      { en: "Language II – English", ta: "மொழி II – ஆங்கிலம்" },
      { en: "Mathematics", ta: "கணிதம்" },
      { en: "Environmental Studies / Science / Social Science", ta: "சுற்றுச்சூழல் / அறிவியல் / சமூக அறிவியல்" },
    ],
    features: commonFeatures,
  },
];

export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}

// TODO: real faculty
export const faculty: { name: string; subject: Bi; experience: Bi }[] = [
  { name: "Faculty Name 1", subject: { en: "General Tamil", ta: "பொதுத் தமிழ்" }, experience: { en: "12 years", ta: "12 ஆண்டுகள்" } },
  { name: "Faculty Name 2", subject: { en: "Aptitude & Reasoning", ta: "திறனறிவு & காரணவியல்" }, experience: { en: "10 years", ta: "10 ஆண்டுகள்" } },
  { name: "Faculty Name 3", subject: { en: "History & Polity", ta: "வரலாறு & அரசியலமைப்பு" }, experience: { en: "8 years", ta: "8 ஆண்டுகள்" } },
  { name: "Faculty Name 4", subject: { en: "English", ta: "ஆங்கிலம்" }, experience: { en: "9 years", ta: "9 ஆண்டுகள்" } },
];

// TODO: replace with REAL achievers only (with their permission)
export const achievers: { name: string; post: Bi; exam: string; year: number }[] = [
  { name: "Student Name 1", post: { en: "Junior Assistant", ta: "இளநிலை உதவியாளர்" }, exam: "TNPSC Group 4", year: 2025 },
  { name: "Student Name 2", post: { en: "Village Administrative Officer", ta: "கிராம நிர்வாக அலுவலர்" }, exam: "TNPSC VAO", year: 2025 },
  { name: "Student Name 3", post: { en: "Constable (BSF)", ta: "கான்ஸ்டபிள் (BSF)" }, exam: "SSC GD", year: 2024 },
  { name: "Student Name 4", post: { en: "Sub-Inspector of Police", ta: "காவல் உதவி ஆய்வாளர்" }, exam: "TNUSRB SI", year: 2024 },
  { name: "Student Name 5", post: { en: "Assistant Section Officer", ta: "உதவி பிரிவு அலுவலர்" }, exam: "TNPSC Group 2", year: 2024 },
  { name: "Student Name 6", post: { en: "Group D", ta: "குரூப் D" }, exam: "RRB Group D", year: 2024 },
];

// TODO: replace with REAL testimonials only
export const testimonials: { name: string; course: string; text: Bi }[] = [
  {
    name: "Student Name 1",
    course: "TNPSC Group 4",
    text: {
      en: "The weekly tests and Tamil classes helped me a lot. The teachers clear every doubt patiently.",
      ta: "வாராந்திர தேர்வுகளும் தமிழ் வகுப்புகளும் மிகவும் உதவின. ஆசிரியர்கள் எல்லா சந்தேகங்களையும் பொறுமையாக தீர்த்தனர்.",
    },
  },
  {
    name: "Student Name 2",
    course: "SSC CGL",
    text: {
      en: "Shortcut methods for maths and reasoning improved my speed in the exam.",
      ta: "கணிதம் மற்றும் காரணவியலுக்கான குறுக்கு வழிகள் தேர்வில் என் வேகத்தை அதிகரித்தன.",
    },
  },
  {
    name: "Student Name 3",
    course: "TNUSRB SI",
    text: {
      en: "Both written exam coaching and physical test guidance were excellent.",
      ta: "எழுத்துத் தேர்வுப் பயிற்சியும் உடற்தகுதித் தேர்வு வழிகாட்டலும் சிறப்பாக இருந்தன.",
    },
  },
];

export const about = {
  intro: {
    en: "SS Study Center is a coaching centre from Dharmapuri dedicated to helping students secure Government jobs. With video lessons you can watch anytime, a complete question bank and regular online tests, we make every student exam-ready — wherever they live, at fees every family can afford.",
    ta: "எஸ்.எஸ். ஸ்டடி சென்டர் தருமபுரியைச் சேர்ந்த ஒரு பயிற்சி மையம் — மாணவர்கள் அரசு வேலை பெற உதவுவதே எங்கள் குறிக்கோள். எப்போது வேண்டுமானாலும் பார்க்கக்கூடிய வீடியோ வகுப்புகள், முழுமையான வினா வங்கி மற்றும் தொடர் ஆன்லைன் தேர்வுகள் மூலம் ஒவ்வொரு மாணவரையும், அவர் எங்கிருந்தாலும், குறைந்த கட்டணத்தில் தேர்வுக்குத் தயார்படுத்துகிறோம்.",
  } as Bi,
  mission: {
    en: "To provide affordable, high-quality online coaching to rural and urban students so that every deserving aspirant gets a fair chance at a Government career.",
    ta: "கிராமப்புற மற்றும் நகர்ப்புற மாணவர்களுக்கு குறைந்த கட்டணத்தில் தரமான ஆன்லைன் பயிற்சி அளித்து, தகுதியுள்ள ஒவ்வொருவருக்கும் அரசுப் பணி வாய்ப்பை உருவாக்குவது.",
  } as Bi,
  vision: {
    en: "To be the most trusted online competitive exam coaching academy in Tamil Nadu.",
    ta: "தமிழ்நாட்டில் மிகவும் நம்பகமான ஆன்லைன் போட்டித் தேர்வுப் பயிற்சி நிறுவனமாக விளங்குவது.",
  } as Bi,
  facilities: [
    { en: "Video lessons on mobile or laptop — watch anytime", ta: "மொபைல் அல்லது லேப்டாப்பில் வீடியோ வகுப்புகள் — எப்போது வேண்டுமானாலும் பாருங்கள்" },
    { en: "Question bank with previous-year questions", ta: "முந்தைய ஆண்டு வினாக்களுடன் வினா வங்கி" },
    { en: "Online mock tests with instant results", ta: "உடனடி முடிவுகளுடன் ஆன்லைன் மாதிரித் தேர்வுகள்" },
    { en: "Progress tracking for every student", ta: "ஒவ்வொரு மாணவருக்கும் முன்னேற்றக் கண்காணிப்பு" },
  ] as Bi[],
};
