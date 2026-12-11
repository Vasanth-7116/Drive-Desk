import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { ModerationQueue } from "@/components/moderation-queue";

async function ModerateContent() {
  await requireRole(["MODERATOR", "ADMIN"]);

  const pending = await db.question.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      submittedBy: { select: { name: true, email: true } },
      round: {
        include: {
          drive: {
            include: {
              company: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  const serialized = pending.map((q) => ({
    id: q.id,
    text: q.text,
    difficulty: q.difficulty,
    topicTags: q.topicTags,
    createdAt: q.createdAt.toISOString(),
    submittedBy: q.submittedBy,
    round: {
      roundNumber: q.round.roundNumber,
      type: q.round.type,
      drive: {
        roleTitle: q.round.drive.roleTitle,
        company: { name: q.round.drive.company.name },
      },
    },
  }));

  return <ModerationQueue items={serialized} />;
}

export default function ModeratePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Moderation Queue</h1>
        <p className="text-sm text-muted-foreground">
          Review, refine topic tags, and approve student-submitted interview
          questions.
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
