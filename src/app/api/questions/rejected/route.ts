import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { invalidateQuestionCache } from "@/lib/cache-tags";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "MODERATOR" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rejected = await db.question.findMany({
    where: { status: "REJECTED" },
    select: { id: true },
  });

  if (rejected.length === 0) {
    return NextResponse.json({ deletedCount: 0 });
  }

  const ids = rejected.map((q) => q.id);

  const result = await db.$transaction(async (tx) => {
    await tx.documentChunk.deleteMany({
      where: {
        sourceType: "QUESTION",
        sourceId: { in: ids },
      },
    });
    return tx.question.deleteMany({
      where: { id: { in: ids }, status: "REJECTED" },
    });
  });

  invalidateQuestionCache();

  return NextResponse.json({ deletedCount: result.count });
}
