import type { Content } from "@google/genai";
import { RagSourceType } from "@prisma/client";
import { db } from "@/lib/db";
import { getCachedCompanies } from "@/lib/cached-data";
import {
  DIFFICULTY_LABELS,
  DRIVE_STATUS_LABELS,
  formatDate,
  PLACEMENT_TYPE_LABELS,
  ROUND_STATUS_LABELS,
  ROUND_TYPE_LABELS,
} from "@/lib/format";
import { recomputeCompanyInsights } from "@/lib/insights";
import { embedQuery, generateChatCompletion } from "./gemini";
import { toPgVectorLiteral } from "./index";

export interface RagSource {
  title: string;
  url: string;
  sourceType: RagSourceType | "LIVE_DB";
  companyName?: string;
  snippet: string;
}

interface VectorSearchRow {
  id: string;
  sourceType: RagSourceType;
  sourceId: string;
  companyId: string | null;
  driveId: string | null;
  title: string;
  sourceUrl: string;
  content: string;
  distance: number;
}

const COMPANY_ALIAS_MAP: Record<string, string[]> = {
  google: ["alphabet", "google"],
  alphabet: ["alphabet", "google"],
  tcs: ["tcs", "tata consultancy"],
  infosys: ["infosys"],
  zoho: ["zoho"],
  freshworks: ["freshworks"],
  chargebee: ["chargebee"],
  amazon: ["amazon"],
  bosch: ["bosch"],
  nvidia: ["nvidia"],
  microsoft: ["microsoft"],
  apple: ["apple"],
  tesla: ["tesla"],
  netflix: ["netflix"],
  reliance: ["reliance"],
};

async function getCompaniesList(): Promise<{ id: string; name: string }[]> {
  try {
    return await getCachedCompanies();
  } catch {
    return db.company.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  }
}

async function detectTargetCompanyIds(
  query: string,
  explicitCompanyId?: string | null,
  historyTexts: string[] = []
): Promise<{ id: string; name: string }[]> {
  const companies = await getCompaniesList();

  if (explicitCompanyId) {
    const exact = companies.find((c) => c.id === explicitCompanyId);
    if (exact) return [exact];
  }

  const searchCorpus = [query, ...historyTexts.slice(-2)].join(" ").toLowerCase();
  const matched = new Map<string, { id: string; name: string }>();

  for (const company of companies) {
    const nameLower = company.name.toLowerCase();
    const tokens = nameLower
      .replace(/[()]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !["services", "global", "industries", "digital", "corporation", "specialist"].includes(t));

    if (searchCorpus.includes(nameLower)) {
      matched.set(company.id, company);
      continue;
    }

    for (const token of tokens) {
      const regex = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (regex.test(searchCorpus)) {
        matched.set(company.id, company);
        break;
      }
    }
  }

  if (matched.size === 0) {
    for (const [alias, nameFragments] of Object.entries(COMPANY_ALIAS_MAP)) {
      const regex = new RegExp(`\\b${alias}\\b`, "i");
      if (!regex.test(searchCorpus)) continue;
      for (const company of companies) {
        const lower = company.name.toLowerCase();
        if (nameFragments.some((frag) => lower.includes(frag))) {
          matched.set(company.id, company);
        }
      }
    }
  }

  return Array.from(matched.values());
}

