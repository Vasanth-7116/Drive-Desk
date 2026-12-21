import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import {
  checkDriveSubmissionEligibility,
  formatBatchFromGradYear,
} from "@/lib/eligibility";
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

  const [completedDrives, mySubmissions, requestedDrive] = await Promise.all([
    db.drive.findMany({
      where: { status: "COMPLETED" },
      orderBy: { driveDate: "desc" },
      include: {
        company: { select: { name: true } },
        eligibleDepartments: {
          include: { department: { select: { code: true } } },
        },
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
    driveId
      ? db.drive.findUnique({
          where: { id: driveId },
          include: {
            eligibleDepartments: {
              include: { department: { select: { code: true } } },
            },
          },
        })
      : Promise.resolve(null),
  ]);

  const studentProfile = {
    departmentId: user.departmentId,
    departmentCode: user.department?.code ?? null,
    year: user.year,
  };

  const hasCompleteProfile = Boolean(user.departmentId && user.year);

  const eligibleDrives = hasCompleteProfile
    ? completedDrives.filter(
        (d) => checkDriveSubmissionEligibility(studentProfile, d).eligible
      )
    : [];

  const driveOptions = eligibleDrives.map((d) => ({
    id: d.id,
    roleTitle: d.roleTitle,
    driveDate: d.driveDate.toISOString(),
    eligibleBatch: d.eligibleBatch,
    companyName: d.company.name,
    rounds: d.rounds,
  }));

  let invalidDriveMessage: string | null = null;
  if (driveId && !driveOptions.some((d) => d.id === driveId)) {
    if (requestedDrive) {
      const check = checkDriveSubmissionEligibility(
        studentProfile,
        requestedDrive
      );
      invalidDriveMessage =
        check.reason ??
        "That drive does not match your batch and department eligibility.";
    } else {
      invalidDriveMessage = "Selected drive was not found.";
    }
  }

  const validDefaultDriveId = invalidDriveMessage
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
        {invalidDriveMessage && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            {invalidDriveMessage}
          </div>
        )}

        {!hasCompleteProfile ? (
          <Card>
            <CardHeader>
              <CardTitle>Complete Your Academic Profile First</CardTitle>
              <CardDescription>
                Only students whose Department and Batch (Graduation Year) match
                a past drive can submit interview questions for it.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Your profile is missing{" "}
                {!user.departmentId && !user.year
                  ? "Department and Graduation Year / Batch"
                  : !user.departmentId
                  ? "Department"
                  : "Graduation Year / Batch"}
                . Update your profile to unlock eligible past drives.
              </p>
              <Button asChild size="sm">
                <Link href="/profile">Update Profile</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
              <span>
                Showing past drives matching{" "}
                <strong className="text-foreground">
                  {user.department?.code}
                </strong>{" "}
                • Batch{" "}
                <strong className="text-foreground">
                  {formatBatchFromGradYear(user.year!)} ({user.year})
                </strong>
              </span>
              <Link href="/profile" className="text-primary hover:underline">
                Change in Profile
              </Link>
            </div>

            {driveOptions.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    No completed (past) drives match your department (
                    {user.department?.code}) and batch (
                    {formatBatchFromGradYear(user.year!)}) yet.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href="/drives/past">Browse All Past Drives</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href="/profile">Update Profile</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <SubmitExperienceForm
                drives={driveOptions}
                defaultDriveId={validDefaultDriveId}
              />
            )}
          </>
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
          Share round-by-round questions from past (completed) drives matching
          your batch and department.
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
