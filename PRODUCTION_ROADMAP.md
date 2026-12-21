# Campus Drives Platform — Production Product Roadmap

> Working checklist for turning the current prototype into a real, production-ready college placement portal. Edit or expand this file as new ideas come up.

---

## 1. Verifying Students Are Truly From Your College

Right now, [src/lib/auth.ts](src/lib/auth.ts) only checks `ALLOWED_EMAIL_DOMAINS` on user creation (if empty, **any** Google account can sign in). For a real college deployment, use **2 layers** depending on how your college issues emails:

### Option A — College Has Official Google Workspace Emails (e.g., `@yourcollege.edu.in`)
1. **Enforce Domain Allowlist + Verified Email:**
   - Set `ALLOWED_EMAIL_DOMAINS="yourcollege.edu.in"` (or student/faculty subdomains) in production env.
   - Check Google OAuth's hosted domain (`hd`) claim and `emailVerified === true`, not just string suffix.
2. **Enforce Domain on Every Sign-In (Not Just First Creation):**
   - Right now `isEmailAllowed()` only runs inside `databaseHooks.user.create.before`. Also enforce it on session/sign-in so previously created non-college dev/demo accounts are blocked in production.

### Option B — College Roster Allowlist (Works Even If Students Use `@gmail.com` or To Block Graduated/External Accounts)
1. **Import Official Placement Student Roster (CSV) in `/admin`:**
   - Add a `StudentRoster` (or `AllowedStudent`) table with: `rollNumber`, `email`, `departmentCode`, `batch` (e.g., `"2024 - 2028"`), `isActive`.
   - Admin uploads the official CSV from the Placement Cell / ERP each academic year.
