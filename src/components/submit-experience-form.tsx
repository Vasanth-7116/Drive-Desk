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

function getNextRoundNumber(
  rounds: { roundNumber: number }[] | undefined
): number {
  if (!rounds || rounds.length === 0) return 1;
  return Math.max(...rounds.map((r) => r.roundNumber)) + 1;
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
  const initialDrive = drives.find((d) => d.id === initialDriveId);

  const [driveId, setDriveId] = useState(initialDriveId);
  const [roundMode, setRoundMode] = useState<"existing" | "new">("existing");
  const [roundId, setRoundId] = useState("");
  const [roundNumber, setRoundNumber] = useState(() =>
    String(getNextRoundNumber(initialDrive?.rounds))
  );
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
  const nextRoundNumber = getNextRoundNumber(availableRounds);
  const effectiveMode =
    availableRounds.length === 0 ? "new" : roundMode;

  const duplicateRound =
    effectiveMode === "new"
      ? availableRounds.find((r) => r.roundNumber === Number(roundNumber))
      : undefined;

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
      if (effectiveMode === "new" && data.question?.roundId) {
        setRoundMode("existing");
        setRoundId(data.question.roundId);
        setRoundDescription("");
        setRoundNumber(String(nextRoundNumber + 1));
      }

      const isApproved = data.question?.status === "APPROVED";
      setSuccess(
        isApproved
          ? "Question published immediately!"
          : data.createdNewRound
          ? "New round added! Your question is pending moderator approval."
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
                const nextId = e.target.value;
                setDriveId(nextId);
                setRoundId("");
                const nextDrive = drives.find((d) => d.id === nextId);
                setRoundNumber(String(getNextRoundNumber(nextDrive?.rounds)));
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
                onClick={() => {
                  setRoundMode("new");
                  setRoundNumber(String(nextRoundNumber));
                }}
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
              {duplicateRound && (
                <p className="text-xs text-destructive sm:col-span-3">
                  Round {duplicateRound.roundNumber} (
                  {ROUND_TYPE_LABELS[duplicateRound.type] ??
                    duplicateRound.type}
                  ) already exists for this drive. Next unused round is{" "}
                  {nextRoundNumber}.
                </p>
              )}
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

          <Button type="submit" disabled={submitting || Boolean(duplicateRound)}>
            {submitting ? "Submitting..." : "Submit Question"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
