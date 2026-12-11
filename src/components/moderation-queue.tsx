"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { formatDate, ROUND_TYPE_LABELS } from "@/lib/format";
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

export interface PendingQuestionItem {
  id: string;
  text: string;
  difficulty: string;
  topicTags: string[];
  createdAt: string;
  submittedBy: {
    name: string;
    email: string;
  };
  round: {
    roundNumber: number;
    type: string;
    drive: {
      roleTitle: string;
      company: {
        name: string;
      };
    };
  };
}

function ModerationCard({ item }: { item: PendingQuestionItem }) {
  const router = useRouter();
  const [tags, setTags] = useState(item.topicTags.join(", "));
  const [difficulty, setDifficulty] = useState(item.difficulty);
  const [busy, setBusy] = useState(false);

  async function decide(status: "APPROVED" | "REJECTED") {
    setBusy(true);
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
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              {item.round.drive.company.name} — {item.round.drive.roleTitle}
            </CardTitle>
            <CardDescription>
              Round {item.round.roundNumber} (
              {ROUND_TYPE_LABELS[item.round.type] ?? item.round.type}) •
              Submitted by {item.submittedBy.name} ({item.submittedBy.email}) on{" "}
              {formatDate(item.createdAt)}
            </CardDescription>
          </div>
          <Badge variant="secondary">PENDING</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-line">
          {item.text}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Verify Difficulty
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
              Verify Topic Tags
            </label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="DSA, SQL, OOP"
              className="mt-1"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={() => decide("APPROVED")}
            disabled={busy}
            size="sm"
          >
            <Check className="mr-1.5 h-4 w-4" />
            Approve & Publish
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
        </div>
      </CardContent>
    </Card>
  );
}

export function ModerationQueue({ items }: { items: PendingQuestionItem[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          The moderation queue is clear. No pending questions right now.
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
