import { Prisma, RagSourceType } from "@prisma/client";
import { db } from "@/lib/db";
import {
  DIFFICULTY_LABELS,
  DRIVE_STATUS_LABELS,
  formatDate,
  PLACEMENT_TYPE_LABELS,
  ROUND_STATUS_LABELS,
  ROUND_TYPE_LABELS,
} from "@/lib/format";
import { downloadPlacementMaterialBuffer } from "@/lib/storage";
import { chunkText, extractPdfText, extractPptxText } from "./extract";
import { embedTexts } from "./gemini";

interface ChunkWriteInput {
  content: string;
  metadata?: Prisma.InputJsonValue;
}

export function toPgVectorLiteral(values: number[]): string {
  return `[${values.map((v) => (Number.isFinite(v) ? v : 0)).join(",")}]`;
}

export async function removeSourceChunks(
  sourceType: RagSourceType,
  sourceId: string
): Promise<void> {
  await db.documentChunk.deleteMany({
    where: { sourceType, sourceId },
  });
}

async function replaceSourceChunks(params: {
  sourceType: RagSourceType;
  sourceId: string;
  companyId: string | null;
  driveId: string | null;
  title: string;
  sourceUrl: string;
  chunks: ChunkWriteInput[];
}): Promise<number> {
  if (params.chunks.length === 0) {
    await removeSourceChunks(params.sourceType, params.sourceId);
    return 0;
  }

  const embeddings = await embedTexts(
    params.chunks.map((c) => c.content),
    "RETRIEVAL_DOCUMENT"
  );

  await db.$transaction(async (tx) => {
    await tx.documentChunk.deleteMany({
      where: { sourceType: params.sourceType, sourceId: params.sourceId },
    });

    for (let i = 0; i < params.chunks.length; i += 1) {
      const chunk = params.chunks[i];
      const vec = embeddings[i];
      const created = await tx.documentChunk.create({
        data: {
          sourceType: params.sourceType,
          sourceId: params.sourceId,
          companyId: params.companyId,
          driveId: params.driveId,
          title: params.title,
          sourceUrl: params.sourceUrl,
          chunkIndex: i,
          content: chunk.content,
          metadata: chunk.metadata ?? Prisma.JsonNull,
        },
        select: { id: true },
      });

      await tx.$executeRawUnsafe(
        'UPDATE "DocumentChunk" SET "embedding" = $1::extensions.vector WHERE "id" = $2',
        toPgVectorLiteral(vec),
        created.id
      );
    }
  });

  return params.chunks.length;
}

