# Campus Drives Platform: Project Plan

A website where students can see past and upcoming campus placement drives, prepare with company-wise resources, and learn from questions asked by students who attended earlier drives.

---

## 1. Problem and Goal

**Problem:** Placement information is scattered across WhatsApp groups, notice boards, and word of mouth. Students don't know what was asked in earlier drives, which rounds to expect, or when the next drive is.

**Goal:** One central platform, organised by department, where students can:

- See **upcoming drives** with dates, stipend, and duration
- Study **past drives** with packages, rounds, and the number of students placed
- Read **questions asked**, contributed by students who attended
- Access **company-specific study resources**
- Get **AI suggestions** on commonly asked topics and rounds

---

## 2. User Roles

| Role | Can do |
|---|---|
| **Student** | Browse drives, read questions and resources, submit placement experiences, bookmark companies |
| **Moderator** (senior student or faculty) | Approve or reject submitted experiences and questions |
| **Admin** (placement cell) | Post upcoming drives, edit drive details, upload resources, manage users and departments |

Sign-in is restricted to college email addresses.

---

## 3. Core Features

### 3.1 Departments
- Every drive and resource is filterable by department (IT, CSE, ECE, etc.)
- Eligibility is stored per drive, so each student sees the drives that apply to them

### 3.2 Upcoming Drives
- Company name, role, drive date, last date to register
- Stipend and internship duration
- Placement type (internship, full-time, internship + PPO)
- Eligibility (departments, minimum CGPA, arrears allowed or not)
- Link to the company's resources and to past drives of the same company

### 3.3 Past Drives
- Year and company
- Number of students placed
- Package and stipend
- Number of rounds and the type of each round (aptitude, coding, technical, HR, group discussion)
- Questions asked in each round (student-submitted, moderated)

### 3.4 Resources
- Study material per company (PDFs, links, notes)
- Tags by topic (aptitude, DSA, SQL, OS, etc.)

### 3.5 AI Suggestions
- **Most asked topics** per company (computed from tagged questions)
- **Typical round pattern** per company (for example: Aptitude → Coding → Technical → HR)
- **Prep summary:** an LLM-generated, short study plan based on past experiences
- Cached and regenerated only when new approved data arrives

### 3.6 Notifications
- Email alerts when a new drive is posted for the student's department
- Reminder before the registration deadline

---

## 4. Recommended Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS + shadcn/ui |
| Database | PostgreSQL (Neon or Supabase) |
| ORM | Prisma |
| Auth | Auth.js (NextAuth) with a college email domain restriction |
| File storage | Supabase Storage or Cloudflare R2 |
| Email | Resend |
| Background jobs | Vercel Cron or Inngest |
| AI | Claude API |
| Hosting | Vercel |
| Source control | GitHub with CI via GitHub Actions |

---

## 5. Data Model

```
Department
  id, name

User
  id, name, email, role (STUDENT | MODERATOR | ADMIN),
  department_id, year, cgpa

Company
  id, name, website, description, logo_url

Drive
  id, company_id, role_title, drive_date, registration_deadline,
  status (UPCOMING | COMPLETED),
  placement_type (INTERNSHIP | FULL_TIME | INTERN_PPO),
  package, stipend, internship_duration,
  students_placed, min_cgpa, arrears_allowed

DriveDepartment            (which departments are eligible)
  drive_id, department_id

Round
  id, drive_id, round_number,
  type (APTITUDE | CODING | TECHNICAL | HR | GD | OTHER),
  description

Question
  id, round_id, text, topic_tags[], difficulty,
  submitted_by (user_id), status (PENDING | APPROVED | REJECTED)

Resource
  id, company_id, title, type (PDF | LINK | NOTE),
  url, topic_tags[], uploaded_by

AiInsight
  id, company_id, most_asked_topics (json), round_pattern (json),
  prep_summary (text), generated_at

Bookmark
  user_id, company_id
```

**Key relationships:** Company → many Drives → many Rounds → many Questions. Resources and AI insights attach to Company.

---

## 6. Main Pages and Routes

| Page | Route | Purpose |
|---|---|---|
| Home / dashboard | `/` | Upcoming drives for my department, latest activity |
| Upcoming drives | `/drives/upcoming` | List with filters (department, type, date) |
| Past drives | `/drives/past` | List with filters (year, company, department) |
| Drive detail | `/drives/[id]` | Full details, rounds, and questions |
| Company page | `/companies/[id]` | All drives, resources, AI insights, and questions in one place |
| Resources | `/resources` | Search and filter study material |
| Submit experience | `/submit` | Guided form for questions per round |
| Moderation queue | `/moderate` | Approve or reject submissions |
| Admin panel | `/admin` | Manage drives, resources, and users |

---

## 7. AI Feature Design

1. **Tagging:** when a student submits a question, the LLM suggests topic tags and difficulty. The student or a moderator confirms.
2. **Aggregation (plain SQL, no AI):** count the tags per company to get the "most asked topics" and round patterns.
3. **Prep summary (LLM):** send the aggregated stats plus a few recent approved experiences to the Claude API and ask for a short, actionable prep plan.
4. **Caching:** store the result in `AiInsight` and regenerate only when new approved questions arrive for that company, which keeps API costs very low.

---

## 8. Build Phases

### Phase 1: MVP (core value)
- [ ] Project setup (Next.js, TypeScript, Tailwind, Prisma, Postgres)
- [ ] College email authentication with roles
- [ ] Admin: create and edit drives
- [ ] Student: view upcoming and past drives with department filters
- [ ] Company page with drive history

### Phase 2: Community content
- [ ] Student experience submission form (rounds and questions)
- [ ] Moderation queue
- [ ] Questions displayed on drive and company pages
- [ ] Resources upload and listing

### Phase 3: Intelligence
- [ ] Topic tagging for questions
- [ ] "Most asked topics" and round pattern per company
- [ ] LLM prep summary with caching

### Phase 4: Polish
- [ ] Email notifications and deadline reminders
- [ ] Search across companies, questions, and resources
- [ ] Bookmarks
- [ ] Mobile responsiveness pass
- [ ] Analytics dashboard for the placement cell (placement stats by year and department)

---

## 9. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Low student participation in submitting questions | Keep the form short and guided, with a "contribute to unlock" nudge and recognition for top contributors |
| Inaccurate or fake submissions | Moderation queue, college-email-only sign-in, and a report button |
| Outdated drive information | Admin-only editing of drive details, plus a "last updated" label |
| AI summaries are wrong or generic | Base them on aggregated real data, show the source count ("based on 12 experiences"), and hide the summary below a minimum data threshold |
| Cost of AI calls | Cache results and regenerate only on new data |

---

## 10. Success Metrics

- Number of active students per month
- Number of approved experience submissions per drive
- Share of upcoming drives posted at least 7 days in advance
- Student feedback on how useful the prep summary is

---

## 11. Suggested Folder Structure

```
campus-drives-platform/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   ├── drives/
│   │   ├── companies/
│   │   ├── resources/
│   │   ├── submit/
│   │   ├── moderate/
│   │   ├── admin/
│   │   └── api/
│   ├── components/
│   ├── lib/
│   │   ├── db.ts
│   │   ├── auth.ts
│   │   └── ai.ts
│   └── jobs/
│       ├── drive-reminders.ts
│       └── regenerate-insights.ts
├── .env.example
└── README.md
```

---

## 12. Next Steps

1. Finalise the data model and run the first Prisma migration.
2. Build authentication and the admin drive form.
3. Ship the Phase 1 MVP to a small group of students for feedback.
4. Add experience submissions, then the AI layer.
