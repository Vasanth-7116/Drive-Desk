import { NextResponse } from "next/server";
import { DriveStatus, PlacementType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";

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

  const existing = await db.drive.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Drive not found" }, { status: 404 });
  }

  const status =
    body.status === "COMPLETED" || body.status === "UPCOMING"
      ? (body.status as DriveStatus)
      : existing.status;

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
        roleTitle:
          typeof body.roleTitle === "string" && body.roleTitle.trim()
            ? body.roleTitle.trim()
            : existing.roleTitle,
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
        status,
        placementType,
        package:
          body.package !== undefined
            ? (String(body.package).trim() || null)
            : existing.package,
        stipend:
          body.stipend !== undefined
            ? (String(body.stipend).trim() || null)
            : existing.stipend,
        internshipDuration:
          body.internshipDuration !== undefined
            ? (String(body.internshipDuration).trim() || null)
            : existing.internshipDuration,
        studentsPlaced:
          body.studentsPlaced !== undefined
            ? body.studentsPlaced === "" || body.studentsPlaced === null
              ? null
              : Number(body.studentsPlaced)
            : existing.studentsPlaced,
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
            ? (String(body.notes).trim() || null)
            : existing.notes,
      },
    });
  });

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
  await db.drive.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
