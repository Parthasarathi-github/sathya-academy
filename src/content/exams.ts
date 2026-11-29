/**
 * Exam-wise details shown on each course page (posts, qualification, age, paper pattern).
 * Source: the academy's exam slides (TNPSC, SSC, RRB, TET, TNUSRB).
 *
 * Paper row values:
 *  - unit "marks" / "questions": a plain number, e.g. "100"
 *  - unit "qm": "questions / marks", e.g. "30 / 90"
 * Totals are calculated automatically on the page.
 */
import type { Bi } from "@/lib/i18n";

export type PaperUnit = "marks" | "questions" | "qm";

export type ExamPaper = {
  title: Bi;
  unit: PaperUnit;
  rows: [Bi, string][];
  note?: Bi;
};

export type ExamDetail = {
  id: string;
  name: Bi;
  posts?: Bi[];
  qualification?: Bi;
  age?: Bi[];
  papers: ExamPaper[];
  notes?: Bi[];
};

const bi = (en: string, ta: string): Bi => ({ en, ta });

// Common subjects
const S = {
  gs: bi("General Studies", "பொது அறிவு"),
  apt: bi("Aptitude & Mental Ability", "திறனறிவு & மனக்கணக்கு"),
  tamil: bi("Tamil", "தமிழ்"),
  tamilEng: bi("General Tamil / General English", "பொதுத் தமிழ் / பொது ஆங்கிலம்"),
  tamilElig: bi("Tamil Eligibility Test (qualifying)", "தமிழ் தகுதித் தேர்வு (தகுதி மட்டும்)"),
  interview: bi("Interview", "நேர்காணல்"),
  science: bi("General Science", "பொது அறிவியல்"),
  maths: bi("Mathematics", "கணிதம்"),
  quant: bi("Quantitative Aptitude", "கணிதத் திறன்"),
  reasoning: bi("General Intelligence & Reasoning", "பொது நுண்ணறிவு & காரணவியல்"),
  ga: bi("General Awareness", "பொது விழிப்புணர்வு"),
  gaCa: bi("General Awareness & Current Affairs", "பொது விழிப்புணர்வு & நடப்பு நிகழ்வுகள்"),
  english: bi("English", "ஆங்கிலம்"),
  computer: bi("Computer Awareness", "கணினி அறிவு"),
  subject: bi("Subject Paper", "பாடத் தாள்"),
  special: bi("Special Marks", "சிறப்பு மதிப்பெண்"),
  viva: bi("Viva-Voce", "நேர்முகத் தேர்வு"),
  pet: bi("Physical Efficiency Test (PET)", "உடற்திறன் தேர்வு (PET)"),
};

const P = {
  prelims: bi("Preliminary Exam", "முதல்நிலைத் தேர்வு"),
  mains: bi("Main Exam", "முதன்மைத் தேர்வு"),
  paper1: bi("Paper 1", "தாள் 1"),
  paper2: bi("Paper 2", "தாள் 2"),
  tier1: bi("Tier 1", "நிலை 1"),
  tier2: bi("Tier 2", "நிலை 2"),
  cbt: bi("CBT (Computer Based Test)", "கணினி வழித் தேர்வு (CBT)"),
  cbt1: bi("CBT 1", "CBT 1"),
  cbt2: bi("CBT 2", "CBT 2"),
};

const anyDegree = bi("Any degree", "ஏதேனும் ஒரு பட்டம்");
const anyDegree3 = bi("Any degree (3 years)", "ஏதேனும் ஒரு பட்டம் (3 ஆண்டு)");
const noLimitIf12th = bi(
  "No upper age limit for BC / MBC / SC / ST candidates who have completed 12th",
  "12ஆம் வகுப்பு முடித்த BC / MBC / SC / ST விண்ணப்பதாரர்களுக்கு உச்ச வயது வரம்பு இல்லை",
);

