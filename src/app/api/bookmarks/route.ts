import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  if (!companyId) {
    return NextResponse.json({ error: "companyId is required" }, { status: 400 });
  }

  const existing = await db.bookmark.findUnique({
    where: {
      userId_companyId: {
        userId: user.id,
        companyId,
      },
    },
  });

  if (existing) {
    await db.bookmark.delete({
      where: {
        userId_companyId: {
          userId: user.id,
          companyId,
        },
      },
    });
    return NextResponse.json({ bookmarked: false });
  }

  await db.bookmark.create({
    data: {
      userId: user.id,
      companyId,
    },
  });

  return NextResponse.json({ bookmarked: true });
}
