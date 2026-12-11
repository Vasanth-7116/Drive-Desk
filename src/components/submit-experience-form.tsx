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
  const [driveId, setDriveId] = useState(defaultDriveId ?? drives[0]?.id ?? "");
  const [roundMode, setRoundMode] = useState<"existing" | "new">("existing");
  const [roundId, setRoundId] = useState("");
  const [roundNumber, setRoundNumber] = useState("1");
  const [roundType, setRoundType] = useState("TECHNICAL");
  const [roundDescription, setRoundDescription] = useState("");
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
  const effectiveMode =
    availableRounds.length === 0 ? "new" : roundMode;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          roundId: effectiveMode === "existing" ? roundId : "",
          roundNumber: effectiveMode === "new" ? Number(roundNumber) : undefined,
          roundType: effectiveMode === "new" ? roundType : undefined,
          roundDescription:
            effectiveMode === "new" ? roundDescription : undefined,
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
      setSuccess(
        data.question?.status === "APPROVED"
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
          Help juniors prepare by sharing questions asked in a drive round.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="sub-drive">Campus Drive</Label>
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
                  {new Date(d.driveDate).getFullYear()})
                </option>
              ))}
            </select>
          </div>

          {availableRounds.length > 0 && (
            <div className="flex gap-2 text-xs">
              <Button
                type="button"
                size="sm"
                variant={effectiveMode === "existing" ? "default" : "outline"}
                onClick={() => setRoundMode("existing")}
              >
                Select Existing Round
              </Button>
              <Button
                type="button"
                size="sm"
                variant={effectiveMode === "new" ? "default" : "outline"}
                onClick={() => setRoundMode("new")}
              >
                Add New Round
              </Button>
            </div>
          )}

          {effectiveMode === "existing" ? (
            <div>
              <Label htmlFor="sub-round">Round</Label>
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
            </div>
          ) : (
            <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="new-r-num">Round #</Label>
                <Input
                  id="new-r-num"
                  type="number"
                  min={1}
                  max={15}
                  required
                  value={roundNumber}
                  onChange={(e) => setRoundNumber(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="new-r-type">Round Type</Label>
                <select
                  id="new-r-type"
                  value={roundType}
                  onChange={(e) => setRoundType(e.target.value)}
                  className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                >
                  <option value="APTITUDE">Aptitude</option>
                  <option value="CODING">Coding</option>
                  <option value="TECHNICAL">Technical Interview</option>
                  <option value="HR">HR Interview</option>
                  <option value="GD">Group Discussion</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <Label htmlFor="new-r-desc">Round Summary</Label>
                <Input
                  id="new-r-desc"
                  placeholder="e.g., 2 DSA problems"
                  value={roundDescription}
                  onChange={(e) => setRoundDescription(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
          )}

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

          <Button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Question"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
