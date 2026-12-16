"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDate, ROUND_TYPE_LABELS } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface MySubmissionItem {
  id: string;
  text: string;
  status: string;
  createdAt: string;
  driveId: string;
  companyName: string;
  roundNumber: number;
  roundType: string;
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

export function MySubmissionsList({
  submissions,
}: {
  submissions: MySubmissionItem[];
}) {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [expanded, setExpanded] = useState(false);

  const counts = {
    ALL: submissions.length,
    PENDING: submissions.filter((s) => s.status === "PENDING").length,
    APPROVED: submissions.filter((s) => s.status === "APPROVED").length,
    REJECTED: submissions.filter((s) => s.status === "REJECTED").length,
  };

  const filtered =
    filter === "ALL"
      ? submissions
      : submissions.filter((s) => s.status === filter);

  const DEFAULT_VISIBLE = 4;
  const visibleItems = expanded
    ? filtered
    : filtered.slice(0, DEFAULT_VISIBLE);
  const hasMore = filtered.length > DEFAULT_VISIBLE;

  const pills: { key: StatusFilter; label: string }[] = [
    { key: "ALL", label: `All (${counts.ALL})` },
    { key: "PENDING", label: `Pending (${counts.PENDING})` },
    { key: "APPROVED", label: `Approved (${counts.APPROVED})` },
    ...(counts.REJECTED > 0
      ? [{ key: "REJECTED" as const, label: `Rejected (${counts.REJECTED})` }]
      : []),
  ];

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3 space-y-3">
        <div>
          <CardTitle className="text-base">My Recent Submissions</CardTitle>
          <CardDescription>
            Track moderation status of questions you shared
          </CardDescription>
        </div>

        {submissions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pills.map((pill) => (
              <Button
                key={pill.key}
                type="button"
                size="xs"
                variant={filter === pill.key ? "default" : "outline"}
                onClick={() => {
                  setFilter(pill.key);
                  setExpanded(false);
                }}
              >
                {pill.label}
              </Button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {submissions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You haven&apos;t submitted any questions yet.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No {filter.toLowerCase()} submissions.
          </p>
        ) : (
          <>
            <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {visibleItems.map((q) => (
                <div
                  key={q.id}
                  className="rounded-lg border p-3 text-xs space-y-1.5 bg-background"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/drives/${q.driveId}`}
                      className="font-medium hover:underline leading-snug"
                    >
                      {q.companyName} • R{q.roundNumber} (
                      {ROUND_TYPE_LABELS[q.roundType] ?? q.roundType})
                    </Link>
                    <Badge
                      variant={
                        q.status === "APPROVED"
                          ? "default"
                          : q.status === "REJECTED"
                          ? "destructive"
                          : "secondary"
                      }
                      className="shrink-0 text-[10px]"
                    >
                      {q.status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                    {q.text}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(q.createdAt)}
                  </p>
                </div>
              ))}
            </div>

            {hasMore && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full text-xs"
                onClick={() => setExpanded((prev) => !prev)}
              >
                {expanded
                  ? "Show fewer"
                  : `Show all ${filtered.length} submissions`}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
