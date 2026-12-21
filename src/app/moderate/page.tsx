import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { getCachedModerationData } from "@/lib/cached-data";
import { ModerationQueue } from "@/components/moderation-queue";

async function ModerateContent() {
  await requireRole(["MODERATOR", "ADMIN"]);
  const data = await getCachedModerationData();

  return (
    <ModerationQueue
      pending={data.pending}
      approved={data.approved}
      rejected={data.rejected}
      rejectedTotal={data.rejectedTotal}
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