export async function indexDrive(driveId: string): Promise<number> {
  const drive = await db.drive.findUnique({
    where: { id: driveId },
    include: {
      company: true,
      eligibleDepartments: {
        include: { department: { select: { code: true, name: true } } },
      },
      rounds: {
        orderBy: { roundNumber: "asc" },
        include: {
          questions: {
            where: { status: "APPROVED" },
            select: { topicTags: true, difficulty: true },
          },
        },
      },
    },
  });

  if (!drive) {
    await removeSourceChunks("DRIVE", driveId);
    return 0;
  }

  const depts =
    drive.eligibleDepartments.length > 0
      ? drive.eligibleDepartments.map((d) => d.department.code).join(", ")
      : "All Departments";

  const lines: string[] = [
    `Company: ${drive.company.name}`,
    drive.company.description ? `Company Overview: ${drive.company.description}` : "",
    `Drive Role: ${drive.roleTitle}`,
    `Stage / Status: ${DRIVE_STATUS_LABELS[drive.status] ?? drive.status}`,
    `Drive Date: ${formatDate(drive.driveDate)}`,
    drive.registrationDeadline
      ? `Registration Deadline: ${formatDate(drive.registrationDeadline)}`
      : "",
    `Placement Type: ${PLACEMENT_TYPE_LABELS[drive.placementType] ?? drive.placementType}`,
    drive.package ? `Package (CTC): ${drive.package}` : "",
    drive.stipend ? `Stipend: ${drive.stipend}` : "",
    drive.internshipDuration ? `Internship Duration: ${drive.internshipDuration}` : "",
    drive.eligibleBatch ? `Eligible Batch: ${drive.eligibleBatch}` : "",
    `Eligible Departments: ${depts}`,
    `Minimum CGPA: ${drive.minCgpa > 0 ? drive.minCgpa : "No minimum CGPA cutoff"}`,
    `Active Arrears Allowed: ${drive.arrearsAllowed ? "Yes" : "No"}`,
    drive.studentsPlaced !== null ? `Students Placed: ${drive.studentsPlaced}` : "",
    drive.offerDetails ? `Offer Details: ${drive.offerDetails}` : "",
    drive.notes ? `Drive Notes & Prep Guidance: ${drive.notes}` : "",
  ].filter(Boolean);

  if (drive.rounds.length > 0) {
    lines.push("", "Selection Rounds:");
    for (const round of drive.rounds) {
      const roundLabel = ROUND_TYPE_LABELS[round.type] ?? round.type;
      const statusLabel = ROUND_STATUS_LABELS[round.status] ?? round.status;
      const parts = [
        `Round ${round.roundNumber} (${roundLabel}) - Status: ${statusLabel}`,
      ];
      if (round.roundDate) parts.push(`Date: ${formatDate(round.roundDate)}`);
      if (round.shortlistedCount !== null) {
        parts.push(`Shortlisted: ${round.shortlistedCount} students`);
      }
      if (round.description) parts.push(`Details: ${round.description}`);

      const topicSet = new Set<string>();
      for (const q of round.questions) {
        for (const tag of q.topicTags) {
          if (tag.trim()) topicSet.add(tag.trim());
        }
      }
      if (topicSet.size > 0) {
        parts.push(`Topics asked: ${Array.from(topicSet).join(", ")}`);
      }
      lines.push(`- ${parts.join(" | ")}`);
    }
  }

  const driveYear = new Date(drive.driveDate).getFullYear();
  const title = `${drive.company.name} — ${drive.roleTitle} (${driveYear}, ${DRIVE_STATUS_LABELS[drive.status] ?? drive.status})`;
  const textChunks = chunkText(lines.join("\n"), { maxChars: 950, overlap: 140 });

  return replaceSourceChunks({
    sourceType: "DRIVE",
    sourceId: drive.id,
    companyId: drive.companyId,
    driveId: drive.id,
    title,
    sourceUrl: `/drives/${drive.id}`,
    chunks: textChunks.map((content) => ({
      content,
      metadata: {
        companyName: drive.company.name,
        roleTitle: drive.roleTitle,
        status: drive.status,
        driveYear,
      },
    })),
  });
}

