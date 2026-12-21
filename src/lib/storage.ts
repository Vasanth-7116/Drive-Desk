import { createClient } from "@supabase/supabase-js";
import { ResourceType } from "@prisma/client";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_PDF_MIMES = new Set(["application/pdf"]);
const ALLOWED_PPTX_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-powerpoint",
  "application/octet-stream",
]);

function getStorageConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket =
    process.env.SUPABASE_STORAGE_BUCKET?.trim() || "placement-materials";

  if (!url || !serviceKey) {
    throw new Error(
      "Supabase Storage is not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env."
    );
  }

  return { url, serviceKey, bucket };
}

function getSupabaseAdmin() {
  const { url, serviceKey } = getStorageConfig();
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "material";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.slice(0, 120) || "material";
}

export function validateMaterialFile(file: File): {
  resourceType: ResourceType;
  mimeType: string;
  extension: "pdf" | "pptx";
} {
  if (file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File size exceeds the 15 MB limit.");
  }

  const lowerName = file.name.toLowerCase();
  const mime = (file.type || "").toLowerCase();

  if (lowerName.endsWith(".pdf")) {
    if (mime && !ALLOWED_PDF_MIMES.has(mime) && mime !== "application/octet-stream") {
      throw new Error("Invalid PDF MIME type.");
    }
    return {
      resourceType: ResourceType.PDF,
      mimeType: "application/pdf",
      extension: "pdf",
    };
  }

  if (lowerName.endsWith(".pptx")) {
    if (mime && !ALLOWED_PPTX_MIMES.has(mime)) {
      throw new Error("Invalid PPTX MIME type.");
    }
    return {
      resourceType: ResourceType.PPTX,
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      extension: "pptx",
    };
  }

  throw new Error("Only .pdf and .pptx files are allowed.");
}

export async function uploadPlacementMaterial(companyId: string, file: File) {
  const { bucket } = getStorageConfig();
  const supabase = getSupabaseAdmin();
  const { resourceType, mimeType } = validateMaterialFile(file);

  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const filePath = `${companyId}/${uniquePrefix}-${safeName}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return {
    filePath,
    fileName: file.name,
    fileSize: file.size,
    mimeType,
    resourceType,
  };
}

export async function createSignedDownloadUrl(
  filePath: string,
  downloadFileName?: string | null
): Promise<string> {
  const { bucket } = getStorageConfig();
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(
      filePath,
      60,
      downloadFileName ? { download: downloadFileName } : undefined
    );

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Failed to generate download link.");
  }

  return data.signedUrl;
}

export async function downloadPlacementMaterialBuffer(
  filePath: string
): Promise<Buffer> {
  const { bucket } = getStorageConfig();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage.from(bucket).download(filePath);
  if (error || !data) {
    throw new Error(error?.message ?? "Failed to download stored file.");
  }
  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deletePlacementMaterial(filePath: string): Promise<void> {
  const { bucket } = getStorageConfig();
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage.from(bucket).remove([filePath]);
  if (error) {
    throw new Error(`Failed to remove stored file: ${error.message}`);
  }
}
