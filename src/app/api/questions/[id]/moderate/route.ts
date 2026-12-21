import { after, NextResponse } from "next/server";
import { Difficulty, ModerationStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { recomputeCompanyInsights } from "@/lib/insights";
import { indexDrive, indexQuestion, removeSourceChunks } from "@/lib/rag";
import { invalidateQuestionCache } from "@/lib/cache-tags";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "MODERATOR" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const status = typeof body.status === "string" ? body.status : "";
  const difficulty = typeof body.difficulty === "string" ? body.difficulty : undefined;
  const rawTags = typeof body.topicTags === "string" ? body.topicTags : undefined;

  if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const existing = await db.question.findUnique({
    where: { id },
    include: {
      round: {
        include: {
          drive: { select: { companyId: true } },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const updated = await db.question.update({
    where: { id },
    data: {
      status: status as ModerationStatus,
      ...(difficulty && ["EASY", "MEDIUM", "HARD"].includes(difficulty)
        ? { difficulty: difficulty as Difficulty }
        : {}),
      ...(rawTags !== undefined
        ? {
            topicTags: rawTags
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean),
          }
        : {}),
    },
  });

  invalidateQuestionCache();

  after(async () => {
    await recomputeCompanyInsights(existing.round.drive.companyId).catch((err) =>
      console.warn("[INSIGHTS_SYNC] Failed to recompute insights:", err)
    );
    await Promise.allSettled([
      indexQuestion(id),
      indexDrive(existing.round.driveId),
    ]);
  });

  return NextResponse.json({ question: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "MODERATOR" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.question.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  if (existing.status !== "REJECTED") {
    return NextResponse.json(
      { error: "Only rejected questions can be deleted permanently." },
      { status: 400 }
    );
  }

  await db.question.delete({ where: { id } });
  invalidateQuestionCache();

  after(async () => {
    await removeSourceChunks("QUESTION", id).catch((err) =>
      console.warn("[RAG_SYNC] Failed to clean deleted question chunks:", err)
    );
  });

  return NextResponse.json({ deleted: true });
}
