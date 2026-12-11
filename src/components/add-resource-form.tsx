"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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

export function AddResourceForm({
  companies,
  defaultCompanyId,
}: {
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
}) {
  const router = useRouter();
  const [companyId, setCompanyId] = useState(defaultCompanyId ?? "");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"LINK" | "NOTE" | "PDF">("LINK");
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [topicTags, setTopicTags] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          title,
          type,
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
      setTitle("");
      setUrl("");
      setContent("");
      setTopicTags("");
      setSuccess("Resource added!");
      router.refresh();
    } catch {
      setError("Network error while adding resource");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Share a Study Resource</CardTitle>
        <CardDescription>
          Add a helpful link, external PDF URL, or study note for a company.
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
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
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
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "LINK" | "NOTE" | "PDF")
                }
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="LINK">External Link</option>
                <option value="NOTE">Study Note</option>
                <option value="PDF">PDF Link</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="res-title">Title</Label>
              <Input
                id="res-title"
                required
                placeholder="e.g., Zoho Round 3 Practice Problems"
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

          {type !== "NOTE" && (
            <div>
              <Label htmlFor="res-url">
                {type === "PDF" ? "PDF URL (Drive / Cloud link)" : "URL"}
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

          {type === "NOTE" && (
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
            {submitting ? "Adding..." : "Add Resource"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