/** TNPSC "Tamil 100 + GS 75 + Aptitude 25" objective paper (200 questions). */
const tnpscObjective = (title: Bi, lang: Bi = S.tamil): ExamPaper => ({
  title,
  unit: "questions",
  rows: [
    [lang, "100"],
    [S.gs, "75"],
    [S.apt, "25"],
  ],
});

// ---------------------------------------------------------------- TNPSC

const group1: ExamDetail = {
  id: "tnpsc-group-1",
  name: bi("Group I Services", "குரூப் I பணிகள்"),
  posts: [
    bi("Deputy Collector", "துணை ஆட்சியர்"),
    bi("Deputy Superintendent of Police (DSP)", "காவல் துணைக் கண்காணிப்பாளர் (DSP)"),
    bi("Assistant Commissioner", "உதவி ஆணையர்"),
    bi("Deputy Registrar of Co-operative Societies", "கூட்டுறவுச் சங்கங்களின் துணைப் பதிவாளர்"),
    bi("Assistant Director of Rural Development", "ஊரக வளர்ச்சி உதவி இயக்குநர்"),
    bi("District Employment Officer", "மாவட்ட வேலைவாய்ப்பு அலுவலர்"),
  ],
  qualification: anyDegree,
  age: [bi("OC: 21 to 34 years", "OC: 21 முதல் 34 வயது"), bi("Others: 21 to 39 years", "மற்றவர்கள்: 21 முதல் 39 வயது")],
  papers: [
    { title: P.prelims, unit: "questions", rows: [[S.gs, "175"], [S.apt, "25"]] },
    {
      title: P.mains,
      unit: "marks",
      rows: [
        [bi("Paper 1", "தாள் 1"), "250"],
        [bi("Paper 2", "தாள் 2"), "250"],
        [bi("Paper 3", "தாள் 3"), "250"],
        [S.interview, "100"],
      ],
      note: bi("Plus Tamil Eligibility Test — 100 marks (qualifying)", "மேலும் தமிழ் தகுதித் தேர்வு — 100 மதிப்பெண் (தகுதி மட்டும்)"),
    },
  ],
};

const group2Prelims = tnpscObjective(P.prelims, S.tamilEng);
const group2Mains: ExamPaper[] = [
  {
    title: bi("Main Exam — Group II", "முதன்மைத் தேர்வு — குரூப் II"),
    unit: "marks",
    rows: [
      [bi("Paper 1", "தாள் 1"), "300"],
      [S.interview, "30"],
    ],
    note: bi("Plus Tamil Eligibility Test — 100 marks (qualifying)", "மேலும் தமிழ் தகுதித் தேர்வு — 100 மதிப்பெண் (தகுதி மட்டும்)"),
  },
  {
    title: bi("Main Exam — Group IIA", "முதன்மைத் தேர்வு — குரூப் IIA"),
    unit: "marks",
    rows: [[bi("Paper 1 (CBT)", "தாள் 1 (கணினி வழி)"), "300"]],
    note: bi("Plus Tamil Eligibility Test — 100 marks (qualifying)", "மேலும் தமிழ் தகுதித் தேர்வு — 100 மதிப்பெண் (தகுதி மட்டும்)"),
  },
];
const group2Age = [bi("OC: 18 to 32 years", "OC: 18 முதல் 32 வயது"), bi("Others: 18 years minimum, no upper age limit", "மற்றவர்கள்: குறைந்தது 18 வயது, உச்ச வயது வரம்பு இல்லை")];

const group2: ExamDetail = {
  id: "tnpsc-group-2",
  name: bi("Group II / IIA Services", "குரூப் II / IIA பணிகள்"),
  posts: [
    bi("Sub Registrar", "சார் பதிவாளர்"),
    bi("Assistant Inspector of Labour", "தொழிலாளர் உதவி ஆய்வாளர்"),
    bi("Municipal Commissioner", "நகராட்சி ஆணையர்"),
    bi("Local Fund Auditor", "உள்ளாட்சி நிதித் தணிக்கையாளர்"),
    bi("Revenue Inspector", "வருவாய் ஆய்வாளர்"),
    bi("Junior Employment Officer", "இளநிலை வேலைவாய்ப்பு அலுவலர்"),
  ],
  qualification: anyDegree,
  age: group2Age,
  papers: [group2Prelims, ...group2Mains],
};

