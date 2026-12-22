import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { answerPlacementQuestion } from "@/lib/rag/retrieve";

export const maxDuration = 60;

function buildSessionTitle(message: string): string {
  const singleLine = message.replace(/\s+/g, " ").trim();
  if (singleLine.length <= 52) return singleLine;
  return `${singleLine.slice(0, 49)}...`;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return NextResponse.json(
      { error: "Please enter a question." },
      { status: 400 }
    );
  }
  if (rawMessage.length > 2000) {
    return NextResponse.json(
      { error: "Question must be 2000 characters or fewer." },
      { status: 400 }
    );
  }

  const requestedSessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim()
      : null;
  const requestedCompanyId =
    typeof body.companyId === "string" && body.companyId.trim()
      ? body.companyId.trim()
      : null;

  let session = requestedSessionId
    ? await db.chatSession.findUnique({
        where: { id: requestedSessionId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            take: 16,
          },
        },
      })
    : null;

  if (requestedSessionId && (!session || session.userId !== user.id)) {
    return NextResponse.json(
      { error: "Chat session not found" },
      { status: 404 }
    );
  }

  if (!session) {
    const created = await db.chatSession.create({
      data: {
        userId: user.id,
        companyId: requestedCompanyId,
        title: buildSessionTitle(rawMessage),
      },
      include: {
        messages: true,
      },
    });
    session = created;
  }

  const effectiveCompanyId = requestedCompanyId ?? session.companyId;
  const history = session.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    const ragResult = await answerPlacementQuestion({
      query: rawMessage,
      companyId: effectiveCompanyId,
      history,
    });

    const nextTitle =
      session.title === "New chat" || session.messages.length === 0
        ? buildSessionTitle(rawMessage)
        : session.title;

    const [userMessage, assistantMessage, updatedSession] = await db.$transaction([
      db.chatMessage.create({
        data: {
          sessionId: session.id,
          role: "USER",
          content: rawMessage,
        },
      }),
      db.chatMessage.create({
        data: {
          sessionId: session.id,
          role: "ASSISTANT",
          content: ragResult.answer,
          sources: ragResult.sources as unknown as Prisma.InputJsonValue,
        },
      }),
      db.chatSession.update({
        where: { id: session.id },
        data: {
          title: nextTitle,
          ...(requestedCompanyId !== undefined && requestedCompanyId !== session.companyId
            ? { companyId: requestedCompanyId }
            : {}),
          updatedAt: new Date(),
        },
        include: {
          company: { select: { id: true, name: true } },
          _count: { select: { messages: true } },
        },
      }),
    ]);

    return NextResponse.json({
      session: updatedSession,
      userMessage,
      assistantMessage,
    });
  } catch (err) {
    console.error("[CHAT_POST_ERROR]", err);
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate placement assistant response.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

