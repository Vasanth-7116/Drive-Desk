import { Suspense } from "react";
import Link from "next/link";
import { PlacementType } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { AutoFilterBar } from "@/components/auto-filter-bar";
import { DriveCard } from "@/components/drive-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface UpcomingSearchParams {
  dept?: string;
  type?: string;
  q?: string;
  eligibleOnly?: string;
}

async function UpcomingDrivesContent({
  searchParams,
}: {
  searchParams: Promise<UpcomingSearchParams>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const departments = await db.department.findMany({ orderBy: { code: "asc" } });

  const dept = params.dept ?? "";
  const type = params.type ?? "";
  const q = params.q?.trim() ?? "";
  const eligibleOnly = params.eligibleOnly === "1";

  const validTypes: string[] = ["INTERNSHIP", "FULL_TIME", "INTERN_PPO"];

  const drives = await db.drive.findMany({
    where: {
      status: "UPCOMING",
      ...(dept
        ? {
            eligibleDepartments: {
              some: { departmentId: dept },
            },
          }
        : {}),
      ...(eligibleOnly && user?.departmentId
        ? {
            eligibleDepartments: {
              some: { departmentId: user.departmentId },
            },
          }
        : {}),
      ...(eligibleOnly && user?.cgpa !== null && user?.cgpa !== undefined
        ? {
            minCgpa: { lte: user.cgpa },
          }
        : {}),
      ...(validTypes.includes(type)
        ? { placementType: type as PlacementType }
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
    orderBy: { driveDate: "asc" },
    include: {
      company: { select: { id: true, name: true } },
      eligibleDepartments: {
        include: { department: { select: { id: true, code: true } } },
      },
      _count: { select: { rounds: true } },
    },
  });

  return (
    <div className="space-y-6">
      <AutoFilterBar
        textInputs={[
          {
            name: "q",
            defaultValue: q,
            placeholder: "Search company or role...",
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
          {
            name: "type",
            defaultValue: type,
            allLabel: "All placement types",
            options: [
              { value: "FULL_TIME", label: "Full-Time" },
              { value: "INTERN_PPO", label: "Internship + PPO" },
              { value: "INTERNSHIP", label: "Internship" },
            ],
          },
        ]}
        checkbox={
          user && user.role === "STUDENT"
            ? {
                name: "eligibleOnly",
                checked: eligibleOnly,
                label: `Only show drives matching my profile (${
                  user.department?.code ?? "any dept"
                }, CGPA ${user.cgpa !== null ? user.cgpa : "unset"})`,
              }
            : undefined
        }
      />

      {drives.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No upcoming drives found matching those filters.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {drives.map((drive) => (
            <DriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function UpcomingDrivesPage({
  searchParams,
}: {
  searchParams: Promise<UpcomingSearchParams>;
}) {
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
        <UpcomingDrivesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
