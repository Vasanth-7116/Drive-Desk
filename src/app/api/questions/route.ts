import { NextResponse } from "next/server";
import { Difficulty, RoundType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { recomputeCompanyInsights } from "@/lib/insights";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const driveId = typeof body.driveId === "string" ? body.driveId : "";
  const roundId = typeof body.roundId === "string" ? body.roundId : "";
  const newRoundNumber = Number(body.roundNumber);
  const newRoundType = typeof body.roundType === "string" ? body.roundType : "";
  const newRoundDescription =
    typeof body.roundDescription === "string" ? body.roundDescription.trim() : "";

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const difficulty = typeof body.difficulty === "string" ? body.difficulty : "MEDIUM";
  const rawTags = typeof body.topicTags === "string" ? body.topicTags : "";

  if (!driveId || !text) {
    return NextResponse.json(
      { error: "Drive and question text are required" },
      { status: 400 }
    );
  }

  if (!["EASY", "MEDIUM", "HARD"].includes(difficulty)) {
    return NextResponse.json({ error: "Invalid difficulty" }, { status: 400 });
  }

  const drive = await db.drive.findUnique({
    where: { id: driveId },
    select: { id: true, companyId: true },
  });
  if (!drive) {
    return NextResponse.json({ error: "Drive not found" }, { status: 404 });
  }

  let targetRoundId = roundId;

  if (!targetRoundId) {
    const validRoundTypes = ["APTITUDE", "CODING", "TECHNICAL", "HR", "GD", "OTHER"];
    if (!Number.isInteger(newRoundNumber) || newRoundNumber < 1 || newRoundNumber > 15) {
      return NextResponse.json(
        { error: "Please select an existing round or enter a valid round number (1-15)" },
        { status: 400 }
      );
    }
    if (!validRoundTypes.includes(newRoundType)) {
      return NextResponse.json({ error: "Invalid round type" }, { status: 400 });
    }

    const round = await db.round.upsert({
      where: {
        driveId_roundNumber: {
          driveId: drive.id,
          roundNumber: newRoundNumber,
        },
      },
      update: {},
      create: {
        driveId: drive.id,
        roundNumber: newRoundNumber,
        type: newRoundType as RoundType,
        description: newRoundDescription || null,
      },
    });
    targetRoundId = round.id;
  }

  const topicTags = rawTags
    .split(",")
    .map((t: string) => t.trim())
    .filter(Boolean);

  const autoApprove = user.role === "ADMIN" || user.role === "MODERATOR";

  const question = await db.question.create({
    data: {
      roundId: targetRoundId,
      text,
      difficulty: difficulty as Difficulty,
      topicTags,
      submittedById: user.id,
      status: autoApprove ? "APPROVED" : "PENDING",
    },
  });

  if (autoApprove) {
    await recomputeCompanyInsights(drive.companyId);
  }

  return NextResponse.json({ question }, { status: 201 });
}
