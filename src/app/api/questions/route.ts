import { NextResponse } from "next/server";
import { Difficulty } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { recomputeCompanyInsights } from "@/lib/insights";
import { checkDriveSubmissionEligibility } from "@/lib/eligibility";
import { indexDrive, indexQuestion } from "@/lib/rag";
import { invalidateQuestionCache } from "@/lib/cache-tags";
import { revalidateTag } from "next/cache";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin accounts cannot submit student interview questions." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const driveId = typeof body.driveId === "string" ? body.driveId : "";
  const roundId = typeof body.roundId === "string" ? body.roundId : "";
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const difficulty =
    typeof body.difficulty === "string" ? body.difficulty : "MEDIUM";
  const rawTags = typeof body.topicTags === "string" ? body.topicTags : "";

  if (!driveId || !roundId || !text) {
    return NextResponse.json(
      { error: "Drive, round, and question text are required" },
      { status: 400 }
    );
  }

  if (!["EASY", "MEDIUM", "HARD"].includes(difficulty)) {
    return NextResponse.json({ error: "Invalid difficulty" }, { status: 400 });
  }

  const drive = await db.drive.findUnique({
    where: { id: driveId },
    select: {
      id: true,
      companyId: true,
      status: true,
      eligibleBatch: true,
      eligibleDepartments: {
        select: {
          departmentId: true,
          department: { select: { code: true } },
        },
      },
    },
  });
  if (!drive) {
    return NextResponse.json({ error: "Drive not found" }, { status: 404 });
  }

  const eligibility = checkDriveSubmissionEligibility(
    {
      departmentId: user.departmentId,
      departmentCode: user.department?.code ?? null,
      year: user.year,
    },
    drive
  );

  if (!eligibility.eligible) {
    return NextResponse.json(
      {
        error:
          eligibility.reason ??
          "You are not eligible to submit questions for this drive.",
      },
      { status: drive.status !== "COMPLETED" ? 400 : 403 }
    );
  }

  const round = await db.round.findFirst({
    where: { id: roundId, driveId: drive.id },
    select: { id: true },
  });
  if (!round) {
    return NextResponse.json(
      { error: "Selected round does not exist for this drive." },
      { status: 400 }
    );
  }

  const topicTags = rawTags
    .split(",")
    .map((t: string) => t.trim())
    .filter(Boolean);

  const autoApprove = user.role === "MODERATOR";

  const question = await db.question.create({
    data: {
      roundId: round.id,
      text,
      difficulty: difficulty as Difficulty,
      topicTags,
      submittedById: user.id,
      status: autoApprove ? "APPROVED" : "PENDING",
    },
  });

  if (autoApprove) {
    await recomputeCompanyInsights(drive.companyId);
    await Promise.allSettled([
      indexQuestion(question.id),
      indexDrive(drive.id),
    ]);
    invalidateQuestionCache();
  } else {
    revalidateTag("moderation", { expire: 0 });
  }

  return NextResponse.json({ question }, { status: 201 });
}
