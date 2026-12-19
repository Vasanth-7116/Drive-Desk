# Campus Drives Platform — Implementation Plan & Build Tracker

Reference architecture: [campus-drives-platform-plan.md](./campus-drives-platform-plan.md)

This document records the locked stack, implemented database models, routes, features, deferred items, and verification results so we can verify what was built and extend remaining phases cleanly.

---

## 1. Locked Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js `16.5.1` (App Router) + TypeScript | Configured with `cacheComponents: true` & `partialPrefetching: true` |
| UI | Tailwind CSS v4 + shadcn/ui | Primitives in `src/components/ui/` |
| Database | PostgreSQL (Supabase) | Configured via `DATABASE_URL` & `DIRECT_URL` |
| ORM | Prisma `^6` (`6.19.3`) | Schema in `prisma/schema.prisma`, client singleton in `src/lib/db.ts`, seed in `prisma/seed.ts` |
| Auth | Better Auth (`1.7.30`) | Google OAuth + Prisma adapter (`src/lib/auth.ts`, `src/lib/auth-client.ts`, `/api/auth/[...all]`) + roles + optional domain/admin env checks |
| File Storage | Supabase Storage (Private bucket) | `@supabase/supabase-js` signed URLs via `src/lib/storage.ts`, `/api/resources/upload`, `/api/resources/[id]/download` |
| AI / Email | Deferred until keys are added | Schema model `AiInsight` ready; deterministic topic & round aggregation runs in `src/lib/insights.ts` |

---

## 2. Database Schema Status

All tables pushed via `npx prisma db push` and seeded via `npx tsx prisma/seed.ts`:

- [x] `Department` (`id`, `name`, `code`) — seeded: `CSE`, `IT`, `ECE`, `EEE`, `MECH`, `AIDS`
- [x] `User` (`user` table: Better Auth fields + `role` [`STUDENT` | `MODERATOR` | `ADMIN`], `departmentId`, `year`, `cgpa`)
- [x] `Session`, `Account`, `Verification` (Better Auth tables)
- [x] `Company` (`id`, `name`, `website`, `description`, `logoUrl`) — seeded: Zoho Corporation, Freshworks, TCS Digital
- [x] `Drive` (`id`, `companyId`, `roleTitle`, `driveDate`, `registrationDeadline`, `status` [`UPCOMING` | `ONGOING` | `COMPLETED`], `placementType`, `package`, `stipend`, `internshipDuration`, `studentsPlaced`, `offerDetails`, `minCgpa`, `arrearsAllowed`, `notes`)
- [x] `DriveDepartment` (`driveId`, `departmentId`)
- [x] `Round` (`id`, `driveId`, `roundNumber`, `type`, `status` [`UPCOMING` | `IN_PROGRESS` | `COMPLETED`], `roundDate`, `shortlistedCount`, `description`, `updatedAt`)
- [x] `Question` (`id`, `roundId`, `text`, `topicTags`, `difficulty`, `submittedById`, `status`)
- [x] `Resource` (`id`, `companyId`, `title`, `type` [`PDF` | `PPTX` | `LINK` | `NOTE`], `url`, `content`, `filePath`, `fileName`, `fileSize`, `mimeType`, `topicTags`, `uploadedById`)
- [x] `AiInsight` (`id`, `companyId`, `mostAskedTopics`, `roundPattern`, `prepSummary`, `generatedAt`)
- [x] `Bookmark` (`userId`, `companyId`)

---

## 3. Implemented Routes & Features

### Phase 1: MVP (Core Value)
- [x] Next.js App Router + TypeScript + Tailwind CSS v4 + shadcn/ui setup
- [x] Prisma schema pushed to PostgreSQL + idempotent seed script ([prisma/seed.ts](./prisma/seed.ts))
- [x] Better Auth with Google OAuth ([src/lib/auth.ts](./src/lib/auth.ts), [src/app/api/auth/[...all]/route.ts](./src/app/api/auth/%5B...all%5D/route.ts), [src/app/login/page.tsx](./src/app/login/page.tsx))
  - Supports `ALLOWED_EMAIL_DOMAINS` (optional comma-separated college domains)
  - Supports `ADMIN_EMAILS` (optional comma-separated bootstrap admin emails)
