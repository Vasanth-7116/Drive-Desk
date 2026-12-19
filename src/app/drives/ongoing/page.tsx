import { Suspense } from "react";
import Link from "next/link";
import { Activity } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { AutoFilterBar } from "@/components/auto-filter-bar";
import { OngoingDriveCard } from "@/components/ongoing-drive-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
  const params = await searchParams;
  const departments = await db.department.findMany({ orderBy: { code: "asc" } });

  const dept = params.dept ?? "";
  const q = params.q?.trim() ?? "";

  const drives = await db.drive.findMany({
    where: {
      status: "ONGOING",
      ...(dept
        ? {
            eligibleDepartments: {
              some: { departmentId: dept },
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { roleTitle: { contains: q, mode: "insensitive" } },
              { eligibleBatch: { contains: q, mode: "insensitive" } },
              { company: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      company: { select: { id: true, name: true } },
      eligibleDepartments: {
        include: { department: { select: { id: true, code: true } } },
      },
      rounds: {
        orderBy: { roundNumber: "asc" },
      },
    },
  });

  return (
    <div className="space-y-6">
      <AutoFilterBar
        textInputs={[
          {
            name: "q",
            defaultValue: q,
            placeholder: "Search ongoing company or role...",
            wide: true,
          },
        ]}
        selects={[
          {
            name: "dept",
            defaultValue: dept,
            allLabel: "All departments",
            options: departments.map((d) => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            })),
          },
        ]}
      />

      {drives.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">No ongoing placements right now</p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {dept || q
                  ? "No active drives match your current department or search filter."
                  : "When the placement cell starts a drive, live round progress and shortlists will appear here."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button asChild size="sm" variant="outline">
                <Link href="/drives/upcoming">Browse Upcoming Drives</Link>
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link href="/drives/past">View Past Drives</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {drives.map((drive) => (
            <OngoingDriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      )}
    </div>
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
