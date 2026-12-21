import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  Layers,
  Sparkles,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { checkDriveSubmissionEligibility } from "@/lib/eligibility";
import {
  recomputeCompanyInsights,
  type RoundPatternItem,
  type TopicCount,
} from "@/lib/insights";
import {
  DIFFICULTY_LABELS,
  formatDate,
  ROUND_TYPE_LABELS,
} from "@/lib/format";
import { BookmarkButton } from "@/components/bookmark-button";
import { CompanyPrepSummaryCard } from "@/components/company-prep-summary-card";
import { DriveCard } from "@/components/drive-card";
import { ResourceCard } from "@/components/resource-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

async function CompanyDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const company = await db.company.findUnique({
    where: { id },
    include: {
      drives: {
        orderBy: { driveDate: "desc" },
        include: {
          company: { select: { id: true, name: true } },
          eligibleDepartments: {
            include: { department: { select: { id: true, code: true } } },
          },
          rounds: {
            orderBy: { roundNumber: "asc" },
            include: {
              questions: {
                where: { status: "APPROVED" },
                orderBy: { createdAt: "desc" },
              },
            },
          },
          _count: { select: { rounds: true } },
        },
      },
      aiInsights: true,
    },
  });

  if (!company) {
    notFound();
  }

  const companyResources = user
    ? await db.resource.findMany({
        where: { companyId: company.id },
        orderBy: { createdAt: "desc" },
        include: {
          uploadedBy: { select: { name: true } },
        },
      })
    : [];

  let insight = company.aiInsights[0] ?? null;
  if (!insight) {
    insight = await recomputeCompanyInsights(company.id);
  }

  const mostAskedTopics = Array.isArray(insight?.mostAskedTopics)
    ? (insight.mostAskedTopics as unknown as TopicCount[])
    : [];
  const roundPattern = Array.isArray(insight?.roundPattern)
    ? (insight.roundPattern as unknown as RoundPatternItem[])
    : [];

  const isBookmarked = user
    ? Boolean(
        await db.bookmark.findUnique({
          where: {
            userId_companyId: {
              userId: user.id,
              companyId: company.id,
            },
          },
        })
      )
    : false;

  const approvedQuestions = company.drives.flatMap((drive) =>
    drive.rounds.flatMap((round) =>
      round.questions.map((question) => ({
        ...question,
        driveId: drive.id,
        driveRole: drive.roleTitle,
        driveYear: new Date(drive.driveDate).getFullYear(),
        roundNumber: round.roundNumber,
        roundType: round.type,
      }))
    )
  );

  // Deduplicate round pattern by roundNumber keeping most common round type
  const typicalRoundsMap = new Map<number, RoundPatternItem>();
  for (const item of roundPattern) {
    const existing = typicalRoundsMap.get(item.roundNumber);
    if (!existing || item.count > existing.count) {
      typicalRoundsMap.set(item.roundNumber, item);
    }
  }
  const typicalRounds = Array.from(typicalRoundsMap.values()).sort(
    (a, b) => a.roundNumber - b.roundNumber
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight">{company.name}</h1>
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                Careers <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          {company.description && (
            <p className="text-sm text-muted-foreground">
              {company.description}
            </p>
          )}
        </div>

        {user?.role !== "ADMIN" && (
          <div className="flex flex-wrap gap-2">
            <BookmarkButton
              companyId={company.id}
              initialBookmarked={isBookmarked}
              isSignedIn={Boolean(user)}
            />
            {(() => {
              const latestEligibleCompleted = company.drives.find(
                (d) =>
                  checkDriveSubmissionEligibility(
                    {
                      departmentId: user.departmentId,
                      departmentCode: user.department?.code ?? null,
                      year: user.year,
                    },
                    d
                  ).eligible
              );
              return latestEligibleCompleted ? (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/submit?driveId=${latestEligibleCompleted.id}`}>
                    Submit Experience
                  </Link>
                </Button>
              ) : null;
            })()}
          </div>
        )}
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Most Asked Topics
            </CardTitle>
            <CardDescription>
              Computed from {approvedQuestions.length} approved student{" "}
              {approvedQuestions.length === 1 ? "question" : "questions"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mostAskedTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Not enough approved questions yet to rank topics.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {mostAskedTopics.map((item) => (
                  <Badge
                    key={item.topic}
                    variant="secondary"
                    className="px-3 py-1 text-xs"
                  >
                    {item.topic} ({item.count})
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-primary" />
              Typical Round Pattern
            </CardTitle>
            <CardDescription>
              Observed across {company.drives.length} campus{" "}
              {company.drives.length === 1 ? "drive" : "drives"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {typicalRounds.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No round pattern recorded yet.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {typicalRounds.map((r, idx) => (
                  <div key={r.roundNumber} className="flex items-center gap-2">
                    <span className="rounded-md border bg-muted/60 px-2.5 py-1 font-medium">
                      R{r.roundNumber}: {ROUND_TYPE_LABELS[r.type] ?? r.type}
                    </span>
                    {idx < typicalRounds.length - 1 && (
                      <span className="text-muted-foreground">→</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <CompanyPrepSummaryCard
        companyId={company.id}
        companyName={company.name}
        initialSummary={insight?.prepSummary ?? null}
        initialGeneratedAt={
          insight?.prepSummary ? insight.generatedAt.toISOString() : null
        }
      />

      <Tabs defaultValue="drives" className="space-y-4">
        <TabsList>
          <TabsTrigger value="drives">
            Drives ({company.drives.length})
          </TabsTrigger>
          <TabsTrigger value="questions">
            Questions ({approvedQuestions.length})
          </TabsTrigger>
          <TabsTrigger value="resources">
            {user ? `Resources (${companyResources.length})` : "Resources"}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drives">
          {company.drives.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No drives logged for {company.name} yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {company.drives.map((drive) => (
                <DriveCard key={drive.id} drive={drive} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="questions" className="space-y-3">
          {approvedQuestions.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No approved questions yet.{" "}
                <Link href="/submit" className="text-primary hover:underline">
                  Be the first to contribute
                </Link>
              </CardContent>
            </Card>
          ) : (
            approvedQuestions.map((q) => (
              <Card key={q.id}>
                <CardContent className="pt-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <Link
                      href={`/drives/${q.driveId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {q.driveYear} • {q.driveRole} • Round {q.roundNumber} (
                      {ROUND_TYPE_LABELS[q.roundType] ?? q.roundType})
                    </Link>
                    <span>{formatDate(q.createdAt)}</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line">
                    {q.text}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {DIFFICULTY_LABELS[q.difficulty] ?? q.difficulty}
                    </Badge>
                    {q.topicTags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="outline"
                        className="text-[11px]"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="resources" className="space-y-3">
          {!user ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Sign in with your college email to view and download study
                  resources for {company.name}.
                </p>
                <Button asChild size="sm">
                  <Link href="/login">Sign in</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex justify-end">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/resources?companyId=${company.id}`}>
                    <BookOpen className="mr-1.5 h-4 w-4" />
                    Browse All Resources
                  </Link>
                </Button>
              </div>
              {companyResources.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    No study resources added for {company.name} yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {companyResources.map((res) => (
                    <ResourceCard
                      key={res.id}
                      resource={{
                        id: res.id,
                        title: res.title,
                        type: res.type,
                        url: res.url,
                        content: res.content,
                        filePath: res.filePath,
                        fileName: res.fileName,
                        fileSize: res.fileSize,
                        topicTags: res.topicTags,
                        uploadedByName: res.uploadedBy.name,
                      }}
                      isSignedIn={true}
                      canManage={
                        user.role === "ADMIN" || user.role === "MODERATOR"
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <CompanyDetailContent params={params} />
    </Suspense>
  );
}
