"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ROUND_TYPE_LABELS } from "@/lib/format";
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

interface DriveOption {
  id: string;
  roleTitle: string;
  driveDate: string;
  eligibleBatch?: string | null;
  companyName: string;
  rounds: {
    id: string;
    roundNumber: number;
    type: string;
    description: string | null;
  }[];
}

export function SubmitExperienceForm({
  drives,
  defaultDriveId,
}: {
  drives: DriveOption[];
  defaultDriveId?: string;
}) {
  const router = useRouter();
  const initialDriveId = defaultDriveId ?? drives[0]?.id ?? "";

  const [driveId, setDriveId] = useState(initialDriveId);
  const [roundId, setRoundId] = useState("");
  const [text, setText] = useState("");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [topicTags, setTopicTags] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedDrive = useMemo(
    () => drives.find((d) => d.id === driveId),
    [drives, driveId]
  );

  const availableRounds = selectedDrive?.rounds ?? [];
  const hasRounds = availableRounds.length > 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasRounds || !roundId) {
      setError("Please select a round for this drive.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          roundId,
          text,
          difficulty,
          topicTags,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit question");
        return;
      }

      setText("");
      setTopicTags("");

      const isApproved = data.question?.status === "APPROVED";
      setSuccess(
        isApproved
          ? "Question published immediately!"
          : "Submitted! A moderator will review and publish it shortly."
      );
      router.refresh();
    } catch {
      setError("Network error while submitting");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Interview Question</CardTitle>
        <CardDescription>
          Help juniors prepare by sharing questions asked in a past drive round.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="sub-drive">Past Campus Drive</Label>
            <select
              id="sub-drive"
              required
              value={driveId}
              onChange={(e) => {
                setDriveId(e.target.value);
                setRoundId("");
              }}
              className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
            >
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.companyName} — {d.roleTitle} (
                  {new Date(d.driveDate).getFullYear()}
                  {d.eligibleBatch ? ` • ${d.eligibleBatch}` : ""})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="sub-round">Round</Label>
            {hasRounds ? (
              <select
                id="sub-round"
                required
                value={roundId}
                onChange={(e) => setRoundId(e.target.value)}
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="">Choose a round</option>
                {availableRounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    Round {r.roundNumber}: {ROUND_TYPE_LABELS[r.type] ?? r.type}
                    {r.description ? ` — ${r.description}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-1.5 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                No rounds have been added to this drive yet. Ask the Placement
                Cell to add rounds before submitting questions.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="sub-text">Question / Prompt Asked</Label>
            <Textarea
              id="sub-text"
              required
              rows={4}
              placeholder="Describe the exact coding problem, SQL query, system design prompt, or technical question..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-1.5"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sub-diff">Difficulty</Label>
              <select
                id="sub-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div>
              <Label htmlFor="sub-tags">Topic Tags (comma-separated)</Label>
              <Input
                id="sub-tags"
                placeholder="DSA, Arrays, SQL, OS"
                value={topicTags}
                onChange={(e) => setTopicTags(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              {success}
            </p>
          )}

          <Button type="submit" disabled={submitting || !hasRounds}>
            {submitting ? "Submitting..." : "Submit Question"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
