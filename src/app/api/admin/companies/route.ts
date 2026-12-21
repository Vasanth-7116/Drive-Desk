import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { invalidateCompanyCache } from "@/lib/cache-tags";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const website = typeof body.website === "string" ? body.website.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

  if (!name) {
    return NextResponse.json(
      { error: "Company name is required" },
      { status: 400 }
    );
  }

  const company = await db.company.create({
    data: {
      name,
      website: website || null,
      description: description || null,
    },
  });

  invalidateCompanyCache();

  return NextResponse.json({ company }, { status: 201 });
}
