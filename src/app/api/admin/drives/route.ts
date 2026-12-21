import { NextResponse } from "next/server";
import { DriveStatus, PlacementType, RoundType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { indexDrive } from "@/lib/rag";
import { invalidateDriveCache } from "@/lib/cache-tags";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  const roleTitle = typeof body.roleTitle === "string" ? body.roleTitle.trim() : "";
  const driveDateRaw = typeof body.driveDate === "string" ? body.driveDate : "";
  const regDeadlineRaw =
    typeof body.registrationDeadline === "string" ? body.registrationDeadline : "";
  if (body.status && body.status !== "UPCOMING") {
    return NextResponse.json(
      { error: "New drives must start in the Upcoming stage (Upcoming → Ongoing → Past)." },
      { status: 400 }
    );
  }
  const status = DriveStatus.UPCOMING;
  const placementType = ["INTERNSHIP", "FULL_TIME", "INTERN_PPO"].includes(
    body.placementType
  )
    ? (body.placementType as PlacementType)
    : PlacementType.FULL_TIME;
  const pkg = typeof body.package === "string" ? body.package.trim() : "";
  const stipend = typeof body.stipend === "string" ? body.stipend.trim() : "";
  const internshipDuration =
    typeof body.internshipDuration === "string" ? body.internshipDuration.trim() : "";
  const eligibleBatch =
    typeof body.eligibleBatch === "string" ? body.eligibleBatch.trim() : "";
  const studentsPlaced =
    body.studentsPlaced !== undefined &&
    body.studentsPlaced !== null &&
    body.studentsPlaced !== ""
      ? Number(body.studentsPlaced)
      : null;
  const minCgpa =
    body.minCgpa !== undefined && body.minCgpa !== null && body.minCgpa !== ""
      ? Number(body.minCgpa)
      : 0;
  const arrearsAllowed = Boolean(body.arrearsAllowed);
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  const departmentIds: string[] = Array.isArray(body.departmentIds)
    ? body.departmentIds.filter((id: unknown) => typeof id === "string")
    : [];

  const roundsInput: { roundNumber: number; type: string; description?: string }[] =
    Array.isArray(body.rounds) ? body.rounds : [];

  if (!companyId || !roleTitle || !driveDateRaw) {
    return NextResponse.json(
      { error: "Company, role title, and drive date are required" },
      { status: 400 }
    );
  }

  const validRoundTypes = ["APTITUDE", "CODING", "TECHNICAL", "HR", "GD", "OTHER"];

  const drive = await db.drive.create({
    data: {
      companyId,
      roleTitle,
      driveDate: new Date(driveDateRaw),
      registrationDeadline: regDeadlineRaw ? new Date(regDeadlineRaw) : null,
      status,
      placementType,
      package: pkg || null,
      stipend: stipend || null,
      internshipDuration: internshipDuration || null,
      eligibleBatch: eligibleBatch || null,
      studentsPlaced:
        studentsPlaced !== null && !Number.isNaN(studentsPlaced)
          ? studentsPlaced
          : null,
      minCgpa: Number.isNaN(minCgpa) ? 0 : minCgpa,
      arrearsAllowed,
      notes: notes || null,
      eligibleDepartments: {
        create: departmentIds.map((departmentId) => ({ departmentId })),
      },
      rounds: {
        create: roundsInput
          .filter(
            (r) =>
              Number.isInteger(r.roundNumber) &&
              r.roundNumber > 0 &&
              validRoundTypes.includes(r.type)
          )
          .map((r) => ({
            roundNumber: r.roundNumber,
            type: r.type as RoundType,
            description: r.description?.trim() || null,
          })),
      },
    },
  });

  await indexDrive(drive.id).catch((err) =>
    console.warn("[RAG_SYNC] Failed to index new drive:", err)
  );
  invalidateDriveCache();

  return NextResponse.json({ drive }, { status: 201 });
}