const eoGrade3: ExamDetail = {
  id: "tnpsc-eo-3",
  name: bi("Executive Officer Grade III / Group VII-A", "செயல் அலுவலர் நிலை III / குரூப் VII-A"),
  posts: [
    bi(
      "Executive Officer — Tamil Nadu Hindu Religious & Charitable Endowments Subordinate Service",
      "செயல் அலுவலர் — தமிழ்நாடு இந்து சமய அறநிலையத் துறை சார்நிலைப் பணி",
    ),
  ],
  qualification: bi("Degree in Arts, Science or Commerce", "கலை, அறிவியல் அல்லது வணிகவியலில் பட்டம்"),
  age: [bi("OC: 25 to 37 years", "OC: 25 முதல் 37 வயது"), bi("Others: 25 years minimum, no upper age limit", "மற்றவர்கள்: குறைந்தது 25 வயது, உச்ச வயது வரம்பு இல்லை")],
  papers: [
    tnpscObjective(P.paper1),
    { title: P.paper2, unit: "questions", rows: [[bi("Hinduism — Saivism & Vaishnavism", "இந்துமதம் — சைவம் & வைணவம்"), "100"]] },
  ],
};

const group3a: ExamDetail = {
  id: "tnpsc-group-3a",
  name: bi("Group III-A Services", "குரூப் III-A பணிகள்"),
  posts: [bi("Junior Inspector of Co-operative Societies", "கூட்டுறவுச் சங்கங்களின் இளநிலை ஆய்வாளர்"), bi("Store-Keeper", "பண்டகக் காப்பாளர்")],
  qualification: bi("10th / 12th Standard", "10ஆம் / 12ஆம் வகுப்பு"),
  age: [
    bi("OC: 18 to 32 years", "OC: 18 முதல் 32 வயது"),
    bi("BC / MBC: 18 to 34 years", "BC / MBC: 18 முதல் 34 வயது"),
    bi("SC / ST: 18 to 37 years", "SC / ST: 18 முதல் 37 வயது"),
    noLimitIf12th,
  ],
  papers: [tnpscObjective(P.paper1)],
};

const group4: ExamDetail = {
  id: "tnpsc-group-4",
  name: bi("Group IV Services (incl. VAO)", "குரூப் IV பணிகள் (VAO உட்பட)"),
  posts: [
    bi("Village Administrative Officer (VAO)", "கிராம நிர்வாக அலுவலர் (VAO)"),
    bi("Junior Assistant", "இளநிலை உதவியாளர்"),
    bi("Bill Collector", "வரி வசூலிப்பாளர்"),
    bi("Junior Assistant — TN Housing Board", "இளநிலை உதவியாளர் — தமிழ்நாடு வீட்டு வசதி வாரியம்"),
    bi("Typist", "தட்டச்சர்"),
    bi("Steno-Typist", "சுருக்கெழுத்துத் தட்டச்சர்"),
  ],
  qualification: bi("10th Standard (SSLC)", "10ஆம் வகுப்பு (SSLC)"),
  age: [
    bi("OC: 18 to 32 years", "OC: 18 முதல் 32 வயது"),
    bi("BC / MBC: 18 to 42 years", "BC / MBC: 18 முதல் 42 வயது"),
    bi("SC / ST: 18 to 37 years", "SC / ST: 18 முதல் 37 வயது"),
    noLimitIf12th,
  ],
  papers: [tnpscObjective(P.paper1)],
};

