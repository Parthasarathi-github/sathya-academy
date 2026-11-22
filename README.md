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
| `src/app/[lang]/...` | Pages: home, about, courses, courses/[slug], results, contact, enroll, policies/[slug] |
| `src/app/actions.ts` | Form handling + validation (saves to SQLite) |
| `src/app/(portal)/...` | Login, change-password, `student/*` and `admin/*` pages |
| `src/app/portal-actions.ts` | Login/logout, password change, admin student management |
| `src/lib/auth.ts`, `src/lib/password.ts` | Sessions (cookie + DB) and scrypt password hashing |
| `src/proxy.ts` | Redirects `/` to `/en` or `/ta`; sends signed-out portal visitors to `/login` |
| `prisma/schema.prisma` | Database tables (`Enquiry`, `Enrollment`, `User`, `Session`, `Device`, plus course content: `Topic`, `Video`, `LiveClass`, `Material`, `Question`, `Test`, `Attempt`, `Announcement`…) |

## Portal flow

1. A visitor fills the call-back / enroll form on the website.
2. Admin sees it under **Call-backs**, calls the student, then clicks **Create account**.
3. The admin shares the generated username/password (copy or WhatsApp button).
4. The student logs in, sets a new password and lands on the student portal.

Students can be logged in on **one device at a time**; a new login signs out the old device.
Each student account is also **locked to its registered device(s)** (default 1). The first login registers that browser; logins from any other device are refused. For a new phone, the admin clicks **Reset device** (Admin → Students); **Allow +1 device** permits an extra device (max 5). Clearing browser data also needs a reset.
Admins can reset a student's password or deactivate the account.

## Course content (admin → student)

Everything is per course: pick the course tab at the top of each admin page.

| Admin page | What it does | Student sees |
|---|---|---|
| **Topics** | Split a course into topics (dummy names like "Week 1" are fine; rename later) and order them | Classes/PDFs grouped by topic |
| **Classes** | Schedule a live class (Meet/Zoom/YouTube Live link); add each recording as an **unlisted YouTube** link under a topic | **Join** button from 10 min before start until 3 h after; recorded classes in order, with a name + phone watermark and "Mark as completed" |
| **PDFs** | Upload PDFs (max 25 MB) under a topic | View-only reader (no download/print button), watermarked |
| **Question bank** | Add bilingual (English + Tamil) MCQs one by one, or bulk upload a CSV (download the template; save as *CSV UTF-8*; `topic` must match an existing topic name; the whole file is rejected if any row is invalid) | — |
| **Notices** | Post a notice (heading + optional message; links become clickable) to one or more courses | "Notice board" on the home page (latest 3, "New" for 3 days) and a full Notices page |
| **Tests** | Create a test by picking N random questions (all topics or one); **Timed exam** (answers shown after submit) or **Practice** (answer shown at once); publish when ready | Take tests (answers autosave; exam auto-submits when time is up), see the result with answer review |

The student **Progress** page shows classes completed, test scores and course completion.

- **Common classes:** when scheduling a live class or posting a notice, tick the other courses too. For a recording, open "Common class? Also add it to other courses" and pick a topic in each extra course. A separate copy is saved per course, so **Remove/Delete in one course tab only removes that course's copy**.
- **Install on phone (PWA):** `src/app/manifest.ts` makes the portal installable (opens at `/student`). Android/Chrome shows an **Install** button on the student home; iPhone shows "Share → Add to Home Screen". Icons are made by `node scripts/generate-icons.mjs` (rerun after changing the logo).
- Uploaded PDFs are stored in `storage/materials/` (not in git — **back this folder up** along with the database). Set `STORAGE_DIR` to store them elsewhere.
- PDFs are rendered with `pdfjs-dist`; `npm install` copies its worker to `public/pdf.worker.min.mjs` (`scripts/copy-pdf-worker.mjs`).
- Exam answers are never sent to the browser before submit; scoring is done on the server.
- Unlisted YouTube links are only light protection (anyone with the link can watch). Moving to Bunny Stream is planned.
- Content code: `src/app/content-actions.ts` (server actions), `src/lib/content.ts` (CSV parsing, grading), `src/components/portal/content-forms.tsx`, `student-media.tsx`, `TestRunner.tsx`.

## Demo deploy (Vercel + Turso)

The database driver (`@prisma/adapter-libsql`) works with the local file and with [Turso](https://turso.tech) (free hosted SQLite).

1. Create a Turso database; copy its URL (`libsql://…`) and a token.
2. Create its tables: `$env:DATABASE_URL="libsql://…"; $env:DATABASE_AUTH_TOKEN="…"; npm run db:migrate-remote` (safe to rerun after new migrations).
3. In the same window, create the admin: `npm run create-admin -- admin "Admin Name"`.
4. Import the GitHub repo in Vercel, add `DATABASE_URL` and `DATABASE_AUTH_TOKEN` under Environment Variables, deploy.

Vercel has no permanent disk, so **PDF upload is turned off there** (it shows a message). Use a VPS for the real launch.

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
