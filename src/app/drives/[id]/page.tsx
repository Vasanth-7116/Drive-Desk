import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  MessageSquarePlus,
  Users,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { checkDriveSubmissionEligibility } from "@/lib/eligibility";
import {
  DIFFICULTY_LABELS,
  formatDate,
  formatDateTime,
  PLACEMENT_TYPE_LABELS,
  ROUND_STATUS_LABELS,
  ROUND_TYPE_LABELS,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function DriveDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const canSeeSubmitter =
    user.role === "MODERATOR" || user.role === "ADMIN";

  const drive = await db.drive.findUnique({
    where: { id },
    include: {
      company: true,
      eligibleDepartments: {
        include: { department: true },
        orderBy: { department: { code: "asc" } },
      },
      rounds: {
        orderBy: { roundNumber: "asc" },
        include: {
          questions: {
            where: { status: "APPROVED" },
            orderBy: { createdAt: "desc" },
            include: {
              submittedBy: canSeeSubmitter
                ? { select: { name: true } }
                : false,
            },
          },
        },
      },
    },
  });

  if (!drive) {
    notFound();
  }

  const backHref =
    drive.status === "UPCOMING"
      ? "/drives/upcoming"
      : drive.status === "ONGOING"
      ? "/drives/ongoing"
      : "/drives/past";

  const backLabel =
    drive.status === "UPCOMING"
      ? "Back to Upcoming Drives"
      : drive.status === "ONGOING"
      ? "Back to Ongoing Placements"
      : "Back to Past Drives";

  const totalRounds = drive.rounds.length;
  const completedRounds = drive.rounds.filter(
    (r) => r.status === "COMPLETED"
  ).length;
  const progressPct =
    totalRounds > 0 ? Math.round((completedRounds / totalRounds) * 100) : 0;

  const canSubmitForDrive =
    user.role !== "ADMIN" &&
    checkDriveSubmissionEligibility(
      {
        departmentId: user.departmentId,
        departmentCode: user.department?.code ?? null,
        year: user.year,
      },
      drive
    ).eligible;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/companies/${drive.company.id}`}>
              <Building2 className="mr-1.5 h-4 w-4" />
              Company Page
            </Link>
          </Button>
          {canSubmitForDrive && (
            <Button asChild size="sm">
              <Link href={`/submit?driveId=${drive.id}`}>
                <MessageSquarePlus className="mr-1.5 h-4 w-4" />
                Submit Questions
              </Link>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <Link
                href={`/companies/${drive.company.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <Building2 className="h-4 w-4" />
                {drive.company.name}
              </Link>
              <CardTitle className="text-2xl sm:text-3xl">
                {drive.roleTitle}
              </CardTitle>
              <CardDescription>
                {drive.company.description ?? "Campus recruitment drive"}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={
                  drive.status === "UPCOMING"
                    ? "default"
                    : drive.status === "ONGOING"
                    ? "outline"
                    : "secondary"
                }
                className={
                  drive.status === "ONGOING"
                    ? "border-amber-600 bg-amber-600 text-white"
                    : ""
                }
              >
                {drive.status === "UPCOMING"
                  ? "Upcoming"
                  : drive.status === "ONGOING"
                  ? "Ongoing"
                  : "Completed"}
              </Badge>
              <Badge variant="outline">
                {PLACEMENT_TYPE_LABELS[drive.placementType] ?? drive.placementType}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {drive.status === "ONGOING" && (
            <div className="rounded-xl border bg-muted/40 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {totalRounds > 0
                    ? `Round ${completedRounds} of ${totalRounds} completed`
                    : "Drive in progress — rounds will appear here"}
                </span>
                <span className="text-muted-foreground">
                  Last updated {formatDateTime(drive.updatedAt)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Drive Date
              </p>
              <p className="mt-1 font-semibold">{formatDate(drive.driveDate)}</p>
            </div>

            {drive.registrationDeadline && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Registration Deadline
                </p>
                <p className="mt-1 font-semibold">
                  {formatDate(drive.registrationDeadline)}
                </p>
              </div>
            )}

            {drive.package && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Package (CTC)</p>
                <p className="mt-1 font-semibold">{drive.package}</p>
              </div>
            )}

            {drive.stipend && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">
                  Stipend{" "}
                  {drive.internshipDuration ? `(${drive.internshipDuration})` : ""}
                </p>
                <p className="mt-1 font-semibold">{drive.stipend}</p>
              </div>
            )}

            {drive.studentsPlaced !== null && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> Students Placed
                </p>
                <p className="mt-1 font-semibold">{drive.studentsPlaced}</p>
              </div>
            )}

            {drive.eligibleBatch && (
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Eligible Batch</p>
                <p className="mt-1 font-semibold">{drive.eligibleBatch}</p>
              </div>
            )}

            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Eligibility
              </p>
              <p className="mt-1 text-sm font-semibold">
                CGPA ≥ {drive.minCgpa.toFixed(1)} •{" "}
                {drive.arrearsAllowed ? "Arrears allowed" : "No arrears"}
              </p>
            </div>
          </div>

          {drive.status === "COMPLETED" && drive.offerDetails && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm space-y-1">
              <p className="font-medium flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <Award className="h-4 w-4" /> Final Offer Details
              </p>
              <p className="text-muted-foreground whitespace-pre-line">
                {drive.offerDetails}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Eligible Departments
            </p>
            <div className="flex flex-wrap gap-1.5">
              {drive.eligibleDepartments.map(({ department }) => (
                <Badge key={department.id} variant="secondary">
                  {department.code} — {department.name}
                </Badge>
              ))}
            </div>
          </div>

          {drive.notes && (
            <div className="rounded-lg bg-muted/60 p-4 text-sm">
              <p className="font-medium mb-1">Placement Cell Notes</p>
              <p className="text-muted-foreground whitespace-pre-line">
                {drive.notes}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {drive.status === "UPCOMING"
                ? "Expected Selection Rounds"
                : drive.status === "ONGOING"
                ? "Live Round Timeline"
                : "Selection Rounds & Questions"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {drive.status === "UPCOMING"
                ? "Planned round structure for this upcoming drive. Check the company page for past drive questions."
                : drive.status === "ONGOING"
                ? "Completed, in-progress, and upcoming rounds updated by the placement cell."
                : "Approved interview questions contributed by students who attended"}
            </p>
          </div>
          {drive.status === "COMPLETED" ? (
            canSubmitForDrive ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/submit?driveId=${drive.id}`}>
                  Add your experience
                </Link>
              </Button>
            ) : null
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link href={`/companies/${drive.company.id}`}>
                Practice past questions
              </Link>
            </Button>
          )}
        </div>

        {drive.rounds.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No rounds recorded for this drive yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {drive.rounds.map((round) => {
              const isCompletedRound = round.status === "COMPLETED";
              const isInProgressRound = round.status === "IN_PROGRESS";

              return (
                <Card key={round.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isCompletedRound ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : isInProgressRound ? (
                          <CircleDot className="h-4 w-4 text-amber-600 shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <CardTitle className="text-base">
                          Round {round.roundNumber}:{" "}
                          {ROUND_TYPE_LABELS[round.type] ?? round.type}
                        </CardTitle>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            isInProgressRound
                              ? "default"
                              : isCompletedRound
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {ROUND_STATUS_LABELS[round.status] ?? round.status}
                        </Badge>

                        {round.roundDate && (
                          <Badge variant="outline">
                            {formatDate(round.roundDate)}
                          </Badge>
                        )}

                        {round.shortlistedCount !== null && (
                          <Badge variant="secondary">
                            {round.shortlistedCount} shortlisted
                          </Badge>
                        )}

                        {drive.status === "COMPLETED" && (
                          <Badge variant="outline">
                            {round.questions.length} approved{" "}
                            {round.questions.length === 1
                              ? "question"
                              : "questions"}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {round.description && (
                      <CardDescription>{round.description}</CardDescription>
                    )}
                  </CardHeader>

                  <CardContent>
                    {round.questions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {drive.status === "COMPLETED"
                          ? "No approved questions yet for this round."
                          : "Questions can be submitted once this drive is completed."}
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {round.questions.map((q) => (
                          <li
                            key={q.id}
                            className="rounded-lg border bg-background p-3.5 space-y-2"
                          >
                            <p className="text-sm leading-relaxed whitespace-pre-line">
                              {q.text}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                              <div className="flex flex-wrap gap-1.5">
                                <Badge
                                  variant="secondary"
                                  className="text-[11px]"
                                >
                                  {DIFFICULTY_LABELS[q.difficulty] ??
                                    q.difficulty}
                                </Badge>
                                {q.topicTags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="outline"
                                    className="text-[11px]"
                                  >
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                              {canSeeSubmitter && q.submittedBy && (
                                <span>Shared by {q.submittedBy.name}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DriveDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="h-44 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <DriveDetailContent params={params} />
    </Suspense>
  );
}