const engineering: ExamDetail = {
  id: "tnpsc-engineering",
  name: bi("Combined Engineering Services", "ஒருங்கிணைந்த பொறியியல் பணிகள்"),
  posts: [
    bi("Assistant Engineer (Civil)", "உதவிப் பொறியாளர் (சிவில்)"),
    bi("Assistant Engineer (Highways)", "உதவிப் பொறியாளர் (நெடுஞ்சாலை)"),
    bi("Assistant Engineer (Agriculture)", "உதவிப் பொறியாளர் (வேளாண்மை)"),
    bi("Assistant Engineer (Electrical)", "உதவிப் பொறியாளர் (மின்)"),
    bi("Assistant Engineer (Mechanical)", "உதவிப் பொறியாளர் (இயந்திரவியல்)"),
  ],
  qualification: bi("Degree in Engineering", "பொறியியலில் பட்டம்"),
  age: [
    bi("OC: 21 to 32 years", "OC: 21 முதல் 32 வயது"),
    bi("BC / MBC / SC / ST: 21 years minimum, no upper age limit", "BC / MBC / SC / ST: குறைந்தது 21 வயது, உச்ச வயது வரம்பு இல்லை"),
  ],
  papers: [{ title: P.paper1, unit: "questions", rows: [[S.subject, "200"]] }, tnpscObjective(P.paper2)],
};

const jailor: ExamDetail = {
  id: "tnpsc-jailor",
  name: bi("Jailor / Assistant Jailor", "சிறை அலுவலர் / உதவி சிறை அலுவலர்"),
  posts: [bi("Jailor / Assistant Jailor (Men)", "சிறை அலுவலர் / உதவி சிறை அலுவலர் (ஆண்)"), bi("Jailor / Assistant Jailor (Women)", "சிறை அலுவலர் / உதவி சிறை அலுவலர் (பெண்)")],
  qualification: anyDegree3,
  age: [
    bi("OC: 18 to 32 years", "OC: 18 முதல் 32 வயது"),
    bi("BC / MBC / SC / ST: 18 years minimum, no upper age limit", "BC / MBC / SC / ST: குறைந்தது 18 வயது, உச்ச வயது வரம்பு இல்லை"),
  ],
  papers: [{ title: P.paper1, unit: "questions", rows: [[S.subject, "200"]] }, tnpscObjective(P.paper2)],
  notes: [bi("A physical fitness certificate is compulsory for this exam.", "இத்தேர்வுக்கு உடல் தகுதிச் சான்றிதழ் கட்டாயம்.")],
};

const departmental: ExamDetail = {
  id: "tnpsc-department",
  name: bi("Departmental Exams", "துறைத் தேர்வுகள்"),
  qualification: anyDegree3,
  age: [bi("Age limit changes depending on the exam", "வயது வரம்பு தேர்வைப் பொறுத்து மாறும்")],
  papers: [tnpscObjective(P.paper2)],
};

export const tnpscExams: ExamDetail[] = [group1, group2, eoGrade3, group3a, group4, engineering, jailor, departmental];

// ---------------------------------------------------------------- SSC

const ssc4x = (title: Bi, qm: string): ExamPaper => ({
  title,
  unit: "qm",
  rows: [
    [S.reasoning, qm],
    [S.ga, qm],
    [S.quant, qm],
    [S.english, qm],
  ],
});

