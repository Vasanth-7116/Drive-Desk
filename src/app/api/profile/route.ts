import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { invalidateUserCache } from "@/lib/cache-tags";
import { db } from "@/lib/db";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin accounts do not use student academic profile fields." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const departmentId =
    typeof body.departmentId === "string" && body.departmentId.length > 0
      ? body.departmentId
      : null;
  const year =
    body.year !== undefined && body.year !== null && body.year !== ""
      ? Number(body.year)
      : null;
  const cgpa =
    body.cgpa !== undefined && body.cgpa !== null && body.cgpa !== ""
      ? Number(body.cgpa)
      : null;

  if (year !== null && (!Number.isInteger(year) || year < 2020 || year > 2035)) {
    return NextResponse.json({ error: "Invalid graduation year" }, { status: 400 });
  }

  if (cgpa !== null && (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10)) {
    return NextResponse.json({ error: "CGPA must be between 0 and 10" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      departmentId,
      year,
      cgpa,
    },
    include: { department: true },
  });

  invalidateUserCache(user.id);

  return NextResponse.json({ user: updated });
}
