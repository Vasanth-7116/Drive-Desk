import { Suspense } from "react";
import Link from "next/link";
import {
  getCachedCompanies,
  getCachedDepartments,
  getCachedDrivesForListing,
} from "@/lib/cached-data";
import { requireUser } from "@/lib/session";
import { FilterablePastDrives } from "@/components/filterable-drives-views";
import { Button } from "@/components/ui/button";

async function PastDrivesContent() {
  await requireUser();
  const [departments, companies, drives] = await Promise.all([
    getCachedDepartments(),
    getCachedCompanies(),
    getCachedDrivesForListing("COMPLETED"),
  ]);

  const years = Array.from(
    new Set(drives.map((d) => new Date(d.driveDate).getFullYear()))
  ).sort((a, b) => b - a);

  const serializedDrives = drives.map((d) => ({
    ...d,
    driveDate: new Date(d.driveDate).toISOString(),
    registrationDeadline: d.registrationDeadline
      ? new Date(d.registrationDeadline).toISOString()
      : null,
  }));

  return (
    <FilterablePastDrives
      drives={serializedDrives}
      companies={companies}
      departments={departments}
      years={years}
    />
  );
}

export default function PastDrivesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Past Drives</h1>
          <p className="text-sm text-muted-foreground">
            Explore completed placement drives, round structures, packages, and
            real interview questions.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/drives/upcoming">View Upcoming Drives</Link>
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
        <PastDrivesContent />
      </Suspense>
    </div>
  );
}
