import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const session = await db.chatSession.findUnique({
    where: { id: sessionId },
    include: {
      company: { select: { id: true, name: true } },
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!session || session.userId !== user.id) {
    return NextResponse.json({ error: "Chat session not found" }, { status: 404 });
  }

  return NextResponse.json({ session });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const existing = await db.chatSession.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true },
  });

  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Chat session not found" }, { status: 404 });
  }

  await db.chatSession.delete({ where: { id: sessionId } });
  return NextResponse.json({ deleted: true });
}

