/**
 * In-app help: one entry per portal page (shown as "How this page works" at the top of the page)
 * and the full Guide pages (/admin/guide, /student/guide). Edit the text here — no other file needed.
 * Keys are routes; [id] matches any number.
 */

export type HelpLink = { href: string; label: string; why: string };
export type HelpEntry = {
  title: string;
  /** One line: what this page is for. */
  purpose: string;
  /** What you can do here. */
  can: string[];
  /** How this page connects to the others. */
  links?: HelpLink[];
  tip?: string;
};

export const adminFlow = [
  { step: "Website → Call-backs", text: "Visitors fill the form on the website. Call them, write what you discussed, then create their student account." },
  { step: "Syllabus", text: "Build each course once: Subject → Unit → Chapter. Everything else is added under a chapter." },
  { step: "Study plan", text: "Quick fill makes the batch timetable from the syllabus. Students see “this week” on their home page." },
  { step: "Classes · PDFs · Questions", text: "Every week: hold the live class, upload the recording and notes, add questions to the bank — all under that week's chapter." },
  { step: "Tests", text: "Chapter test after each chapter, subject test after each subject, full mock every 2–3 weeks, previous year papers anytime." },
  { step: "Students · Doubts · Fees", text: "Watch who is falling behind, answer doubts, record fee payments and send reminders." },
];

export const studentFlow = [
  { step: "Home", text: "Shows your next lesson, this week's plan, live classes, new tests and notices." },
  { step: "Learn", text: "Subject → Unit → Chapter. Open a chapter and follow the steps: watch classes → read notes → take the chapter test → practise." },
  { step: "Tests", text: "Chapter tests, subject tests, full mocks and previous year papers. Every result shows your rank and the correct answers." },
  { step: "Revision", text: "Every wrong answer is saved here automatically. Practise them until they are right." },
  { step: "Progress", text: "How much of each subject is done, your score trend and your weak chapters." },
];