async function buildStructuredCompanyContext(companyIds: string[]): Promise<{
  text: string;
  sources: RagSource[];
}> {
  const companies = await db.company.findMany({
    where: { id: { in: companyIds } },
    include: {
      aiInsights: true,
      drives: {
        orderBy: { driveDate: "desc" },
        include: {
          eligibleDepartments: {
            include: { department: { select: { code: true } } },
          },
          rounds: {
            orderBy: { roundNumber: "asc" },
            include: {
              questions: {
                where: { status: "APPROVED" },
                orderBy: { createdAt: "desc" },
                select: {
                  id: true,
                  text: true,
                  topicTags: true,
                  difficulty: true,
                },
              },
            },
          },
        },
      },
      resources: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          type: true,
          url: true,
          fileName: true,
          content: true,
          topicTags: true,
        },
      },
    },
  });

  const sections: string[] = [];
  const sources: RagSource[] = [];

  for (const company of companies) {
    const lines: string[] = [
      `=== COMPANY: ${company.name} ===`,
      company.description ? `Description: ${company.description}` : "",
      company.website ? `Website: ${company.website}` : "",
    ].filter(Boolean);

    const insight = company.aiInsights[0];
    if (insight?.prepSummary) {
      lines.push(`Existing Prep Summary:\n${insight.prepSummary}`);
    }

    if (company.drives.length > 0) {
      lines.push("", `Drives (${company.drives.length} total):`);
      for (const drive of company.drives) {
        const year = new Date(drive.driveDate).getFullYear();
        const statusLabel = DRIVE_STATUS_LABELS[drive.status] ?? drive.status;
        const depts =
          drive.eligibleDepartments.map((d) => d.department.code).join(", ") ||
          "All";
        lines.push(
          `\n[Drive] ${drive.roleTitle} (${year}) | Status: ${statusLabel} | Date: ${formatDate(drive.driveDate)} | Type: ${PLACEMENT_TYPE_LABELS[drive.placementType] ?? drive.placementType}`,
          `Eligibility: Batch ${drive.eligibleBatch ?? "Any"}, Depts: ${depts}, Min CGPA: ${drive.minCgpa > 0 ? drive.minCgpa : "None"}, Arrears: ${drive.arrearsAllowed ? "Allowed" : "Not allowed"}`
        );
        if (drive.package) lines.push(`Package: ${drive.package}`);
        if (drive.stipend) lines.push(`Stipend: ${drive.stipend}`);
        if (drive.studentsPlaced !== null) {
          lines.push(`Students Placed: ${drive.studentsPlaced}`);
        }
        if (drive.offerDetails) lines.push(`Offer Details: ${drive.offerDetails}`);
        if (drive.notes) lines.push(`Drive Notes: ${drive.notes}`);

        if (drive.rounds.length > 0) {
          lines.push("Rounds:");
          for (const round of drive.rounds) {
            const rLabel = ROUND_TYPE_LABELS[round.type] ?? round.type;
            const sLabel = ROUND_STATUS_LABELS[round.status] ?? round.status;
            const extra = [
              round.roundDate ? `Date: ${formatDate(round.roundDate)}` : "",
              round.shortlistedCount !== null
                ? `Shortlisted: ${round.shortlistedCount}`
                : "",
              round.description ? `Description: ${round.description}` : "",
            ]
              .filter(Boolean)
              .join(" | ");

            lines.push(
              `  - Round ${round.roundNumber} (${rLabel}, ${sLabel})${extra ? ` — ${extra}` : ""}`
            );

            for (const q of round.questions) {
              const tags =
                q.topicTags.length > 0 ? ` [Topics: ${q.topicTags.join(", ")}]` : "";
              lines.push(
                `    * (${DIFFICULTY_LABELS[q.difficulty] ?? q.difficulty})${tags} ${q.text}`
              );
            }
          }
        }

        sources.push({
          title: `${company.name} — ${drive.roleTitle} (${year}, ${statusLabel})`,
          url: `/drives/${drive.id}`,
          sourceType: "DRIVE",
          companyName: company.name,
          snippet: drive.notes ?? `${drive.rounds.length} rounds recorded`,
        });
      }
    }

    if (company.resources.length > 0) {
      lines.push("", `Study Resources (${company.resources.length}):`);
      for (const res of company.resources) {
        const tags =
          res.topicTags.length > 0 ? ` [Topics: ${res.topicTags.join(", ")}]` : "";
        lines.push(
          `- [${res.type}] ${res.title}${tags}${res.fileName ? ` (File: ${res.fileName})` : ""}${res.url ? ` (${res.url})` : ""}`
        );
        if (res.content) {
          lines.push(`  Note content: ${res.content}`);
        }
      }
      sources.push({
        title: `${company.name} — Study Resources (${company.resources.length})`,
        url: `/companies/${company.id}?tab=resources`,
        sourceType: "RESOURCE",
        companyName: company.name,
        snippet: company.resources.map((r) => r.title).slice(0, 3).join(", "),
      });
    }

    sections.push(lines.join("\n"));
  }

  return { text: sections.join("\n\n"), sources };
}

