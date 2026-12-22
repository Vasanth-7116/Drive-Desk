import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { reindexAllContent } from "@/lib/rag";

export const maxDuration = 60;

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const summary = await reindexAllContent();
  return NextResponse.json(summary);
}

