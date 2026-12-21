import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import {
  ModerationQueue,
  type ModerationQuestionItem,
} from "@/components/moderation-queue";

async function ModerateContent() {
  await requireRole(["MODERATOR", "ADMIN"]);

  const include = {
    submittedBy: { select: { name: true, email: true } },
    round: {
      include: {
        drive: {
          include: {
            company: { select: { id: true, name: true } },
          },
        },
      },
    },
  } as const;

  const [pending, approved, rejected, rejectedTotal] = await Promise.all([
    db.question.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include,
    }),
    db.question.findMany({
      where: { status: "APPROVED" },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include,
    }),
    db.question.findMany({
      where: { status: "REJECTED" },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include,
    }),
    db.question.count({
      where: { status: "REJECTED" },
    }),
  ]);

  const serialize = (
    rows: typeof pending
  ): ModerationQuestionItem[] =>
    rows.map((q) => ({
      id: q.id,
      text: q.text,
      status: q.status,
      difficulty: q.difficulty,
      topicTags: q.topicTags,
      createdAt: q.createdAt.toISOString(),
      updatedAt: q.updatedAt.toISOString(),
      submittedBy: q.submittedBy,
      round: {
        roundNumber: q.round.roundNumber,
        type: q.round.type,
        drive: {
          id: q.round.drive.id,
          roleTitle: q.round.drive.roleTitle,
          company: {
            id: q.round.drive.company.id,
            name: q.round.drive.company.name,
          },
        },
      },
    }));

  return (
    <ModerationQueue
      pending={serialize(pending)}
      approved={serialize(approved)}
      rejected={serialize(rejected)}
      rejectedTotal={rejectedTotal}
    />
  );
}

export default function ModeratePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Moderation Queue</h1>
        <p className="text-sm text-muted-foreground">
          Review pending submissions, inspect recently approved &amp; published
          questions, and manage rejected items.
        </p>
      </div>
      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}
      >
        <ModerateContent />
      </Suspense>
    </div>
  );
}