async function buildCampusOverviewContext(): Promise<{
  text: string;
  sources: RagSource[];
}> {
  const drives = await db.drive.findMany({
    orderBy: [{ status: "asc" }, { driveDate: "desc" }],
    take: 25,
    include: {
      company: { select: { id: true, name: true } },
      eligibleDepartments: {
        include: { department: { select: { code: true } } },
      },
      rounds: {
        orderBy: { roundNumber: "asc" },
        select: {
          roundNumber: true,
          type: true,
          status: true,
          shortlistedCount: true,
        },
      },
    },
  });

  const lines = ["=== LIVE CAMPUS DRIVES SNAPSHOT ==="];
  const sources: RagSource[] = [];

  for (const d of drives) {
    const depts =
      d.eligibleDepartments.map((x) => x.department.code).join(", ") || "All";
    const statusLabel = DRIVE_STATUS_LABELS[d.status] ?? d.status;
    const comp = [d.package, d.stipend].filter(Boolean).join(" / ") || "TBD";
    const completedRounds = d.rounds.filter((r) => r.status === "COMPLETED").length;

    lines.push(
      `- [${statusLabel}] ${d.company.name} — ${d.roleTitle} | Date: ${formatDate(d.driveDate)} | Package/Stipend: ${comp} | Batch: ${d.eligibleBatch ?? "Any"} | Depts: ${depts} | Min CGPA: ${d.minCgpa} | Rounds: ${completedRounds}/${d.rounds.length} completed`
    );

    if (d.status === "ONGOING" || d.status === "UPCOMING") {
      sources.push({
        title: `${d.company.name} — ${d.roleTitle} (${statusLabel})`,
        url: `/drives/${d.id}`,
        sourceType: "DRIVE",
        companyName: d.company.name,
        snippet: `${comp} • ${depts}`,
      });
    }
  }

  return { text: lines.join("\n"), sources: sources.slice(0, 6) };
}

async function searchVectorChunks(
  queryVec: number[],
  companyIds: string[]
): Promise<VectorSearchRow[]> {
  const vecLiteral = toPgVectorLiteral(queryVec);

  if (companyIds.length > 0) {
    const scoped = await db.$queryRawUnsafe<VectorSearchRow[]>(
      `SELECT id, "sourceType", "sourceId", "companyId", "driveId", title, "sourceUrl", content,
              ("embedding" <=> $1::extensions.vector) AS distance
       FROM "DocumentChunk"
       WHERE "embedding" IS NOT NULL AND "companyId" = ANY($2::text[])
       ORDER BY "embedding" <=> $1::extensions.vector ASC
       LIMIT 10`,
      vecLiteral,
      companyIds
    );
    return scoped;
  }

  const globalRows = await db.$queryRawUnsafe<VectorSearchRow[]>(
    `SELECT id, "sourceType", "sourceId", "companyId", "driveId", title, "sourceUrl", content,
            ("embedding" <=> $1::extensions.vector) AS distance
     FROM "DocumentChunk"
     WHERE "embedding" IS NOT NULL
     ORDER BY "embedding" <=> $1::extensions.vector ASC
     LIMIT 12`,
    vecLiteral
  );
  return globalRows;
}

const CHAT_SYSTEM_INSTRUCTION = `You are the Campus Drives Placement Assistant inside a college placement portal.
Your job is to help students prepare for campus placements using ONLY verified data from the retrieved context (past/ongoing/upcoming drives, drive notes, eligibility rules, round patterns, shortlisted counts, approved student interview questions, and study resources including PDFs, PPTXs, notes, and links).

Rules:
1. Stay strictly grounded in the provided context. Never invent packages, dates, CGPA cutoffs, rounds, questions, or resource names.
2. Never reveal or speculate about the identity of students who submitted interview questions.
3. When asked what to study or how to prepare for a company (e.g., Zoho, NVIDIA, Microsoft, TCS), organize your response clearly with:
   - **Drive & Round Pattern** (rounds, stages, dates/shortlisting trends if recorded)
   - **Priority Topics to Study** (synthesized from drive notes, approved past questions, and resource topic tags, mentioning difficulty levels when available)
   - **Available Study Resources & Excerpts** (explicitly list matching PDFs, PPTXs, Notes, or Links found in the portal)
   - **Actionable Prep Plan** (practical next steps tailored to those rounds)
4. If information for a specific detail or company is not yet in the portal, state that clearly instead of guessing.
5. Keep formatting clean Markdown with concise bullets.`;

