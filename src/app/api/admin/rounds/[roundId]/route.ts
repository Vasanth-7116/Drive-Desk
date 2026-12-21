import { NextResponse } from "next/server";
import { RoundStatus, RoundType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { indexDrive, removeSourceChunks } from "@/lib/rag";
import { invalidateDriveCache } from "@/lib/cache-tags";

const VALID_ROUND_TYPES = ["APTITUDE", "CODING", "TECHNICAL", "HR", "GD", "OTHER"];
const VALID_ROUND_STATUSES = ["UPCOMING", "IN_PROGRESS", "COMPLETED"];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ roundId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { roundId } = await params;
  const existing = await db.round.findUnique({ where: { id: roundId } });
  if (!existing) {
    return NextResponse.json({ error: "Round not found" }, { status: 404 });
  }

  const body = await request.json();

  const nextType =
    typeof body.type === "string" && VALID_ROUND_TYPES.includes(body.type)
      ? (body.type as RoundType)
      : existing.type;

  const nextStatus =
    typeof body.status === "string" && VALID_ROUND_STATUSES.includes(body.status)
      ? (body.status as RoundStatus)
      : existing.status;

  const nextRoundDate =
    body.roundDate !== undefined
      ? body.roundDate
        ? new Date(body.roundDate)
        : null
      : existing.roundDate;

  const nextDescription =
    body.description !== undefined
      ? String(body.description).trim() || null
      : existing.description;

  let nextShortlisted = existing.shortlistedCount;
  if (body.shortlistedCount !== undefined) {
    if (body.shortlistedCount === "" || body.shortlistedCount === null) {
      nextShortlisted = null;
    } else {
      const parsed = Number(body.shortlistedCount);
      if (!Number.isInteger(parsed) || parsed < 0) {
        return NextResponse.json(
          { error: "Shortlisted count must be a non-negative whole number." },
          { status: 400 }
        );
      }
      nextShortlisted = parsed;
    }
  }

  const updated = await db.$transaction(async (tx) => {
    const round = await tx.round.update({
      where: { id: roundId },
      data: {
        type: nextType,
        status: nextStatus,
        roundDate: nextRoundDate,
        shortlistedCount: nextShortlisted,
        description: nextDescription,
      },
    });

    await tx.drive.update({
      where: { id: existing.driveId },
      data: { updatedAt: new Date() },
    });

    return round;
  });

  await indexDrive(existing.driveId).catch((err) =>
    console.warn("[RAG_SYNC] Failed to re-index drive after updating round:", err)
  );
  invalidateDriveCache();

  return NextResponse.json({ round: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ roundId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { roundId } = await params;
  const existing = await db.round.findUnique({
    where: { id: roundId },
    include: { questions: { select: { id: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Round not found" }, { status: 404 });
  }

  await db.$transaction(async (tx) => {
    await tx.round.delete({ where: { id: roundId } });
    await tx.drive.update({
      where: { id: existing.driveId },
      data: { updatedAt: new Date() },
    });
  });

  await Promise.allSettled([
    indexDrive(existing.driveId),
    ...existing.questions.map((q) => removeSourceChunks("QUESTION", q.id)),
  ]);
  invalidateDriveCache();

  return NextResponse.json({ deleted: true });
}
