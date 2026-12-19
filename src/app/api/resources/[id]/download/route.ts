import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { createSignedDownloadUrl } from "@/lib/storage";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const resource = await db.resource.findUnique({
    where: { id },
    select: {
      id: true,
      url: true,
      filePath: true,
      fileName: true,
      type: true,
    },
  });

  if (!resource) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  if (resource.filePath) {
    const requestUrl = new URL(request.url);
    const forceDownload =
      requestUrl.searchParams.get("download") === "1" ||
      resource.type === "PPTX";

    const signedUrl = await createSignedDownloadUrl(
      resource.filePath,
      forceDownload ? resource.fileName : undefined
    );
    return NextResponse.redirect(signedUrl);
  }

  if (resource.url) {
    return NextResponse.redirect(resource.url);
  }

  return NextResponse.json(
    { error: "No file or URL associated with this resource." },
    { status: 404 }
  );
}
