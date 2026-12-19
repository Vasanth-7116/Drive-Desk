"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Download,
  FileText,
  Lock,
  Trash2,
} from "lucide-react";
import { formatFileSize } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ResourceCardData {
  id: string;
  title: string;
  type: string;
  url: string | null;
  content: string | null;
  filePath: string | null;
  fileName: string | null;
  fileSize: number | null;
  topicTags: string[];
  company?: {
    id: string;
    name: string;
  } | null;
  uploadedByName: string;
}

export function ResourceCard({
  resource,
  isSignedIn,
  canManage,
}: {
  resource: ResourceCardData;
  isSignedIn: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/resources/${resource.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to delete resource");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while deleting resource");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            {resource.company && (
              <Link
                href={`/companies/${resource.company.id}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                {resource.company.name}
              </Link>
            )}
            <CardTitle className="text-base mt-0.5">{resource.title}</CardTitle>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary">{resource.type}</Badge>
            {canManage && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={deleting}
                onClick={handleDelete}
                title="Delete resource"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            )}
          </div>
        </div>
        <CardDescription>Shared by {resource.uploadedByName}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        {resource.content && (
          <p className="text-muted-foreground whitespace-pre-line">
            {resource.content}
          </p>
        )}

        {resource.filePath && (
          <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate font-medium text-foreground">
                {resource.fileName ?? "Uploaded Material"}
              </span>
              {resource.fileSize ? (
                <span className="shrink-0">
                  ({formatFileSize(resource.fileSize)})
                </span>
              ) : null}
            </div>

            {isSignedIn ? (
              <div className="flex flex-wrap gap-2">
                {resource.type === "PDF" && (
                  <a
                    href={`/api/resources/${resource.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open PDF <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={`/api/resources/${resource.id}/download?download=1`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {resource.type}
                </a>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Lock className="h-3.5 w-3.5" />
                Sign in to download
              </Link>
            )}
          </div>
        )}

        {!resource.filePath && resource.url && (
          <a
            href={resource.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Open Resource <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}

        {resource.topicTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {resource.topicTags.map((t) => (
              <Badge key={t} variant="outline" className="text-[11px]">
                {t}
              </Badge>
            ))}
          </div>
        )}

        {error && <p className="text-xs text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
