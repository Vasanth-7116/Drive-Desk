import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { SubmitExperienceForm } from "@/components/submit-experience-form";
import { MySubmissionsList } from "@/components/my-submissions-list";
import { Button } from "@/components/ui/button";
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
  if (user.role === "ADMIN") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Placement Officer Account</CardTitle>
          <CardDescription>
            Experience submission is for students who attended past drives. As
            an Admin, manage drives and rounds from the Admin panel or review
            student submissions in Moderate.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/admin">Go to Admin Panel</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/moderate">Moderation Queue</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { driveId } = await searchParams;

  const [drives, mySubmissions] = await Promise.all([
    db.drive.findMany({
      where: { status: "COMPLETED" },
      orderBy: { driveDate: "desc" },
      include: {
        company: { select: { name: true } },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    }),
    db.question.findMany({
      where: { submittedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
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

  const isInvalidOrUpcomingDriveId =
    Boolean(driveId) && !driveOptions.some((d) => d.id === driveId);
  const validDefaultDriveId = isInvalidOrUpcomingDriveId
    ? driveOptions[0]?.id
    : driveId;

  const serializedSubmissions = mySubmissions.map((q) => ({
    id: q.id,
    text: q.text,
    status: q.status,
    createdAt: q.createdAt.toISOString(),
    driveId: q.round.drive.id,
    companyName: q.round.drive.company.name,
    roundNumber: q.round.roundNumber,
    roundType: q.round.type,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-3 items-start">
      <div className="lg:col-span-2 space-y-4">
        {isInvalidOrUpcomingDriveId && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            Questions can only be submitted for past (completed) drives, not
            upcoming drives. Please select a completed drive below.
          </div>
        )}
        {driveOptions.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No completed (past) drives exist yet. Questions can only be
              submitted after a drive is marked completed.
            </CardContent>
          </Card>
        ) : (
          <SubmitExperienceForm
            drives={driveOptions}
            defaultDriveId={validDefaultDriveId}
          />
        )}
      </div>

      <MySubmissionsList submissions={serializedSubmissions} />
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
          Share round-by-round questions from past (completed) drives you
          attended.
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
