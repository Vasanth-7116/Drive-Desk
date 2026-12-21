import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { invalidateUserCache } from "@/lib/cache-tags";
import { db } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const role = typeof body.role === "string" ? body.role : "";

  if (!["STUDENT", "MODERATOR", "ADMIN"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id },
    data: { role: role as Role },
  });

  invalidateUserCache(id);

  return NextResponse.json({ user: updated });
}
