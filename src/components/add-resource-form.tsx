"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { formatFileSize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ResourceFormMode = "UPLOAD" | "LINK" | "NOTE" | "PDF";

const MAX_CLIENT_BYTES = 15 * 1024 * 1024;

export function AddResourceForm({
  companies,
  defaultCompanyId,
  canUploadFiles = false,
  defaultMode,
}: {
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
  canUploadFiles?: boolean;
  defaultMode?: ResourceFormMode;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialMode: ResourceFormMode =
    defaultMode === "UPLOAD" && canUploadFiles
      ? "UPLOAD"
      : defaultMode ?? (canUploadFiles ? "UPLOAD" : "LINK");

  const [companyId, setCompanyId] = useState(
    defaultCompanyId || companies[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<ResourceFormMode>(initialMode);
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [topicTags, setTopicTags] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function handleFileChange(selected: File | null) {
    setError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    const lower = selected.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".pptx")) {
      setError("Only .pdf and .pptx files are allowed.");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (selected.size > MAX_CLIENT_BYTES) {
      setError("File exceeds the 15 MB size limit.");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(selected);
    if (!title.trim()) {
      setTitle(selected.name.replace(/\.(pdf|pptx)$/i, ""));
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (mode === "UPLOAD") {
        if (!file) {
          setError("Please select a .pdf or .pptx file to upload.");
          return;
        }
        const formData = new FormData();
        formData.append("companyId", companyId);
        formData.append("title", title);
        formData.append("topicTags", topicTags);
        formData.append("file", file);

        const res = await fetch("/api/resources/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to upload file");
          return;
        }
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        const res = await fetch("/api/resources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyId,
            title,
            type: mode,
            url,
            content,
            topicTags,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to add resource");
          return;
        }
      }

      setTitle("");
      setUrl("");
      setContent("");
      setTopicTags("");
      setSuccess(
        mode === "UPLOAD"
          ? "Material uploaded securely to private storage!"
          : "Resource added!"
      );
      router.refresh();
    } catch {
      setError("Network error while saving resource");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          {canUploadFiles && <Upload className="h-4 w-4" />}
          {canUploadFiles
            ? "Upload or Share Study Resource"
            : "Share a Study Resource"}
        </CardTitle>
        <CardDescription>
          {canUploadFiles
            ? "Upload PDF / PPTX placement materials (max 15 MB) to private storage, or share external links and notes."
            : "Add a helpful link, external PDF URL, or study note for a company."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="res-company">Company</Label>
              <select
                id="res-company"
                required
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
              >
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="res-type">Resource Type</Label>
              <select
                id="res-type"
                value={mode}
                onChange={(e) => setMode(e.target.value as ResourceFormMode)}
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
              >
                {canUploadFiles && (
                  <option value="UPLOAD">Upload File (PDF / PPTX)</option>
                )}
                <option value="LINK">External Link</option>
                <option value="NOTE">Study Note</option>
                <option value="PDF">External PDF Link</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="res-title">Title</Label>
              <Input
                id="res-title"
                required
                placeholder="e.g., Zoho Round 3 Prep Slides"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="res-tags">Topic Tags (comma-separated)</Label>
              <Input
                id="res-tags"
                placeholder="DSA, SQL, OOP, Aptitude"
                value={topicTags}
                onChange={(e) => setTopicTags(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          {mode === "UPLOAD" && canUploadFiles && (
            <div className="space-y-1.5">
              <Label htmlFor="res-file">Select PDF or PPTX File (max 15 MB)</Label>
              <Input
                ref={fileInputRef}
                id="res-file"
                type="file"
                accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                required
                onChange={(e) =>
                  handleFileChange(e.target.files?.[0] ?? null)
                }
                className="mt-1.5 cursor-pointer"
              />
              {file && (
                <p className="text-xs text-muted-foreground">
                  Selected: <span className="font-medium">{file.name}</span> (
                  {formatFileSize(file.size)})
                </p>
              )}
            </div>
          )}

          {(mode === "LINK" || mode === "PDF") && (
            <div>
              <Label htmlFor="res-url">
                {mode === "PDF" ? "External PDF URL" : "URL"}
              </Label>
              <Input
                id="res-url"
                type="url"
                required
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="mt-1.5"
              />
            </div>
          )}

          {mode === "NOTE" && (
            <div>
              <Label htmlFor="res-content">Study Notes</Label>
              <Textarea
                id="res-content"
                required
                rows={4}
                placeholder="Key topics, patterns, or preparation checklist..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="mt-1.5"
              />
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              {success}
            </p>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting
              ? mode === "UPLOAD"
                ? "Uploading..."
                : "Adding..."
              : mode === "UPLOAD"
              ? "Upload Material"
              : "Add Resource"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
