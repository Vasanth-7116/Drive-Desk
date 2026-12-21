import { NextResponse } from "next/server";
import { DriveStatus, PlacementType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { indexDrive, removeSourceChunks } from "@/lib/rag";
import { invalidateDriveCache } from "@/lib/cache-tags";

const ALLOWED_TRANSITIONS: Record<DriveStatus, DriveStatus[]> = {
  UPCOMING: ["UPCOMING", "ONGOING"],
  ONGOING: ["ONGOING", "COMPLETED"],
  COMPLETED: ["COMPLETED", "ONGOING"],
};

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  const existing = await db.drive.findUnique({
    where: { id },
    include: { rounds: { orderBy: { roundNumber: "asc" } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Drive not found" }, { status: 404 });
  }

  let nextStatus: DriveStatus = existing.status;
  if (typeof body.status === "string") {
    if (!["UPCOMING", "ONGOING", "COMPLETED"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid drive status" }, { status: 400 });
    }
    const requestedStatus = body.status as DriveStatus;
    if (!ALLOWED_TRANSITIONS[existing.status].includes(requestedStatus)) {
      return NextResponse.json(
        {
          error:
            "Drives cannot skip stages or move back to Upcoming (Upcoming → Ongoing → Past, or reopen Past → Ongoing).",
        },
        { status: 400 }
      );
    }
    nextStatus = requestedStatus;
  }

  const nextRoleTitle =
    typeof body.roleTitle === "string" ? body.roleTitle.trim() : existing.roleTitle;
  const nextPackage =
    body.package !== undefined ? String(body.package).trim() || null : existing.package;
  const nextStipend =
    body.stipend !== undefined ? String(body.stipend).trim() || null : existing.stipend;
  const nextOfferDetails =
    body.offerDetails !== undefined
      ? String(body.offerDetails).trim() || null
      : existing.offerDetails;

  let nextStudentsPlaced = existing.studentsPlaced;
  if (body.studentsPlaced !== undefined) {
    if (body.studentsPlaced === "" || body.studentsPlaced === null) {
      nextStudentsPlaced = null;
    } else {
      const parsed = Number(body.studentsPlaced);
      if (!Number.isInteger(parsed) || parsed < 0) {
        return NextResponse.json(
          { error: "Students placed must be a non-negative whole number." },
          { status: 400 }
        );
      }
      nextStudentsPlaced = parsed;
    }
  }

  // Enforce all rounds completed before transitioning ONGOING -> COMPLETED
  if (existing.status === "ONGOING" && nextStatus === "COMPLETED") {
    if (existing.rounds.length === 0) {
      return NextResponse.json(
        {
          error:
            "Add and complete at least one round in Manage Rounds before completing the drive.",
        },
        { status: 400 }
      );
    }

    const incompleteRounds = existing.rounds.filter(
      (r) => r.status !== "COMPLETED"
    );
    if (incompleteRounds.length > 0) {
      const roundList = incompleteRounds
        .map((r) => `Round ${r.roundNumber}`)
        .join(", ");
      return NextResponse.json(
        {
          error: `Cannot complete drive until all rounds are Completed. Still pending: ${roundList}.`,
        },
        { status: 400 }
      );
    }
  }

  // Enforce final details whenever transitioning to or updating a COMPLETED drive
  if (nextStatus === "COMPLETED") {
    if (
      nextStudentsPlaced === null ||
      !nextRoleTitle ||
      (!nextPackage && !nextStipend) ||
      !nextOfferDetails
    ) {
      return NextResponse.json(
        {
          error:
            "Completing a drive requires final details: role title, students placed, package/stipend, and offer details.",
        },
        { status: 400 }
      );
    }
  }

  const placementType =
    typeof body.placementType === "string" &&
    ["INTERNSHIP", "FULL_TIME", "INTERN_PPO"].includes(body.placementType)
      ? (body.placementType as PlacementType)
      : existing.placementType;

  const departmentIds: string[] | null = Array.isArray(body.departmentIds)
    ? body.departmentIds.filter((d: unknown) => typeof d === "string")
    : null;

  const updated = await db.$transaction(async (tx) => {
    if (departmentIds !== null) {
      await tx.driveDepartment.deleteMany({ where: { driveId: id } });
      if (departmentIds.length > 0) {
        await tx.driveDepartment.createMany({
          data: departmentIds.map((departmentId) => ({
            driveId: id,
            departmentId,
          })),
        });
      }
    }

    return tx.drive.update({
      where: { id },
      data: {
        roleTitle: nextRoleTitle || existing.roleTitle,
        driveDate:
          typeof body.driveDate === "string" && body.driveDate
            ? new Date(body.driveDate)
            : existing.driveDate,
        registrationDeadline:
          body.registrationDeadline !== undefined
            ? body.registrationDeadline
              ? new Date(body.registrationDeadline)
              : null
            : existing.registrationDeadline,
        status: nextStatus,
        placementType,
        package: nextPackage,
        stipend: nextStipend,
        internshipDuration:
          body.internshipDuration !== undefined
            ? String(body.internshipDuration).trim() || null
            : existing.internshipDuration,
        studentsPlaced: nextStudentsPlaced,
        offerDetails: nextOfferDetails,
        eligibleBatch:
          body.eligibleBatch !== undefined
            ? String(body.eligibleBatch).trim() || null
            : existing.eligibleBatch,
        minCgpa:
          body.minCgpa !== undefined && body.minCgpa !== ""
            ? Number(body.minCgpa)
            : existing.minCgpa,
        arrearsAllowed:
          body.arrearsAllowed !== undefined
            ? Boolean(body.arrearsAllowed)
            : existing.arrearsAllowed,
        notes:
          body.notes !== undefined
            ? String(body.notes).trim() || null
            : existing.notes,
      },
    });
  });

  await indexDrive(id).catch((err) =>
    console.warn("[RAG_SYNC] Failed to re-index updated drive:", err)
  );
  invalidateDriveCache();

  return NextResponse.json({ drive: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const rounds = await db.round.findMany({
    where: { driveId: id },
    select: { questions: { select: { id: true } } },
  });
  await db.drive.delete({ where: { id } });
  await Promise.allSettled([
    removeSourceChunks("DRIVE", id),
    ...rounds.flatMap((r) =>
      r.questions.map((q) => removeSourceChunks("QUESTION", q.id))
    ),
  ]);
  invalidateDriveCache();
  return NextResponse.json({ deleted: true });
}
