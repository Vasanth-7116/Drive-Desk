# Campus Drives Platform (Drive Desk)

A full-stack campus placement portal and **Hybrid RAG AI Assistant** built for college placement cells, moderators, and students to track upcoming, ongoing, and past recruitment drives, share moderated interview questions, access private study materials, and get AI-powered preparation guidance.

---

## Core Features

### 1. Drive Lifecycle & Live Tracking (`Upcoming → Ongoing → Past`)
- **Strict State Machine:** Drives progress through `UPCOMING → ONGOING → COMPLETED` (Past), enforcing that all selection rounds are marked `COMPLETED` before a drive can be finalized (with Admin support to reopen `COMPLETED → ONGOING` if needed).
- **Upcoming & Ongoing Placements:** Filterable by search query and department, showing eligible batches, CGPA/arrear rules, packages/stipends, round-by-round progress timelines, shortlisted counts, and last-updated timestamps.
- **Past Drives Archive:** Complete round-by-round breakdown, final placement outcomes (students placed, package, stipend, offer details), and student-contributed interview questions.

### 2. Role-Based Access Control (RBAC) & Moderation
- **Three Roles (`STUDENT`, `MODERATOR`, `ADMIN`):** Authenticated via **Better Auth** (Google OAuth + credential demo accounts for local testing), gating all application routes and APIs to signed-in users.
- **Batch & Department Eligibility Matching:** Students can only view and submit interview questions for `COMPLETED` drives matching their profile's department and graduation batch.
- **Moderation Queue (`/moderate`):** Moderators and Admins review pending submissions, refine difficulty and topic tags, inspect **Approved & Published** and **Rejected** history tabs, revert decisions, or permanently delete/clear rejected items. Question author identities remain hidden from students and visible only to Moderators/Admins.

### 3. Private Study Materials (Supabase Storage)
- **PDF / PPTX Uploads, Notes & Links:** Moderators and Admins upload `.pdf` and `.pptx` study materials (up to 15 MB) into a private **Supabase Storage** bucket, alongside text notes and external reference links.
- **Authenticated Downloads:** Materials are served through signed-in route checks and short-lived (60s) Supabase signed download URLs.

### 4. Hybrid RAG Chatbot & Company Prep Guides (`pgvector` + Gemini)
- **Hybrid Retrieval:** Combines live structured PostgreSQL queries (`Drive`, `Round`, `APPROVED` `Question`, `Resource`, eligibility) with semantic vector search over `DocumentChunk` rows (`extensions.vector(768)` + HNSW cosine index in Supabase `pgvector`).
- **Document Parsing & Auto-Indexing:** Extracts text from uploaded `.pdf` (`unpdf`) and `.pptx` (`jszip` slide & speaker notes XML) files, chunks content, generates `gemini-embedding-001` embeddings, and automatically re-indexes on drive, round, resource, or moderation updates.
- **Floating Placement AI Assistant:** Accessible across all signed-in pages with company scoping, Markdown-formatted answers grounded in portal data, clickable source citations, and per-user chat history persisted in PostgreSQL (`ChatSession`, `ChatMessage`).
- **Company AI Prep Guides:** On-demand preparation summaries generated and saved per company (`AiInsight.prepSummary`).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components) & React 19 + TypeScript
- **Database & ORM:** PostgreSQL (Supabase) + `pgvector` + Prisma 6
- **Authentication:** Better Auth (Google OAuth + email/password for local demo accounts)
- **File Storage:** Supabase Storage (private bucket with signed URLs)
- **AI / RAG:** `@google/genai` (`gemini-3.5-flash` + `gemini-embedding-001`), `unpdf`, `jszip`
- **UI:** Tailwind CSS v4 + shadcn/ui + Base UI + Lucide Icons

---

## Architecture Overview

```text
User Query (Floating Chat UI)
   │
   ├─► Company / Intent Detection ──► Live PostgreSQL Context (Drives, Rounds, Approved Questions, Resources)
   │
   ├─► gemini-embedding-001 (768d) ─► pgvector HNSW Cosine Search (DocumentChunk: Drives, Questions, PDF/PPTX/Notes)
   │
   └─► Combined Grounded Prompt ────► gemini-3.5-flash ──► Cited Answer + Saved ChatMessage
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL database (Supabase recommended, with `vector` extension enabled)
- Supabase Storage private bucket
- Google OAuth client credentials & Gemini API key

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy [.env.example](.env.example) to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` & `DIRECT_URL`
- `BETTER_AUTH_SECRET` & `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`
- `GEMINI_API_KEY`
- Optional: `ALLOWED_EMAIL_DOMAINS`, `ADMIN_EMAILS`

### 3. Enable `pgvector`, Sync Schema & Seed Data
Ensure the `vector` extension is enabled in Supabase (**Database → Extensions → `vector`**), then push the schema and seed sample placement data:
```bash
npx prisma db push
npx tsx prisma/seed.ts
npx tsx prisma/reindex-rag.ts
```

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npx tsc --noEmit` | Run TypeScript type checks |
| `npx prisma db push` | Sync Prisma schema to PostgreSQL |
| `npx tsx prisma/seed.ts` | Seed departments, companies, drives, resources & demo accounts |
| `npx tsx prisma/reindex-rag.ts` | Backfill/reindex all drives, approved questions, and resources into `pgvector` |

---

## Production Roadmap

See [PRODUCTION_ROADMAP.md](./PRODUCTION_ROADMAP.md) for the planned college rollout checklist (domain/roster verification, staff role invites & removal safeguards, rate limiting, and audit logging).