- [x] Student profile completion ([src/app/profile/page.tsx](./src/app/profile/page.tsx), [src/app/api/profile/route.ts](./src/app/api/profile/route.ts)) for department, graduation year, and CGPA
- [x] Home dashboard ([src/app/page.tsx](./src/app/page.tsx)) with summary metrics, bookmarked companies, department-filtered upcoming drives, and recent past drives
- [x] Upcoming drives ([src/app/drives/upcoming/page.tsx](./src/app/drives/upcoming/page.tsx)) with search, department, placement type, and profile eligibility filters
- [x] Ongoing placements ([src/app/drives/ongoing/page.tsx](./src/app/drives/ongoing/page.tsx), [src/components/ongoing-drive-card.tsx](./src/components/ongoing-drive-card.tsx)) with department filter, round progress indicator, completed/current/upcoming timeline, shortlisted counts, and last-updated timestamp
- [x] Past drives ([src/app/drives/past/page.tsx](./src/app/drives/past/page.tsx)) with search, company, department, and year filters
- [x] Drive detail page ([src/app/drives/[id]/page.tsx](./src/app/drives/%5Bid%5D/page.tsx)) with eligibility, live/completed round breakdown, final offer summary, and submitter privacy (visible only to `MODERATOR` / `ADMIN`)
- [x] Company page ([src/app/companies/[id]/page.tsx](./src/app/companies/%5Bid%5D/page.tsx)) with drive history, resources, bookmark toggle, approved questions, and computed Most Asked Topics & Typical Round Pattern
- [x] Admin panel ([src/app/admin/page.tsx](./src/app/admin/page.tsx)) + APIs (`/api/admin/drives`, `/api/admin/drives/[id]`, `/api/admin/drives/[id]/rounds`, `/api/admin/rounds/[roundId]`, `/api/admin/companies`, `/api/admin/departments`, `/api/admin/users/[id]`) enforcing `UPCOMING → ONGOING → COMPLETED` lifecycle and required completion details

### Phase 2: Community Content & Deterministic Insights
- [x] Guided experience submission ([src/app/submit/page.tsx](./src/app/submit/page.tsx), [src/app/api/questions/route.ts](./src/app/api/questions/route.ts)) supporting existing or new rounds + personal submission status list
- [x] Moderation queue ([src/app/moderate/page.tsx](./src/app/moderate/page.tsx), [src/app/api/questions/[id]/moderate/route.ts](./src/app/api/questions/%5Bid%5D/moderate/route.ts)) for `MODERATOR` / `ADMIN` with difficulty/tag editing and automatic insight recomputation
- [x] Resources directory ([src/app/resources/page.tsx](./src/app/resources/page.tsx), [src/app/api/resources/route.ts](./src/app/api/resources/route.ts)) with search, company, topic tag, and type filters + Add Resource form (`LINK`, `NOTE`, `PDF` URL)
- [x] Private PDF & PPTX file uploads ([src/lib/storage.ts](./src/lib/storage.ts), `/api/resources/upload`, `/api/resources/[id]/download`, `/api/resources/[id]`) restricted to `ADMIN` / `MODERATOR` uploads and signed-in downloads via Supabase Storage signed URLs
- [x] Company bookmarking ([src/app/api/bookmarks/route.ts](./src/app/api/bookmarks/route.ts), [src/components/bookmark-button.tsx](./src/components/bookmark-button.tsx))
- [x] Deterministic topic frequency & round pattern aggregation ([src/lib/insights.ts](./src/lib/insights.ts))

### Deferred (Requires Additional `.env` Keys)
- [ ] Claude API LLM prep summary & auto-tagging (`ANTHROPIC_API_KEY`)
- [ ] Email notifications & deadline reminders (`RESEND_API_KEY`, `CRON_SECRET`)

---

## 4. Verification Log

| Check | Status | Notes |
|---|---|---|
| `npx prisma validate` | Passed | Validated `prisma/schema.prisma` |
| `npx prisma db push` | Passed | Synced all models to PostgreSQL |
| `npx tsx prisma/seed.ts` | Passed | Seeded 6 departments, 3 companies, 4 drives, rounds, questions, resources |
| `npx tsc --noEmit` | Passed | Zero TypeScript errors |
| `npm run lint` | Passed | ESLint passed with zero errors/warnings |
| `npm run build` | Passed | `next build` compiled all 21 pages/routes (PPR + Dynamic) |
| Live `next start` smoke test | Passed | `200` on `/`, `/drives/upcoming`, `/drives/past`, `/resources`, `/login`, `/api/auth/ok` |
