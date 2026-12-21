import { NextResponse } from "next/server";
import { ResourceType } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { indexResource } from "@/lib/rag";
import { invalidateResourceCache } from "@/lib/cache-tags";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    return NextResponse.json(
      { error: "Only Moderators and Admins can add study resources." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const type = typeof body.type === "string" ? body.type : "LINK";
  const url = typeof body.url === "string" ? body.url.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const rawTags = typeof body.topicTags === "string" ? body.topicTags : "";

  if (!companyId || !title) {
    return NextResponse.json(
      { error: "Company and title are required" },
      { status: 400 }
    );
  }

  if (!["LINK", "NOTE", "PDF"].includes(type)) {
    return NextResponse.json({ error: "Invalid resource type" }, { status: 400 });
  }

  if ((type === "LINK" || type === "PDF") && !url) {
    return NextResponse.json(
      { error: "URL is required for LINK and PDF resources" },
      { status: 400 }
    );
  }

  if (type === "NOTE" && !content) {
    return NextResponse.json(
      { error: "Note content is required for NOTE resources" },
      { status: 400 }
    );
  }

  const topicTags = rawTags
    .split(",")
    .map((t: string) => t.trim())
    .filter(Boolean);

  const resource = await db.resource.create({
    data: {
      companyId,
      title,
      type: type as ResourceType,
      url: url || null,
      content: content || null,
      topicTags,
      uploadedById: user.id,
    },
  });

  await indexResource(resource.id).catch((err) =>
    console.warn("[RAG_SYNC] Failed to index resource:", err)
  );
  invalidateResourceCache();

  return NextResponse.json({ resource }, { status: 201 });
}