const sscGd: ExamDetail = {
  id: "ssc-gd",
  name: bi("SSC GD Constable", "SSC GD கான்ஸ்டபிள்"),
  posts: [
    bi("Constable — Border Security Force (BSF)", "கான்ஸ்டபிள் — எல்லைப் பாதுகாப்புப் படை (BSF)"),
    bi("Constable — Central Reserve Police Force (CRPF)", "கான்ஸ்டபிள் — மத்திய ரிசர்வ் காவல் படை (CRPF)"),
    bi("Constable — Indo-Tibetan Border Police (ITBP)", "கான்ஸ்டபிள் — இந்தோ-திபெத் எல்லைக் காவல் படை (ITBP)"),
  ],
  qualification: bi("10th pass", "10ஆம் வகுப்பு தேர்ச்சி"),
  age: [
    bi("18 to 23 years", "18 முதல் 23 வயது"),
    bi("Age relaxation: OBC (NCL) 3 years, SC / ST 5 years", "வயது தளர்வு: OBC (NCL) 3 ஆண்டுகள், SC / ST 5 ஆண்டுகள்"),
  ],
  papers: [ssc4x(P.paper1, "20 / 40")],
  notes: [bi("Negative mark: 0.50 per wrong answer", "தவறான விடைக்கு 0.50 மதிப்பெண் கழிக்கப்படும்")],
};

export const sscExams: ExamDetail[] = [
  {
    id: "ssc-cgl",
    name: bi("SSC CGL — Combined Graduate Level", "SSC CGL — ஒருங்கிணைந்த பட்டதாரி நிலை"),
    papers: [
      ssc4x(P.tier1, "25 / 50"),
      {
        title: P.tier2,
        unit: "qm",
        rows: [
          [S.quant, "30 / 90"],
          [S.reasoning, "30 / 90"],
          [S.ga, "25 / 75"],
          [S.english, "45 / 135"],
          [S.computer, "20 / 30"],
        ],
      },
    ],
    notes: [
      bi("Negative mark: 0.50 in Tier 1 and 1 in Tier 2", "தவறான விடைக்கு: நிலை 1-ல் 0.50, நிலை 2-ல் 1 மதிப்பெண் கழிக்கப்படும்"),
      bi("Typing test — 15 minutes", "தட்டச்சுத் தேர்வு — 15 நிமிடம்"),
    ],
  },
  {
    id: "ssc-chsl",
    name: bi("SSC CHSL — Combined Higher Secondary Level", "SSC CHSL — ஒருங்கிணைந்த மேல்நிலை"),
    papers: [
      {
        title: P.tier1,
        unit: "qm",
        rows: [
          [S.quant, "30 / 90"],
          [S.reasoning, "30 / 90"],
          [S.ga, "20 / 60"],
          [S.english, "40 / 120"],
          [S.computer, "15 / 45"],
        ],
      },
    ],
    notes: [
      bi("Tier 2: Typing test — 15 minutes", "நிலை 2: தட்டச்சுத் தேர்வு — 15 நிமிடம்"),
      bi("Negative mark: 0.50 in Tier 1 and 1 in Tier 2", "தவறான விடைக்கு: நிலை 1-ல் 0.50, நிலை 2-ல் 1 மதிப்பெண் கழிக்கப்படும்"),
    ],
  },
  {
    id: "ssc-mts",
    name: bi("SSC MTS — Multi Tasking Staff", "SSC MTS — பல்பணி ஊழியர்"),
    papers: [
      {
        title: P.tier1,
        unit: "qm",
        rows: [
          [S.quant, "20 / 60"],
          [S.reasoning, "20 / 60"],
          [S.ga, "25 / 75"],
          [S.english, "25 / 75"],
        ],
      },
    ],
    notes: [bi("Negative mark: 1 for Aptitude and Reasoning", "திறனறிவு மற்றும் காரணவியலில் தவறான விடைக்கு 1 மதிப்பெண் கழிக்கப்படும்")],
  },
  {
    id: "ssc-steno",
    name: bi("SSC Stenographer", "SSC சுருக்கெழுத்தர்"),
    papers: [
      {
        title: P.paper1,
        unit: "questions",
        rows: [
          [S.reasoning, "50"],
          [S.ga, "50"],
          [bi("English Language & Comprehension", "ஆங்கில மொழி & புரிதல்"), "100"],
        ],
      },
    ],
    notes: [bi("Negative mark: 0.25 per wrong answer", "தவறான விடைக்கு 0.25 மதிப்பெண் கழிக்கப்படும்")],
  },
  {
    id: "ssc-cpo",
    name: bi("SSC CPO", "SSC CPO"),
    papers: [
      { title: P.tier1, unit: "questions", rows: [[S.reasoning, "50"], [S.ga, "50"], [S.quant, "50"], [S.english, "50"]] },
      { title: P.tier2, unit: "questions", rows: [[bi("English Language & Comprehension", "ஆங்கில மொழி & புரிதல்"), "200"]] },
    ],
    notes: [bi("Tier 2: Physical test", "நிலை 2: உடற்தகுதித் தேர்வு")],
  },
  sscGd,
];

