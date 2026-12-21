import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { deletePlacementMaterial } from "@/lib/storage";
import { removeSourceChunks } from "@/lib/rag";
import { invalidateResourceCache } from "@/lib/cache-tags";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    return NextResponse.json(
      { error: "Only Admins and Moderators can delete resources." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const existing = await db.resource.findUnique({
    where: { id },
    select: { id: true, filePath: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  if (existing.filePath) {
    await deletePlacementMaterial(existing.filePath);
  }

  await db.resource.delete({ where: { id } });
  await removeSourceChunks("RESOURCE", id).catch((err) =>
    console.warn("[RAG_SYNC] Failed to remove resource chunks:", err)
  );
  invalidateResourceCache();
  return NextResponse.json({ deleted: true });
}
