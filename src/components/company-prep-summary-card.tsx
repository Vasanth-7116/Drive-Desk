"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { RagMarkdown } from "@/components/rag-markdown";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function CompanyPrepSummaryCard({
  companyId,
  companyName,
  initialSummary,
  initialGeneratedAt,
}: {
  companyId: string;
  companyName: string;
  initialSummary: string | null;
  initialGeneratedAt: string | null;
}) {
  const [summary, setSummary] = useState<string | null>(initialSummary);
  const [generatedAt, setGeneratedAt] = useState<string | null>(
    initialGeneratedAt
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/companies/${companyId}/prep-summary`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate preparation summary.");
        return;
      }
      setSummary(data.prepSummary);
      setGeneratedAt(data.generatedAt);
    } catch {
      setError("Network error while generating summary.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Preparation Guide
          </CardTitle>
          <CardDescription>
            Synthesized from {companyName}&apos;s past drives, rounds, notes,
            approved questions, and study resources
            {generatedAt
              ? ` • Updated ${new Intl.DateTimeFormat("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }).format(new Date(generatedAt))}`
              : ""}
          </CardDescription>
        </div>

        <Button
          type="button"
          size="sm"
          variant={summary ? "outline" : "default"}
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              {summary ? "Refresh AI Guide" : "Generate AI Guide"}
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent>
        {error && (
          <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        {summary ? (
          <div className="rounded-xl border bg-muted/20 p-4">
            <RagMarkdown content={summary} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Click &ldquo;Generate AI Guide&rdquo; to create a tailored topic and
            round preparation summary for {companyName} using Gemini RAG.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