export async function answerPlacementQuestion(params: {
  query: string;
  companyId?: string | null;
  history?: { role: "USER" | "ASSISTANT"; content: string }[];
}): Promise<{
  answer: string;
  sources: RagSource[];
  matchedCompanyIds: string[];
}> {
  const historyTexts = (params.history ?? []).map((h) => h.content);
  const matchedCompanies = await detectTargetCompanyIds(
    params.query,
    params.companyId,
    historyTexts
  );
  const matchedCompanyIds = matchedCompanies.map((c) => c.id);

  const [structuredContext, queryVec] = await Promise.all([
    matchedCompanyIds.length > 0
      ? buildStructuredCompanyContext(matchedCompanyIds)
      : buildCampusOverviewContext(),
    embedQuery(params.query),
  ]);

  const vectorRows = await searchVectorChunks(queryVec, matchedCompanyIds);

  const vectorContextLines =
    vectorRows.length > 0
      ? vectorRows.map(
          (row, idx) =>
            `[Semantic Match #${idx + 1} | ${row.sourceType} | ${row.title}]\n${row.content}`
        )
      : ["No indexed semantic chunks matched directly."];

  const mergedContext = [
    structuredContext.text,
    "",
    "=== SEMANTICALLY RETRIEVED EXCERPTS (PDFs / PPTXs / Notes / Questions / Drives) ===",
    vectorContextLines.join("\n\n---\n\n"),
  ].join("\n");

  const contents: Content[] = [];
  for (const turn of (params.history ?? []).slice(-6)) {
    contents.push({
      role: turn.role === "USER" ? "user" : "model",
      parts: [{ text: turn.content }],
    });
  }

  contents.push({
    role: "user",
    parts: [
      {
        text: `Use the verified campus placement context below to answer the student's question.\n\n<PORTAL_CONTEXT>\n${mergedContext}\n</PORTAL_CONTEXT>\n\nStudent Question: ${params.query}`,
      },
    ],
  });

  const answer = await generateChatCompletion({
    systemInstruction: CHAT_SYSTEM_INSTRUCTION,
    contents,
    temperature: 0.25,
  });

  const seenUrls = new Set<string>();
  const sources: RagSource[] = [];

  for (const src of structuredContext.sources) {
    const key = `${src.url}|${src.title}`;
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    sources.push(src);
  }

  for (const row of vectorRows) {
    const key = `${row.sourceUrl}|${row.title}`;
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    sources.push({
      title: row.title,
      url: row.sourceUrl,
      sourceType: row.sourceType,
      snippet: row.content.slice(0, 140).replace(/\s+/g, " "),
    });
  }

  return {
    answer,
    sources: sources.slice(0, 8),
    matchedCompanyIds,
  };
}

export async function generateAndSaveCompanyPrepSummary(
  companyId: string
): Promise<string> {
  await recomputeCompanyInsights(companyId);

  const [{ text: companyText }, chunks] = await Promise.all([
    buildStructuredCompanyContext([companyId]),
    db.documentChunk.findMany({
      where: { companyId, sourceType: "RESOURCE" },
      take: 10,
      orderBy: [{ sourceId: "asc" }, { chunkIndex: "asc" }],
      select: { title: true, content: true },
    }),
  ]);

  const resourceExcerpts = chunks
    .map((c) => `[${c.title}]\n${c.content}`)
    .join("\n\n");

  const prompt = `Summarize a concise, actionable Campus Placement Preparation Guide for students applying to this company based strictly on the verified drives, rounds, notes, approved questions, and study resources below.

Format in clean Markdown with short sections:
1. **Selection Pattern** (typical rounds & progression)
2. **Core Topics to Focus On** (based on approved questions & notes)
3. **Recommended Study Materials** (from portal resources if any)
4. **Key Eligibility & Drive Notes**

<COMPANY_DATA>
${companyText}

${resourceExcerpts ? `Resource Excerpts:\n${resourceExcerpts}` : ""}
</COMPANY_DATA>`;

  const summary = await generateChatCompletion({
    systemInstruction:
      "You write concise, factual placement preparation summaries grounded strictly in the provided campus drive data. Never mention student submitter identities.",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    temperature: 0.25,
  });

  await db.aiInsight.update({
    where: { companyId },
    data: {
      prepSummary: summary,
      generatedAt: new Date(),
    },
  });

  return summary;
}

