"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, RotateCcw, Save, Trash2, X } from "lucide-react";
import { formatDate, formatDateTime, ROUND_TYPE_LABELS } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ModerationQuestionItem {
  id: string;
  text: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  difficulty: string;
  topicTags: string[];
  createdAt: string;
  updatedAt: string;
  submittedBy: {
    name: string;
    email: string;
  };
  round: {
    roundNumber: number;
    type: string;
    drive: {
      id: string;
      roleTitle: string;
      company: {
        id: string;
        name: string;
      };
    };
  };
}

const STATUS_BADGE: Record<
  ModerationQuestionItem["status"],
  { label: string; variant: "secondary" | "default" | "destructive" }
> = {
  PENDING: { label: "PENDING", variant: "secondary" },
  APPROVED: { label: "PUBLISHED", variant: "default" },
  REJECTED: { label: "REJECTED", variant: "destructive" },
};

function ModerationCard({ item }: { item: ModerationQuestionItem }) {
  const router = useRouter();
  const [tags, setTags] = useState(item.topicTags.join(", "));
  const [difficulty, setDifficulty] = useState(item.difficulty);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  async function decide(status: "APPROVED" | "REJECTED" | "PENDING") {
    setBusy(true);
    setError(null);
    setSavedNote(null);
    try {
      const res = await fetch(`/api/questions/${item.id}/moderate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          difficulty,
          topicTags: tags,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to update question status.");
        return;
      }
      if (status === item.status) {
        setSavedNote("Changes saved and published.");
      }
      router.refresh();
    } catch {
      setError("Network error while updating question.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePermanently() {
    setBusy(true);
    setError(null);
    setSavedNote(null);
    try {
      const res = await fetch(`/api/questions/${item.id}/moderate`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to delete question.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while deleting question.");
    } finally {
      setBusy(false);
    }
  }

  const badge = STATUS_BADGE[item.status];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">
                {item.round.drive.company.name} — {item.round.drive.roleTitle}
              </CardTitle>
              <Link
                href={`/drives/${item.round.drive.id}`}
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                View Drive <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <CardDescription>
              Round {item.round.roundNumber} (
              {ROUND_TYPE_LABELS[item.round.type] ?? item.round.type}) •
              Submitted by {item.submittedBy.name} ({item.submittedBy.email}) on{" "}
              {formatDate(item.createdAt)}
              {item.status !== "PENDING" &&
                ` • Updated ${formatDateTime(item.updatedAt)}`}
            </CardDescription>
          </div>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-line">
          {item.text}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              {item.status === "PENDING" ? "Verify Difficulty" : "Difficulty"}
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
            >
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">
              {item.status === "PENDING" ? "Verify Topic Tags" : "Topic Tags"}
            </label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="DSA, SQL, OOP"
              className="mt-1"
            />
          </div>
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}
        {savedNote && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400">
            {savedNote}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {item.status === "PENDING" && (
            <>
              <Button
                onClick={() => decide("APPROVED")}
                disabled={busy}
                size="sm"
              >
                <Check className="mr-1.5 h-4 w-4" />
                Approve &amp; Publish
              </Button>
              <Button
                onClick={() => decide("REJECTED")}
                disabled={busy}
                size="sm"
                variant="destructive"
              >
                <X className="mr-1.5 h-4 w-4" />
                Reject
              </Button>
            </>
          )}

          {item.status === "APPROVED" && (
            <>
              <Button
                onClick={() => decide("APPROVED")}
                disabled={busy}
                size="sm"
                variant="outline"
              >
                <Save className="mr-1.5 h-4 w-4" />
                Save Changes
              </Button>
              <Button
                onClick={() => decide("PENDING")}
                disabled={busy}
                size="sm"
                variant="secondary"
              >
                <RotateCcw className="mr-1.5 h-4 w-4" />
                Unpublish to Pending
              </Button>
              <Button
                onClick={() => decide("REJECTED")}
                disabled={busy}
                size="sm"
                variant="destructive"
              >
                <X className="mr-1.5 h-4 w-4" />
                Reject
              </Button>
            </>
          )}

          {item.status === "REJECTED" && (
            <>
              <Button
                onClick={() => decide("APPROVED")}
                disabled={busy}
                size="sm"
              >
                <Check className="mr-1.5 h-4 w-4" />
                Approve &amp; Publish
              </Button>
              <Button
                onClick={() => decide("PENDING")}
                disabled={busy}
                size="sm"
                variant="secondary"
              >
                <RotateCcw className="mr-1.5 h-4 w-4" />
                Move to Pending
              </Button>
              {!confirmDelete ? (
                <Button
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy}
                  size="sm"
                  variant="destructive"
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Delete Permanently
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={deletePermanently}
                    disabled={busy}
                    size="sm"
                    variant="destructive"
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Confirm Delete
                  </Button>
                  <Button
                    onClick={() => setConfirmDelete(false)}
                    disabled={busy}
                    size="sm"
                    variant="ghost"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function QueueList({
  items,
  emptyText,
}: {
  items: ModerationQuestionItem[];
  emptyText: string;
}) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          {emptyText}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <ModerationCard key={item.id} item={item} />
      ))}
    </div>
  );
}

export function ModerationQueue({
  pending,
  approved,
  rejected,
  rejectedTotal,
}: {
  pending: ModerationQuestionItem[];
  approved: ModerationQuestionItem[];
  rejected: ModerationQuestionItem[];
  rejectedTotal: number;
}) {
  const router = useRouter();
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  async function clearAllRejected() {
    setClearingAll(true);
    setClearError(null);
    try {
      const res = await fetch("/api/questions/rejected", {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setClearError(data.error ?? "Failed to clear rejected submissions.");
        return;
      }
      setConfirmClearAll(false);
      router.refresh();
    } catch {
      setClearError("Network error while clearing rejected submissions.");
    } finally {
      setClearingAll(false);
    }
  }

  return (
    <Tabs defaultValue="pending" className="space-y-4">
      <TabsList className="flex-wrap h-auto">
        <TabsTrigger value="pending">
          Pending Review ({pending.length})
        </TabsTrigger>
        <TabsTrigger value="approved">
          Approved &amp; Published ({approved.length})
        </TabsTrigger>
        <TabsTrigger value="rejected">
          Rejected ({rejectedTotal})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="pending">
        <QueueList
          items={pending}
          emptyText="The moderation queue is clear. No pending questions right now."
        />
      </TabsContent>

      <TabsContent value="approved">
        <QueueList
          items={approved}
          emptyText="No approved and published questions yet."
        />
      </TabsContent>

      <TabsContent value="rejected" className="space-y-4">
        {rejectedTotal > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3">
            <div className="text-sm text-muted-foreground">
              Showing {rejected.length} of {rejectedTotal} rejected{" "}
              {rejectedTotal === 1 ? "submission" : "submissions"}.
            </div>
            {!confirmClearAll ? (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setConfirmClearAll(true)}
                disabled={clearingAll}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Clear All Rejected
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={clearAllRejected}
                  disabled={clearingAll}
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  {clearingAll
                    ? "Clearing..."
                    : `Confirm Clear All (${rejectedTotal})`}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmClearAll(false)}
                  disabled={clearingAll}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}
        {clearError && <p className="text-xs text-destructive">{clearError}</p>}
        <QueueList
          items={rejected}
          emptyText="No rejected submissions."
        />
      </TabsContent>
    </Tabs>
  );
}
