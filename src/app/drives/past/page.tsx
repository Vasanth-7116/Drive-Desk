import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { AutoFilterBar } from "@/components/auto-filter-bar";
import { DriveCard } from "@/components/drive-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface PastSearchParams {
  dept?: string;
  companyId?: string;
  year?: string;
  q?: string;
}

async function PastDrivesContent({
  searchParams,
}: {
  searchParams: Promise<PastSearchParams>;
}) {
  await requireUser();
  const params = await searchParams;
  const [departments, companies, allPastYears] = await Promise.all([
    db.department.findMany({ orderBy: { code: "asc" } }),
    db.company.findMany({ orderBy: { name: "asc" } }),
    db.drive.findMany({
      where: { status: "COMPLETED" },
      select: { driveDate: true },
    }),
  ]);

  const years = Array.from(
    new Set(allPastYears.map((d) => new Date(d.driveDate).getFullYear()))
  ).sort((a, b) => b - a);

  const dept = params.dept ?? "";
  const companyId = params.companyId ?? "";
  const year = params.year ? Number(params.year) : null;
  const q = params.q?.trim() ?? "";

  const drives = await db.drive.findMany({
    where: {
      status: "COMPLETED",
      ...(dept
        ? {
            eligibleDepartments: {
              some: { departmentId: dept },
            },
          }
        : {}),
      ...(companyId ? { companyId } : {}),
      ...(year && !Number.isNaN(year)
        ? {
            driveDate: {
              gte: new Date(year, 0, 1),
              lt: new Date(year + 1, 0, 1),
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
    orderBy: { driveDate: "desc" },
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
          },
        ]}
        selects={[
          {
            name: "companyId",
            defaultValue: companyId,
            allLabel: "All companies",
            options: companies.map((c) => ({ value: c.id, label: c.name })),
          },
          {
            name: "dept",
            defaultValue: dept,
            allLabel: "All departments",
            options: departments.map((d) => ({ value: d.id, label: d.code })),
          },
          {
            name: "year",
            defaultValue: params.year ?? "",
            allLabel: "All years",
            options: years.map((y) => ({ value: String(y), label: String(y) })),
          },
        ]}
      />

      {drives.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No past drives match these filters.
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

export default function PastDrivesPage({
  searchParams,
}: {
  searchParams: Promise<PastSearchParams>;
}) {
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
        <PastDrivesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
