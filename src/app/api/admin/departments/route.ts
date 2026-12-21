import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { invalidateDepartmentCache } from "@/lib/cache-tags";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!code || !name) {
    return NextResponse.json(
      { error: "Department code and name are required" },
      { status: 400 }
    );
  }

  const department = await db.department.create({
    data: { code, name },
  });

  invalidateDepartmentCache();

  return NextResponse.json({ department }, { status: 201 });
}
