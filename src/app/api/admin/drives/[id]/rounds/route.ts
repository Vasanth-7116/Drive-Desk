import { NextResponse } from "next/server";
import { RoundStatus, RoundType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { indexDrive } from "@/lib/rag";
import { invalidateDriveCache } from "@/lib/cache-tags";

const VALID_ROUND_TYPES = ["APTITUDE", "CODING", "TECHNICAL", "HR", "GD", "OTHER"];
const VALID_ROUND_STATUSES = ["UPCOMING", "IN_PROGRESS", "COMPLETED"];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: driveId } = await params;
  const drive = await db.drive.findUnique({ where: { id: driveId } });
  if (!drive) {
    return NextResponse.json({ error: "Drive not found" }, { status: 404 });
  }

  const body = await request.json();
  const roundNumber = Number(body.roundNumber);
  const type = typeof body.type === "string" ? body.type : "";
  const status =
    typeof body.status === "string" && VALID_ROUND_STATUSES.includes(body.status)
      ? (body.status as RoundStatus)
      : RoundStatus.UPCOMING;
  const roundDate =
    typeof body.roundDate === "string" && body.roundDate
      ? new Date(body.roundDate)
      : null;
  const description =
    typeof body.description === "string" ? body.description.trim() || null : null;

  let shortlistedCount: number | null = null;
  if (
    body.shortlistedCount !== undefined &&
    body.shortlistedCount !== null &&
    body.shortlistedCount !== ""
  ) {
    const parsed = Number(body.shortlistedCount);
    if (!Number.isInteger(parsed) || parsed < 0) {
      return NextResponse.json(
        { error: "Shortlisted count must be a non-negative whole number." },
        { status: 400 }
      );
    }
    shortlistedCount = parsed;
  }

  if (!Number.isInteger(roundNumber) || roundNumber < 1 || roundNumber > 20) {
    return NextResponse.json(
      { error: "Round number must be an integer between 1 and 20." },
      { status: 400 }
    );
  }
  if (!VALID_ROUND_TYPES.includes(type)) {
    return NextResponse.json({ error: "Invalid round type" }, { status: 400 });
  }

  const duplicate = await db.round.findUnique({
    where: {
      driveId_roundNumber: { driveId, roundNumber },
    },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: `Round ${roundNumber} already exists for this drive.` },
      { status: 409 }
    );
  }

  const round = await db.$transaction(async (tx) => {
    const created = await tx.round.create({
      data: {
        driveId,
        roundNumber,
        type: type as RoundType,
        status,
        roundDate,
        shortlistedCount,
        description,
      },
    });

    await tx.drive.update({
      where: { id: driveId },
      data: { updatedAt: new Date() },
    });

    return created;
  });

  await indexDrive(driveId).catch((err) =>
    console.warn("[RAG_SYNC] Failed to re-index drive after adding round:", err)
  );
  invalidateDriveCache();

  return NextResponse.json({ round }, { status: 201 });
}