2. **Match on Sign-Up / First Login:**
   - Reject any Google login whose email is not in `StudentRoster` (unless they are an Admin/Moderator).
   - **Auto-fill & Lock Academic Details:** Automatically populate `departmentId`, `year` (batch), and `rollNumber` from the roster so students cannot fake their department or batch to bypass `/submit` eligibility or view restricted drives.
   - Allow students to edit only non-verified fields (e.g., current CGPA if placement cell doesn't import it), or require Admin verification for batch/department changes.

---

## 2. Managing Admins & Moderators Properly

Currently, [src/components/admin-panel.tsx](src/components/admin-panel.tsx) only lets an Admin change the `role` dropdown on **already-signed-in** users via [src/app/api/admin/users/[id]/route.ts](src/app/api/admin/users/%5Bid%5D/route.ts), and [src/lib/session.ts](src/lib/session.ts) auto-promotes anyone listed in `ADMIN_EMAILS`.

For a real product, upgrade User & Role Management to support:

1. **Pre-Authorize / Invite New Admins & Moderators Before They Sign In:**
   - Create a `RoleInvite` / `StaffAllowlist` table (`email`, `role: MODERATOR | ADMIN`, `departmentId?`, `addedById`, `expiresAt?`).
   - In `/admin` → **Users & Roles**, add an **"Add Admin / Moderator by Email"** form.
   - When that person signs in with Google for the first time, `auth.ts` checks `StaffAllowlist`, skips the student roster requirement, and assigns `ADMIN` or `MODERATOR` automatically.
2. **Safely Remove / Demote Roles (With Guardrails):**
   - **Demote to `STUDENT` or Revoke Access:** One-click **"Remove Moderator/Admin"** action that either downgrades to `STUDENT` (if they are a student coordinator) or revokes/suspends portal access (`isSuspended: true`) if they are an alumni coordinator or former staff member.
   - **Last-Admin Protection:** Block an Admin from demoting or removing **themselves** or the **last remaining `ADMIN`** in the database so the placement cell can never lock itself out.
   - **Sync `ADMIN_EMAILS` Trap:** Today `getCurrentUser()` in [src/lib/session.ts](src/lib/session.ts) re-promotes any email in `ADMIN_EMAILS` on every request, even if another Admin tried to demote them in the UI. In production, use `ADMIN_EMAILS` **only** as an initial bootstrap when zero Admins exist in the DB (or clearly label env-locked super-admins in the UI).
3. **Search, Filter & Bulk Actions in `/admin` Users Tab:**
   - Add search by name/email/roll number and filter by role (`ADMIN`, `MODERATOR`, `STUDENT`) and batch/department (essential once there are 500–3,000+ students).
4. **Moderator Lifecycle (Batch Turnover):**
   - Student coordinators graduate every year—add an optional **expiry / batch rotation** or one-click **"Reset all Moderators from Batch 2022 - 2026 to Student"** tool at the end of placement season.
5. **Audit Log:**
   - Record an `AuditLog` entry (`actorId`, `action`, `targetId`, `details`, `createdAt`) whenever roles change, drives are edited/completed, or questions/resources are deleted.

---

## 3. Data Integrity & Anti-Abuse

1. **Lock Student `Department` & `Batch` After Verification:**
   - Prevent students from switching their `departmentId` or `year` in `/profile` to submit fake questions for another batch's drives (allow changes only via Placement Cell / Admin or roster re-import).
2. **Disable Demo Accounts in Production:**
   - Never run `demoStudent` / `demoModerator` credential seeding ([prisma/seed.ts](prisma/seed.ts)) in production, or disable `emailAndPassword` sign-in in [src/lib/auth.ts](src/lib/auth.ts) via `NODE_ENV === "production"` so production uses Google OAuth only.
3. **Admin Drive Eligibility & Notifications:**
   - Optional automated notifications (email or in-app banner) when a new drive matching a student's batch/department is posted, registration deadline is within 24 hours, or a new round result is updated.

---

## 4. Production Deployment, Cost & Security Checklist

1. **Environment & Domain Setup:**
   - Set `BETTER_AUTH_URL` to your real HTTPS domain (e.g., `https://placements.yourcollege.edu.in`) and generate a strong random `BETTER_AUTH_SECRET`.
   - Update Google OAuth **Authorized Redirect URI** to `https://<your-domain>/api/auth/callback/google`.
   - Keep `ALLOWED_EMAIL_DOMAINS` configured if using domain restriction.
2. **Gemini RAG Cost & Rate Limiting:**
   - Add per-user daily/hourly rate limits on `/api/chat` and `/api/companies/[id]/prep-summary` (e.g., 20–30 messages/student/day) so one user cannot exhaust your Gemini quota or bill.
   - Set billing alerts/hard budget caps in Google AI Studio / Google Cloud.
3. **Storage & Database Hardening:**
   - Keep the Supabase Storage bucket **private** (already configured) and periodically clean up orphaned files.
   - Enable automated daily Supabase PostgreSQL backups before placement season starts.
4. **Error Monitoring & Health Checks:**
   - Add error tracking (e.g., Sentry) and basic `/api/health` monitoring so placement cell knows immediately if DB, Storage, or Gemini API has downtime during an active drive.

---

## Quick Priority Order to Ship First

| Priority | Item | Why First |
| --- | --- | --- |
| **P0** | College email domain restriction + disable demo accounts in prod | Prevents outsiders from signing in and reading private placement data/PDFs |
| **P0** | Student Roster CSV import + lock student `Department` & `Batch` | Ensures only real enrolled students can submit/view batch-specific drives |
| **P0** | Add/Remove Admins & Moderators by email + prevent removing last Admin | Placement staff can onboard/offboard coordinators cleanly without touching `.env` |
| **P1** | Rate limits on `/api/chat` & AI Prep Guide | Protects Gemini quota and API costs when 500+ students use the portal together |
| **P1** | Search & pagination on `/admin` Users & `/moderate` History | Keeps admin/moderator workflows fast once real student volume arrives |
| **P2** | Audit log + end-of-season Moderator batch rotation + drive alerts | Long-term governance across multiple placement years |
