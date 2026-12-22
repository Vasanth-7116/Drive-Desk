import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { generateAndSaveCompanyPrepSummary } from "@/lib/rag/retrieve";

export const maxDuration = 60;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const company = await db.company.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  try {
    const prepSummary = await generateAndSaveCompanyPrepSummary(id);
    return NextResponse.json({
      prepSummary,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[PREP_SUMMARY_ERROR]", err);
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate AI preparation summary.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