export async function indexQuestion(questionId: string): Promise<number> {
  const question = await db.question.findUnique({
    where: { id: questionId },
    include: {
      round: {
        include: {
          drive: {
            include: {
              company: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!question || question.status !== "APPROVED") {
    await removeSourceChunks("QUESTION", questionId);
    return 0;
  }

  const { round } = question;
  const { drive } = round;
  const driveYear = new Date(drive.driveDate).getFullYear();
  const roundLabel = ROUND_TYPE_LABELS[round.type] ?? round.type;
  const difficultyLabel = DIFFICULTY_LABELS[question.difficulty] ?? question.difficulty;

  const header = [
    `Company: ${drive.company.name}`,
    `Drive: ${drive.roleTitle} (${driveYear}, ${DRIVE_STATUS_LABELS[drive.status] ?? drive.status})`,
    `Round ${round.roundNumber}: ${roundLabel}`,
    `Difficulty: ${difficultyLabel}`,
    question.topicTags.length > 0 ? `Topics: ${question.topicTags.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const fullText = `${header}\nInterview Question:\n${question.text}`;
  const textChunks = chunkText(fullText, { maxChars: 900, overlap: 120 });

  return replaceSourceChunks({
    sourceType: "QUESTION",
    sourceId: question.id,
    companyId: drive.companyId,
    driveId: drive.id,
    title: `${drive.company.name} — R${round.roundNumber} ${roundLabel} Question (${driveYear})`,
    sourceUrl: `/drives/${drive.id}`,
    chunks: textChunks.map((content) => ({
      content,
      metadata: {
        companyName: drive.company.name,
        roundNumber: round.roundNumber,
        roundType: round.type,
        difficulty: question.difficulty,
        topicTags: question.topicTags,
        driveYear,
      },
    })),
  });
}

export async function indexResource(resourceId: string): Promise<number> {
  const resource = await db.resource.findUnique({
    where: { id: resourceId },
    include: {
      company: { select: { id: true, name: true } },
    },
  });

  if (!resource) {
    await removeSourceChunks("RESOURCE", resourceId);
    return 0;
  }

  const headerLines = [
    `Company: ${resource.company.name}`,
    `Study Resource Title: ${resource.title}`,
    `Resource Type: ${resource.type}`,
    resource.topicTags.length > 0 ? `Topics: ${resource.topicTags.join(", ")}` : "",
    resource.fileName ? `File Name: ${resource.fileName}` : "",
    resource.url ? `Reference URL: ${resource.url}` : "",
  ].filter(Boolean);

  const header = headerLines.join("\n");
  let extractedBody = "";

  if (resource.content?.trim()) {
    extractedBody = resource.content.trim();
  } else if (
    resource.filePath &&
    (resource.type === "PDF" || resource.type === "PPTX")
  ) {
    try {
      const buffer = await downloadPlacementMaterialBuffer(resource.filePath);
      extractedBody =
        resource.type === "PDF"
          ? await extractPdfText(buffer)
          : await extractPptxText(buffer);
    } catch (err) {
      console.warn(
        `[RAG] Could not extract ${resource.type} text for resource ${resource.id}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  const rawChunks = extractedBody
    ? chunkText(extractedBody, { maxChars: 800, overlap: 120 })
    : [header];

  const chunkInputs: ChunkWriteInput[] = rawChunks.map((bodySlice, idx) => ({
    content: extractedBody
      ? `${header}\n\nExcerpt (${idx + 1}/${rawChunks.length}):\n${bodySlice}`
      : bodySlice,
    metadata: {
      companyName: resource.company.name,
      resourceType: resource.type,
      topicTags: resource.topicTags,
      fileName: resource.fileName,
    },
  }));

  return replaceSourceChunks({
    sourceType: "RESOURCE",
    sourceId: resource.id,
    companyId: resource.companyId,
    driveId: null,
    title: `${resource.company.name} — ${resource.title} (${resource.type})`,
    sourceUrl: `/companies/${resource.companyId}?tab=resources`,
    chunks: chunkInputs,
  });
}

export async function reindexCompanyDrives(companyId: string): Promise<void> {
  const drives = await db.drive.findMany({
    where: { companyId },
    select: { id: true },
  });
  for (const drive of drives) {
    await indexDrive(drive.id);
  }
}

export async function reindexAllContent(): Promise<{
  drives: number;
  questions: number;
  resources: number;
  chunks: number;
  errors: string[];
}> {
  const [drives, questions, resources] = await Promise.all([
    db.drive.findMany({ select: { id: true } }),
    db.question.findMany({ select: { id: true, status: true } }),
    db.resource.findMany({ select: { id: true } }),
  ]);

  let totalChunks = 0;
  let driveCount = 0;
  let questionCount = 0;
  let resourceCount = 0;
  const errors: string[] = [];

  for (const drive of drives) {
    try {
      totalChunks += await indexDrive(drive.id);
      driveCount += 1;
    } catch (err) {
      errors.push(
        `Drive ${drive.id}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  for (const q of questions) {
    try {
      const count = await indexQuestion(q.id);
      totalChunks += count;
      if (q.status === "APPROVED") questionCount += 1;
    } catch (err) {
      errors.push(
        `Question ${q.id}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  for (const res of resources) {
    try {
      totalChunks += await indexResource(res.id);
      resourceCount += 1;
    } catch (err) {
      errors.push(
        `Resource ${res.id}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  return {
    drives: driveCount,
    questions: questionCount,
    resources: resourceCount,
    chunks: totalChunks,
    errors,
  };
}

