import { Suspense } from "react";
import Link from "next/link";
import {
  getCachedDepartments,
  getCachedDrivesForListing,
} from "@/lib/cached-data";
import { requireUser } from "@/lib/session";
import { FilterableOngoingDrives } from "@/components/filterable-drives-views";
import { Button } from "@/components/ui/button";

interface OngoingSearchParams {
  dept?: string;
  q?: string;
}

async function OngoingDrivesContent({
  searchParams,
}: {
  searchParams: Promise<OngoingSearchParams>;
}) {
  await requireUser();
  const [departments, drives, params] = await Promise.all([
    getCachedDepartments(),
    getCachedDrivesForListing("ONGOING"),
    searchParams,
  ]);

  const serializedDrives = drives.map((d) => ({
    ...d,
    driveDate: new Date(d.driveDate).toISOString(),
    updatedAt: new Date(d.updatedAt).toISOString(),
    rounds:
      "rounds" in d && Array.isArray(d.rounds)
        ? d.rounds.map((r) => ({
            ...r,
            roundDate: r.roundDate ? new Date(r.roundDate).toISOString() : null,
          }))
        : [],
  }));

  return (
    <FilterableOngoingDrives
      drives={serializedDrives}
      departments={departments}
      initialFilters={{
        q: params.q?.trim() ?? "",
        dept: params.dept ?? "",
      }}
    />
  );
}

export default function OngoingDrivesPage({
  searchParams,
}: {
  searchParams: Promise<OngoingSearchParams>;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Ongoing Placements
          </h1>
          <p className="text-sm text-muted-foreground">
            Track live round progress, upcoming schedules, and shortlist counts
            for drives currently in progress.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/drives/upcoming">Upcoming</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/drives/past">Past Drives</Link>
          </Button>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-xl bg-muted" />
            <div className="h-72 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <OngoingDrivesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