// ---------------------------------------------------------------- RRB

export const rrbExams: ExamDetail[] = [
  {
    id: "rrb-ntpc",
    name: bi("RRB NTPC — Non-Technical Popular Categories", "RRB NTPC — தொழில்நுட்பம் சாரா பணிகள்"),
    papers: [
      { title: P.cbt1, unit: "marks", rows: [[S.science, "40"], [S.maths, "30"], [S.reasoning, "30"]] },
      { title: P.cbt2, unit: "marks", rows: [[S.science, "50"], [S.maths, "35"], [S.reasoning, "35"]] },
    ],
  },
  {
    id: "rrb-group-d",
    name: bi("RRB Group D", "RRB குரூப் D"),
    papers: [{ title: P.cbt, unit: "marks", rows: [[S.science, "25"], [S.maths, "25"], [S.reasoning, "30"], [S.gaCa, "20"]] }],
  },
];

// ---------------------------------------------------------------- TET

export const tetExams: ExamDetail[] = [
  {
    id: "tet-paper-1",
    name: bi("TN TET Paper I", "TN TET தாள் I"),
    papers: [
      {
        title: P.paper1,
        unit: "marks",
        rows: [
          [bi("Child Development & Pedagogy", "குழந்தை மேம்பாடு & கற்பித்தல் முறை"), "30"],
          [S.tamil, "30"],
          [S.english, "30"],
          [S.maths, "30"],
          [bi("Environmental Studies", "சுற்றுச்சூழல் கல்வி"), "30"],
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------- TNUSRB / Uniform services

const usrbAge = [
  bi("OC: 20 to 28 years", "OC: 20 முதல் 28 வயது"),
  bi("BC / MBC: 20 to 32 years", "BC / MBC: 20 முதல் 32 வயது"),
  bi("SC / ST: 20 to 35 years", "SC / ST: 20 முதல் 35 வயது"),
  bi("Departmental quota: 20 to 47 years", "துறை ஒதுக்கீடு: 20 முதல் 47 வயது"),
];
const usrbTamil: ExamPaper = { title: P.paper1, unit: "marks", rows: [[S.tamilElig, "100"]] };
const usrbSelection = bi("Paper 2 & Selection Marks", "தாள் 2 & தேர்வு மதிப்பெண்கள்");

export const policeExams: ExamDetail[] = [
  {
    id: "tnusrb-si",
    name: bi("TNUSRB Sub-Inspector of Police", "TNUSRB காவல் உதவி ஆய்வாளர்"),
    posts: [
      bi("Sub-Inspector of Police (Taluk)", "காவல் உதவி ஆய்வாளர் (தாலுகா)"),
      bi("Sub-Inspector of Police (Armed Reserve)", "காவல் உதவி ஆய்வாளர் (ஆயுதப்படை)"),
      bi("Sub-Inspector of Police (TSP)", "காவல் உதவி ஆய்வாளர் (TSP)"),
    ],
    qualification: anyDegree,
    age: usrbAge,
    papers: [usrbTamil, { title: usrbSelection, unit: "marks", rows: [[S.gs, "40"], [S.apt, "30"], [S.pet, "15"], [S.viva, "10"], [S.special, "5"]] }],
    notes: [
      bi(
        "Height: Men 170 cm (3 cm relaxation for reserved categories), Women 159 cm (2 cm relaxation for reserved categories)",
        "உயரம்: ஆண் 170 செ.மீ (இட ஒதுக்கீட்டுப் பிரிவினருக்கு 3 செ.மீ தளர்வு), பெண் 159 செ.மீ (இட ஒதுக்கீட்டுப் பிரிவினருக்கு 2 செ.மீ தளர்வு)",
      ),
    ],
  },
  {
    id: "tnusrb-fingerprint",
    name: bi("TNUSRB Finger Print Sub-Inspector", "TNUSRB விரல்ரேகை உதவி ஆய்வாளர்"),
    qualification: bi("Any degree in Science", "அறிவியலில் ஏதேனும் ஒரு பட்டம்"),
    age: usrbAge,
    papers: [usrbTamil, { title: usrbSelection, unit: "marks", rows: [[S.gs, "55"], [S.apt, "30"], [S.viva, "10"], [S.special, "5"]] }],
  },
  {
    id: "tnusrb-technical",
    name: bi("TNUSRB Technical Sub-Inspector", "TNUSRB தொழில்நுட்ப உதவி ஆய்வாளர்"),
    qualification: bi("Diploma or Engineering in ECE", "ECE-ல் டிப்ளமோ அல்லது பொறியியல்"),
    age: usrbAge,
    papers: [
      usrbTamil,
      {
        title: usrbSelection,
        unit: "marks",
        rows: [
          [bi("Technical", "தொழில்நுட்பம்"), "50"],
          [S.gs, "30"],
          [S.viva, "10"],
          [S.special, "5"],
          [bi("Additional Educational Qualification", "கூடுதல் கல்வித் தகுதி"), "5"],
        ],
      },
    ],
    notes: [
      bi("Minimum height (Men): 163 cm; SC / ST 160 cm", "குறைந்தபட்ச உயரம் (ஆண்): 163 செ.மீ; SC / ST 160 செ.மீ"),
      bi("Minimum height (Women): 154 cm; SC / ST 152 cm", "குறைந்தபட்ச உயரம் (பெண்): 154 செ.மீ; SC / ST 152 செ.மீ"),
    ],
  },
  {
    ...group1,
    id: "police-group-1",
    name: bi("TNPSC Group I — DSP", "TNPSC குரூப் I — DSP"),
    posts: [bi("Deputy Superintendent of Police (DSP)", "காவல் துணைக் கண்காணிப்பாளர் (DSP)")],
    qualification: anyDegree3,
  },
  {
    id: "police-group-2",
    name: bi("TNPSC Group II — Special Branch", "TNPSC குரூப் II — சிறப்புப் பிரிவு"),
    posts: [
      bi("Special Assistant (Anti-Corruption)", "சிறப்பு உதவியாளர் (ஊழல் தடுப்பு)"),
      bi("Special Branch Assistant (Intelligence)", "சிறப்புப் பிரிவு உதவியாளர் (உளவுத்துறை)"),
      bi("Special Branch Assistant (Vigilance)", "சிறப்புப் பிரிவு உதவியாளர் (கண்காணிப்பு)"),
    ],
    qualification: anyDegree3,
    age: group2Age,
    papers: [tnpscObjective(P.prelims), group2Mains[0]],
  },
  { ...sscGd, id: "police-ssc-gd" },
  { ...jailor, id: "police-jailor", name: bi("TNPSC Jailor / Assistant Jailor", "TNPSC சிறை அலுவலர் / உதவி சிறை அலுவலர்") },
];

/** Adds up a paper's rows. Returns "" when values are not numeric. */
export function paperTotal(paper: ExamPaper): string {
  let q = 0;
  let m = 0;
  for (const [, v] of paper.rows) {
    const parts = v.split("/").map((s) => Number(s.trim()));
    if (parts.some(Number.isNaN)) return "";
    q += parts[0];
    m += parts[1] ?? 0;
  }
  return paper.unit === "qm" ? `${q} / ${m}` : String(q);
}