export const help: Record<string, HelpEntry> = {
  /* ---------------- admin ---------------- */
  "/admin": {
    title: "Dashboard",
    purpose: "A quick look at the whole academy today.",
    can: ["See student, lead and fee numbers at a glance", "See the latest test results and website requests", "Jump to common jobs with Quick actions"],
    links: [
      { href: "/admin/leads", label: "Call-backs", why: "new website requests that need a call" },
      { href: "/admin/fees", label: "Fees", why: "who has to pay" },
      { href: "/admin/guide", label: "Guide", why: "how all the pages work together" },
    ],
  },
  "/admin/leads": {
    title: "Call-backs",
    purpose: "Everyone who filled the call-back or enrollment form on the website.",
    can: [
      "Call the person (tap the number) and write a call note — what you discussed",
      "Set the status (contacted, demo done, joined, not interested…) and a “call again on” date; due follow-ups come to the top",
      "Create the student account in one click when they join, then send the login on WhatsApp",
    ],
    links: [{ href: "/admin/students", label: "Students", why: "the account you create appears here" }],
    tip: "Write a short note after every call — next time you call, you will know what was said.",
  },
  "/admin/students": {
    title: "Students",
    purpose: "All student accounts.",
    can: [
      "Add a student by hand (the username and password are made for you)",
      "Search and filter: active, fee pending, overdue; export the list as CSV",
      "Open a student to see everything about them",
    ],
    links: [
      { href: "/admin/leads", label: "Call-backs", why: "accounts are usually created from here" },
      { href: "/admin/fees", label: "Fees", why: "payments are recorded on the student's page" },
    ],
  },
  "/admin/students/[id]": {
    title: "Student profile",
    purpose: "Everything about one student.",
    can: [
      "See their tests, scores, weak chapters, study days and live-class attendance",
      "Record a fee payment and print the receipt",
      "Reset password, reset device (new phone), allow an extra device, or deactivate",
      "Edit details and keep a private note (students never see it)",
    ],
    links: [{ href: "/admin/fees", label: "Fees", why: "all dues and payments together" }],
    tip: "Student logs in on a new phone and it says “device not allowed”? Click Reset device.",
  },
  "/admin/topics": {
    title: "Syllabus",
    purpose: "The structure of each course: Subject → Unit → Chapter. This is the base of everything.",
    can: [
      "Add subjects, units under a subject, chapters under a unit",
      "Reorder with ↑ ↓, rename, move a chapter to another unit",
      "Delete — if something is inside, it shows what will go and asks you to type DELETE",
      "Current affairs: pick a month and it is filed under Current Affairs → year → month",
    ],
    links: [
      { href: "/admin/videos", label: "Classes", why: "recordings are added under a chapter" },
      { href: "/admin/materials", label: "PDFs", why: "notes are added under a chapter" },
      { href: "/admin/questions", label: "Question bank", why: "questions belong to a chapter" },
      { href: "/admin/tests", label: "Tests", why: "chapter and subject tests use this tree" },
      { href: "/admin/plan", label: "Study plan", why: "Quick fill uses the chapter order from here" },
    ],
    tip: "Students see the chapters in exactly this order on their Learn page.",
  },
  "/admin/plan": {
    title: "Study plan",
    purpose: "The batch timetable — which chapter is taught on which dates.",
    can: [
      "Quick fill: give the start date and days per chapter; every chapter is scheduled in syllabus order (Sundays skipped)",
      "Add a row by hand: revision week, mock test day, holiday…",
      "Remove a row, or Clear all and fill again",
    ],
    links: [
      { href: "/admin/topics", label: "Syllabus", why: "the order of chapters comes from here" },
      { href: "/student", label: "Student home", why: "students see “This week” from this plan" },
    ],
    tip: "It only shows the timetable — it does not add or hide any classes or tests.",
  },
  "/admin/videos": {
    title: "Classes",
    purpose: "Live classes and recorded classes.",
    can: [
      "Schedule a live class: paste the Meet / Zoom / YouTube Live link and time; students get a Join button",
      "See how many students joined each live class",
      "Add the recording under a chapter: upload the video file to Bunny Stream (or paste an unlisted YouTube link); tick other courses for a common class",
      "See each Bunny video's status — Processing → Ready",
    ],
    links: [
      { href: "/admin/topics", label: "Syllabus", why: "pick the chapter the recording belongs to" },
      { href: "/admin/doubts", label: "Doubts", why: "students ask doubts from a recording" },
    ],
    tip: "The recording is step ① of the chapter lesson students follow.",
  },
  "/admin/materials": {
    title: "PDFs",
    purpose: "Notes and study material.",
    can: ["Upload a PDF (up to 25 MB) under a chapter", "Delete a PDF"],
    links: [{ href: "/admin/topics", label: "Syllabus", why: "pick the chapter the PDF belongs to" }],
    tip: "Students can only read it inside the app, with their name watermarked — no download button. This is step ② of the chapter lesson.",
  },
  "/admin/questions": {
    title: "Question bank",
    purpose: "All MCQs, in English and Tamil. Tests are made from these.",
    can: [
      "Add one question, or many at once with a CSV file",
      "Search by text or #number; filter by chapter and difficulty",
      "Edit a question — old results are fixed automatically if the answer changes",
    ],
    links: [
      { href: "/admin/tests", label: "Tests", why: "tests pick questions from this bank" },
      { href: "/admin/topics", label: "Syllabus", why: "every question belongs to a chapter" },
    ],
    tip: "Students also practise straight from the bank (chapter practice, step ④). More questions = better practice.",
  },
  "/admin/tests": {
    title: "Tests",
    purpose: "Create and manage tests.",
    can: [
      "Choose the type: Chapter test, Subject test, Full mock or Previous year paper",
      "Questions are picked at random from the bank (by difficulty); set marks, negative marks, timer, open/close dates and max attempts",
      "Publish when ready — only published tests are visible to students",
    ],
    links: [
      { href: "/admin/questions", label: "Question bank", why: "add questions first, then make the test" },
      { href: "/admin/topics", label: "Syllabus", why: "chapter/subject tests are tied to it" },
    ],
    tip: "A chapter test becomes step ③ of that chapter's lesson. Subject tests show on the subject page.",
  },
  "/admin/tests/[id]": {
    title: "Test details",
    purpose: "One test: its questions and its results.",
    can: [
      "Edit settings, publish / unpublish, duplicate",
      "Add or remove questions by hand, shuffle",
      "See the rank list, score spread and which questions most students got wrong; export results as CSV",
    ],
    links: [{ href: "/admin/students", label: "Students", why: "open a student to see all their tests" }],
  },
  "/admin/doubts": {
    title: "Doubts",
    purpose: "Questions students asked about a class or topic.",
    can: ["See open and answered doubts", "Reply — the student sees it on their Doubts page and home page", "Delete spam"],
    links: [{ href: "/admin/videos", label: "Classes", why: "most doubts come from a recording" }],
  },
  "/admin/fees": {
    title: "Fees",
    purpose: "Money collected and money pending.",
    can: [
      "See this month's collection and recent payments",
      "Pending dues list, overdue first, with a WhatsApp reminder button",
      "Print or reprint receipts",
    ],
    links: [{ href: "/admin/students", label: "Students", why: "record a new payment on the student's page" }],
  },
  "/admin/notices": {
    title: "Notices",
    purpose: "Announcements for students.",
    can: ["Post to one or more courses", "Pin important ones so they stay on top", "Delete old notices"],
    links: [{ href: "/student", label: "Student home", why: "pinned notices show on the home page" }],
  },
  "/admin/guide": {
    title: "Guide",
    purpose: "How the whole portal works, page by page.",
    can: ["Read the flow from top to bottom once", "Open any page from here"],
  },

  /* ---------------- student ---------------- */
  "/student": {
    title: "Home",
    purpose: "Your day at a glance.",
    can: [
      "Continue your next lesson",
      "See this week's study plan, today's live class and new tests",
      "See notices, doubt replies and fee reminders",
    ],
    links: [
      { href: "/student/learn", label: "Learn", why: "all subjects and chapters" },
      { href: "/student/guide", label: "Help & guide", why: "how the app works" },
    ],
  },
  "/student/learn": {
    title: "Learn",
    purpose: "Your full syllabus: Subject → Unit → Chapter, with how much is done.",
    can: ["Pick a subject to see its units and chapters", "Continue where you stopped"],
    links: [
      { href: "/student/plan", label: "Study plan", why: "which chapter your class is on this week" },
      { href: "/student/progress", label: "Progress", why: "your scores and weak chapters" },
    ],
  },
  "/student/learn/subject/[id]": {
    title: "Subject",
    purpose: "All chapters of this subject, unit by unit.",
    can: ["Open a chapter to study it", "Green tick = chapter finished", "Take the subject test after the chapters"],
  },
  "/student/learn/chapter/[id]": {
    title: "Chapter lesson",
    purpose: "Study one chapter step by step.",
    can: [
      "① Watch the classes and tap “Mark as completed”",
      "② Read the notes (PDF)",
      "③ Take the chapter test",
      "④ Practise extra questions as many times as you like",
      "Go to the next chapter when all ticks are green",
    ],
    tip: "Your mistakes are saved to Revision automatically.",
  },
  "/student/plan": {
    title: "Study plan",
    purpose: "Your batch timetable — which chapter your class is on.",
    can: ["Now = this week's chapter; Next = coming up; Done = past weeks", "Tap a chapter to study it"],
    tip: "Behind? Finish the “Now” chapter first, then catch up on older ones.",
  },
  "/student/current-affairs": {
    title: "Current affairs",
    purpose: "Monthly news digest with notes and a quiz.",
    can: ["Open a month to read the notes and take its quiz"],
  },
  "/student/tests": {
    title: "Tests",
    purpose: "All your tests in one place.",
    can: [
      "Full mocks, previous year papers, subject tests, chapter tests and current-affairs quizzes",
      "Quick practice: make your own quiz from any chapter, your mistakes or saved questions",
    ],
    links: [{ href: "/student/revision", label: "Revision", why: "your wrong answers" }],
  },
  "/student/tests/[id]": {
    title: "Test instructions",
    purpose: "Read the rules before you start.",
    can: ["Check questions, marks, negative marks and time", "Start or resume the test"],
  },
  "/student/tests/result/[id]": {
    title: "Result",
    purpose: "How you did.",
    can: ["Score, rank and percentile", "Review every answer with the explanation", "Save questions and practise your mistakes"],
    links: [{ href: "/student/revision", label: "Revision", why: "wrong answers are saved here" }],
  },
  "/student/revision": {
    title: "Revision",
    purpose: "Your wrong answers and saved questions.",
    can: ["Read them again with explanations", "Practise them as a quiz until you get them right"],
  },
  "/student/videos": {
    title: "All classes",
    purpose: "Today's live class and every recorded class.",
    can: ["Join the live class (button opens 10 minutes before)", "Watch any recording"],
    links: [{ href: "/student/learn", label: "Learn", why: "the same classes, chapter by chapter" }],
  },
  "/student/videos/[id]": {
    title: "Class",
    purpose: "Watch one recorded class.",
    can: ["Mark it as completed", "Write your own notes (saved automatically)", "Ask a doubt about this class"],
  },
  "/student/materials": {
    title: "PDFs",
    purpose: "All notes and study material.",
    can: ["Open any PDF to read it"],
    links: [{ href: "/student/learn", label: "Learn", why: "the same notes, chapter by chapter" }],
  },
  "/student/materials/[id]": {
    title: "PDF",
    purpose: "Read the notes.",
    can: ["Scroll and zoom", "Opening it ticks “Read notes” in the chapter lesson"],
  },
  "/student/doubts": {
    title: "Doubts",
    purpose: "Ask your teacher anything.",
    can: ["Write a new doubt", "See replies from your teacher"],
  },
  "/student/progress": {
    title: "Progress",
    purpose: "How you are doing.",
    can: ["Syllabus % per subject", "Score trend of your recent tests", "Strong and weak chapters", "Full test history"],
    links: [{ href: "/student/revision", label: "Revision", why: "fix your weak chapters" }],
  },
  "/student/notices": {
    title: "Notices",
    purpose: "Announcements from the academy.",
    can: ["Pinned notices are important — read them first"],
  },
  "/student/profile": {
    title: "Profile",
    purpose: "Your details, fees and login.",
    can: ["See fees paid, dues and receipts", "Change your password", "Contact the academy"],
  },
  "/student/guide": {
    title: "Help & guide",
    purpose: "How to use the app.",
    can: ["Read the flow once", "Open any page from here"],
  },
};

const patterns = Object.keys(help).map((key) => ({
  key,
  re: new RegExp(`^${key.replace(/\[id\]/g, "\\d+")}$`),
}));

export function helpFor(pathname: string): HelpEntry | null {
  const hit = patterns.find((p) => p.re.test(pathname));
  return hit ? help[hit.key] : null;
}

/** Guide page order: the nav pages of a portal, in the order they are listed. */
export const guidePages = (prefix: "/admin" | "/student") =>
  Object.entries(help).filter(([k]) => k.startsWith(prefix) && !k.includes("[id]") && !k.endsWith("/guide"));
