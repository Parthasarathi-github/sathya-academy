# Sathya Academy — Website & Portal

Public website for the coaching centre (English + Tamil) with call-back and enrollment forms, plus a login-only
**student portal** (`/student`) and **admin portal** (`/admin`) that work on both mobile and laptop.
Built with Next.js 16, Tailwind CSS 4, Prisma 7 + SQLite. No third-party services.

## Run locally

```powershell
npm install                 # also runs "prisma generate"
copy .env.example .env      # DATABASE_URL="file:./dev.db"
npx prisma migrate deploy   # creates the SQLite database
npm run create-admin -- admin "Your Name"   # prints a one-time password
npm run dev                 # http://localhost:3000  (redirects to /en or /ta)
```

Log in at `/login`. Everyone must set their own password on first login.

| Command | Purpose |
|---|---|
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run create-admin -- <username> "<Name>"` | Create an admin, or reset an admin's password |
| `npm run db:studio` | Browse the raw database tables |

> This project uses the public npm registry (`.npmrc`), because the corporate registry blocks some packages.

## Where things are

| Path | What |
|---|---|
| `src/content/site.ts` | **All centre content**: name, contact, courses, syllabus, faculty, results, testimonials |
| `src/content/policies.ts` | Privacy / Terms / Refund policies |
| `src/lib/dictionary.ts` | UI text (buttons, labels) in English and Tamil |
| `src/app/[lang]/...` | Pages: home, about, courses, courses/[slug], question-papers, question-papers/[exam], results, contact, enroll, policies/[slug]. Question-paper pages list every exam from `exams.ts` (via `src/content/papers.ts`); papers, tests and notes are locked — clicking shows an "Enroll to unlock" popup (real files live in the student portal) |
| `src/app/actions.ts` | Form handling + validation (saves to SQLite) |
| `src/app/(portal)/...` | Login, change-password, `student/*` and `admin/*` pages |
| `src/app/portal-actions.ts` | Login/logout, password change, admin student management |
| `src/lib/auth.ts`, `src/lib/password.ts` | Sessions (cookie + DB) and scrypt password hashing |
| `src/proxy.ts` | Redirects `/` to `/en` or `/ta`; sends signed-out portal visitors to `/login` |
| `prisma/schema.prisma` | Database tables (`Enquiry`, `Enrollment`, `User`, `Session`, `Device`, plus course content: `Subject` → `Unit` → `Topic` (= chapter), `StudyPlanItem`, `MaterialView`, `Video`, `LiveClass`, `Material`, `Question`, `Test`, `Attempt`, `Announcement`…) |

## Portal flow

1. A visitor fills the call-back / enroll form on the website.
2. Admin sees it under **Call-backs**, calls the student and logs a **call note** (what was discussed, new status, optional "call again on" date — due follow-ups show at the top), then clicks **Create account**.
3. The admin shares the generated username/password (copy or WhatsApp button).
4. The student logs in, sets a new password and lands on the student portal.

Students can be logged in on **one device at a time**; a new login signs out the old device.
Each student account is also **locked to its registered device(s)** (default 1). The first login registers that browser; logins from any other device are refused. For a new phone, the admin clicks **Reset device** (Admin → Students); **Allow +1 device** permits an extra device (max 5). Clearing browser data also needs a reset.
Admins can reset a student's password or deactivate the account.

## Course content (admin → student)

Everything is per course: pick the course tab at the top of each admin page.

| Admin page | What it does | Student sees |
|---|---|---|
| **Syllabus** | Build the tree **Subject → Unit → Chapter** (e.g. History → Modern India → Freedom struggle); reorder, rename, move chapters between units. **Delete** works on any subject/unit/chapter: if it has content you see what will go (classes, PDF files, questions, tests + their results, plan rows) and must type DELETE; questions also used by another test (e.g. a full mock) are kept, unassigned. **Current affairs**: add a month and it files itself under Current Affairs → year → "Month YYYY" | **Learn**: subjects with % done → units → chapters; each chapter is a step-by-step lesson (watch classes → read notes → take chapter test → practise) with a tick for every step and prev/next chapter. **Current affairs** page lists months newest first |
| **Study plan** | Batch timetable: "Quick fill" schedules every chapter in syllabus order (N days each, Sundays skipped), or add rows by hand (revision week, mock day…) | "This week" on the home page and the full plan (now / next / done) |
| **Classes** | Schedule a live class (Meet/Zoom/YouTube Live link); add each recording under a chapter by **uploading the video to Bunny Stream** (or an unlisted YouTube link) and see Processing → Ready; see how many joined each live class | **Join** button from 10 min before start until 3 h after (attendance recorded); recorded classes with watermark, "Mark as completed", private **notes** (autosave) and "Ask a doubt" |
| **PDFs** | Upload PDFs (max 25 MB) under a chapter | View-only reader (no download/print button), watermarked |
| **Question bank** | Add bilingual MCQs one by one or bulk CSV; search by text/#id, filter by chapter/difficulty, **edit in place** (fixes old results too) | — |
| **Notices** | Post to one or more courses; **pin** important ones | Pinned first on the home page and Notices page |
| **Tests** | Pick the type — **Chapter test**, **Subject test** (questions from all its chapters), **Full mock** (balanced across subjects) or **Previous year paper** — then random questions by difficulty, set marks, negative marking, open/close window, max attempts; open a test to hand-pick/remove/shuffle questions, duplicate, see rank list, score spread, per-question % right, export results CSV | Test hub grouped by type (full mocks, previous year papers, subject tests, chapter tests, current-affairs quizzes, coming up), instructions page, timer with question palette + mark-for-review, result with rank/percentile, topic-wise score, leaderboard, answer review filters, "Practise mistakes" |
| **Doubts** | Open/answered tabs; reply or delete | Ask from a class or the Doubts page; replies show on the dashboard |
| **Students** | Search/filter (active, fee pending, overdue), export CSV; profile page with stats, streak, weak topics, live attendance, test history, doubts, devices/password, editable details + private note | — |
| **Fees** | Collected this month, pending dues (overdue first, WhatsApp reminder), recent payments; record payments from a student profile; printable receipts (`SA-00001`) | Fee summary, due alert and receipts on the Profile page |

Students also get: **Revision** (all past mistakes + saved questions, practise them as a quiz), **Self practice** builder (chapter / mistakes / saved, 10–50 questions, optional timer), **study streak**, **Progress** (syllabus % per subject, score trend, chapter strength), and a dashboard with "up next", focus areas and alerts.

- **In-app help:** every portal page has a "How this page works" box (what it is for, what you can do, linked pages), and **Guide** (admin) / **Help & guide** (student) shows the whole flow. All text is in `src/content/help.ts` — edit it there; a new page gets help by adding its route.
- **Common classes:** when scheduling a live class or posting a notice, tick the other courses too. For a recording, open "Common class? Also add it to other courses" and pick a chapter in each extra course. A separate copy is saved per course, so **Remove/Delete in one course tab only removes that course's copy**.
- **Install on phone (PWA):** `src/app/manifest.ts` makes the portal installable (opens at `/student`). Android/Chrome shows an **Install** button on the student home; iPhone shows "Share → Add to Home Screen". Icons are made by `node scripts/generate-icons.mjs` (rerun after changing the logo).
- PDFs are stored in **Cloudflare R2** when the `R2_*` settings are present (needed on Vercel), otherwise in `storage/materials/` on the server disk (not in git — **back this folder up** along with the database; `STORAGE_DIR` moves it). With R2 the browser uploads straight to R2 using a 15-minute signed link, and students read through a 10-minute signed link given only after the login/course check (`src/lib/r2.ts`, `src/lib/storage.ts`). Switching between disk and R2 later means copying the files across.
- PDFs are rendered with `pdfjs-dist`; `npm install` copies its worker to `public/pdf.worker.min.mjs` (`scripts/copy-pdf-worker.mjs`).
- Exam answers are never sent to the browser before submit; scoring is done on the server.
- **Recorded classes:** with the `BUNNY_*` settings, the admin uploads the video file from Classes; it goes straight from the browser to Bunny Stream (resumable, so a weak connection can continue), and the class list shows Processing → Ready. Students watch through a signed player link that expires after 4 hours. Deleting a class (or its chapter) also deletes the Bunny video once no course uses it. Unlisted YouTube links still work (light protection only). Code: `src/lib/bunny.ts`.
- Content code: `src/app/content-actions.ts` (server actions), `src/lib/content.ts` (CSV parsing, grading), `src/components/portal/content-forms.tsx`, `student-media.tsx`, `TestRunner.tsx`.

## Demo deploy (Vercel + Turso)

The database driver (`@prisma/adapter-libsql`) works with the local file and with [Turso](https://turso.tech) (free hosted SQLite).

1. Create a Turso database; copy its URL (`libsql://…`) and a token.
2. Create its tables: `$env:DATABASE_URL="libsql://…"; $env:DATABASE_AUTH_TOKEN="…"; npm run db:migrate-remote` (safe to rerun after new migrations).
3. In the same window, create the admin: `npm run create-admin -- admin "Admin Name"`.
4. Import the GitHub repo in Vercel, add `DATABASE_URL` and `DATABASE_AUTH_TOKEN` under Environment Variables, deploy.

After that, **every Vercel deploy migrates Turso automatically**: Vercel runs the `vercel-build` script (`migrate-remote` then `next build`). If a migration fails, the deploy fails and the previous version stays live.

Vercel has no permanent disk, so PDF upload needs **Cloudflare R2** there (below); without it the upload form shows a message.

## Cloud setup: domain, R2 (PDFs), Bunny Stream (videos)

All settings go in Vercel → Project → Settings → **Environment Variables** (and in `.env` for local testing), then **Redeploy**. See `.env.example`.

**Domain (e.g. bought at Hostinger)**
1. Vercel → Project → Settings → Domains → add `yourdomain.in` and `www.yourdomain.in`.
2. Hostinger → Domains → DNS records: delete the parking `A @` record, then add exactly what Vercel shows (usually `A @ → 76.76.21.21` and `CNAME www → cname.vercel-dns.com`).
3. Wait until Vercel shows "Valid Configuration" (minutes to a few hours). HTTPS is automatic. Set `site.url` in `src/content/site.ts` to the new address.

**Cloudflare R2 (PDFs, free up to 10 GB)**
1. Cloudflare dashboard → R2 → create a bucket (e.g. `sathya-academy`), location Asia-Pacific. Keep it **private** (no public access).
2. R2 → Manage API tokens → create token with **Object Read & Write** for that bucket. Copy Access Key ID, Secret Access Key and the Account ID.
3. Bucket → Settings → **CORS policy** → paste (use your own addresses):
   ```json
   [{ "AllowedOrigins": ["https://yourdomain.in", "https://www.yourdomain.in", "https://your-app.vercel.app", "http://localhost:3000"],
      "AllowedMethods": ["GET", "PUT"], "AllowedHeaders": ["*"],
      "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "ETag"], "MaxAgeSeconds": 3600 }]
   ```
4. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`.

**Bunny Stream (recorded classes)**
1. bunny.net → Stream → **Add Video Library** (replication region: Asia/Singapore).
2. Library → **API**: copy Library ID → `BUNNY_LIBRARY_ID`, API key → `BUNNY_API_KEY`.
3. Library → **Security**: turn on **Embed view token authentication**, copy the token key → `BUNNY_TOKEN_KEY`. Add your domain(s) to **Allowed domains**; keep **MP4 fallback / downloads off**.
4. Classes page now shows **Upload video (Bunny)**. Upload a short test video and play it as a student.

Keep these keys secret — never commit them or share them in chat.

## Before going live — checklist

- [ ] Final centre name, logo (replace the "S" badge in `Header.tsx`) and domain (`site.url`)
- [ ] Real phone, WhatsApp, email and office address (`site.contact`)
- [ ] Real stats and faculty (the site shows no fees or timings — those are shared on the call-back)
- [ ] **Real** achievers and testimonials only (with students' permission), ideally with photos
- [ ] Social media links (`site.social`)
- [ ] Tamil text reviewed by a native speaker
- [ ] Exam pattern / eligibility checked against the latest official notifications
- [ ] Policies reviewed by the centre owner
- [ ] Create the real admin account and delete any test accounts
- [ ] Serve the site over HTTPS (login cookies are `secure` in production)
- [ ] Back up `dev.db` and the `storage/` folder (or move to PostgreSQL) once real enquiries start coming in
