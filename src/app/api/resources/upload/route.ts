import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import {
  deletePlacementMaterial,
  uploadPlacementMaterial,
} from "@/lib/storage";
import { indexResource } from "@/lib/rag";
import { invalidateResourceCache } from "@/lib/cache-tags";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    return NextResponse.json(
      { error: "Only Admins and Moderators can upload PDF or PPTX files." },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data request." },
      { status: 400 }
    );
  }

  const companyId = String(formData.get("companyId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const rawTags = String(formData.get("topicTags") ?? "");
  const file = formData.get("file");

  if (!companyId || !title) {
    return NextResponse.json(
      { error: "Company and title are required." },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a .pdf or .pptx file." },
      { status: 400 }
    );
  }

  const company = await db.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  let uploaded;
  try {
    uploaded = await uploadPlacementMaterial(companyId, file);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const topicTags = rawTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  try {
    const resource = await db.resource.create({
      data: {
        companyId,
        title,
        type: uploaded.resourceType,
        filePath: uploaded.filePath,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
        mimeType: uploaded.mimeType,
        topicTags,
        uploadedById: user.id,
      },
    });

    await indexResource(resource.id).catch((err) =>
      console.warn("[RAG_SYNC] Failed to index uploaded resource:", err)
    );
    invalidateResourceCache();

    return NextResponse.json({ resource }, { status: 201 });
  } catch (err) {
    await deletePlacementMaterial(uploaded.filePath).catch(() => {});
    const message =
      err instanceof Error ? err.message : "Failed to save resource record.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
