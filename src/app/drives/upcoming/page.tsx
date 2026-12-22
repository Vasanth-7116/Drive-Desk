import { Suspense } from "react";
import Link from "next/link";
import {
  getCachedDepartments,
  getCachedDrivesForListing,
} from "@/lib/cached-data";
import { requireUser } from "@/lib/session";
import { FilterableUpcomingDrives } from "@/components/filterable-drives-views";
import { Button } from "@/components/ui/button";

async function UpcomingDrivesContent() {
  const user = await requireUser();
  const [departments, drives] = await Promise.all([
    getCachedDepartments(),
    getCachedDrivesForListing("UPCOMING"),
  ]);

  const serializedDrives = drives.map((d) => ({
    ...d,
    driveDate: new Date(d.driveDate).toISOString(),
    registrationDeadline: d.registrationDeadline
      ? new Date(d.registrationDeadline).toISOString()
      : null,
  }));

  return (
    <FilterableUpcomingDrives
      drives={serializedDrives}
      departments={departments}
      studentProfile={
        user.role === "STUDENT"
          ? {
              departmentId: user.departmentId,
              departmentCode: user.department?.code ?? null,
              cgpa: user.cgpa,
            }
          : null
      }
    />
  );
}

export default function UpcomingDrivesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upcoming Drives</h1>
          <p className="text-sm text-muted-foreground">
            Filter campus drives by department, placement type, and your CGPA.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/drives/past">View Past Drives</Link>
        </Button>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <UpcomingDrivesContent />
      </Suspense>
    </div>
  );
}
