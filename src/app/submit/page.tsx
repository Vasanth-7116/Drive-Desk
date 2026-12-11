import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { formatDate, ROUND_TYPE_LABELS } from "@/lib/format";
import { SubmitExperienceForm } from "@/components/submit-experience-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function SubmitContent({
  searchParams,
}: {
  searchParams: Promise<{ driveId?: string }>;
}) {
  const user = await requireUser();
  const { driveId } = await searchParams;

  const [drives, mySubmissions] = await Promise.all([
    db.drive.findMany({
      orderBy: { driveDate: "desc" },
      include: {
        company: { select: { name: true } },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    }),
    db.question.findMany({
      where: { submittedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        round: {
          include: {
            drive: {
              include: { company: { select: { name: true } } },
            },
          },
        },
      },
    }),
  ]);

  const driveOptions = drives.map((d) => ({
    id: d.id,
    roleTitle: d.roleTitle,
    driveDate: d.driveDate.toISOString(),
    companyName: d.company.name,
    rounds: d.rounds,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {driveOptions.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No drives exist yet. Ask an admin to add a drive first.
            </CardContent>
          </Card>
        ) : (
          <SubmitExperienceForm
            drives={driveOptions}
            defaultDriveId={driveId}
          />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Recent Submissions</CardTitle>
          <CardDescription>
            Track moderation status of questions you shared
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {mySubmissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You haven&apos;t submitted any questions yet.
            </p>
          ) : (
            mySubmissions.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {q.round.drive.company.name} • R{q.round.roundNumber} (
                    {ROUND_TYPE_LABELS[q.round.type] ?? q.round.type})
                  </span>
                  <Badge
                    variant={
                      q.status === "APPROVED"
                        ? "default"
                        : q.status === "REJECTED"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {q.status}
                  </Badge>
                </div>
                <p className="text-muted-foreground line-clamp-3">{q.text}</p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(q.createdAt)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ driveId?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Submit Placement Experience
        </h1>
        <p className="text-sm text-muted-foreground">
          Share round-by-round questions from drives you attended.
        </p>
      </div>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}
      >
        <SubmitContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
