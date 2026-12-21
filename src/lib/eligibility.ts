import type { DriveStatus } from "@prisma/client";

export interface StudentEligibilityProfile {
  departmentId: string | null;
  departmentCode?: string | null;
  year: number | null;
}

export interface DriveEligibilityTarget {
  status: DriveStatus;
  eligibleBatch: string | null;
  eligibleDepartments: {
    departmentId: string;
    department?: { code: string } | null;
  }[];
}

export function formatBatchFromGradYear(year: number): string {
  return `${year - 4} - ${year}`;
}

export function parseDriveBatchGraduationYears(
  eligibleBatch: string | null | undefined
): number[] {
  if (!eligibleBatch) return [];
  const trimmed = eligibleBatch.trim();
  if (!trimmed) return [];

  const years = new Set<number>();
  const segments = trimmed.split(/[,;/]+/);

  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg) continue;

    // Range like "2022 - 2026" or "2022-2026": graduation year is the end year.
    const rangeMatch = seg.match(/\b(20\d{2})\s*[-–to]+\s*(20\d{2})\b/i);
    if (rangeMatch) {
      years.add(Number(rangeMatch[2]));
      continue;
    }

    // Standalone 4-digit year like "2026"
    const singleMatches = seg.matchAll(/\b(20\d{2})\b/g);
    for (const m of singleMatches) {
      years.add(Number(m[1]));
    }
  }

  return Array.from(years);
}

export function checkDriveSubmissionEligibility(
  student: StudentEligibilityProfile,
  drive: DriveEligibilityTarget
): { eligible: boolean; reason?: string } {
  if (drive.status !== "COMPLETED") {
    return {
      eligible: false,
      reason: "Questions can only be submitted for past (completed) drives.",
    };
  }

  if (!student.departmentId || !student.year) {
    return {
      eligible: false,
      reason:
        "Please set both your Department and Graduation Year (Batch) in your Profile before submitting interview questions.",
    };
  }

  if (drive.eligibleDepartments.length > 0) {
    const matchesDept = drive.eligibleDepartments.some(
      (d) => d.departmentId === student.departmentId
    );
    if (!matchesDept) {
      const allowedCodes = drive.eligibleDepartments
        .map((d) => d.department?.code)
        .filter(Boolean)
        .join(", ");
      const studentDeptText = student.departmentCode
        ? ` (${student.departmentCode})`
        : "";
      return {
        eligible: false,
        reason: allowedCodes
          ? `Your department${studentDeptText} is not eligible for this drive (allowed: ${allowedCodes}).`
          : `Your department${studentDeptText} is not eligible for this drive.`,
      };
    }
  }

  const driveGradYears = parseDriveBatchGraduationYears(drive.eligibleBatch);
  if (driveGradYears.length > 0 && !driveGradYears.includes(student.year)) {
    return {
      eligible: false,
      reason: `Your batch (${formatBatchFromGradYear(student.year)} / ${student.year}) does not match this drive's eligible batch (${drive.eligibleBatch}).`,
    };
  }

  return { eligible: true };
}
