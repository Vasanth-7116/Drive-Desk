import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ResourceType } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { AddResourceForm } from "@/components/add-resource-form";
import { AutoFilterBar } from "@/components/auto-filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ResourcesSearchParams {
  companyId?: string;
  tag?: string;
  type?: string;
  q?: string;
}

async function ResourcesContent({
  searchParams,
}: {
  searchParams: Promise<ResourcesSearchParams>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const companies = await db.company.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  const companyId = params.companyId ?? "";
  const tag = params.tag?.trim() ?? "";
  const type = params.type ?? "";
  const q = params.q?.trim() ?? "";
  const validTypes = ["LINK", "NOTE", "PDF"];

  const resources = await db.resource.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      ...(validTypes.includes(type) ? { type: type as ResourceType } : {}),
      ...(tag ? { topicTags: { has: tag } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { content: { contains: q, mode: "insensitive" } },
              { company: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      company: { select: { id: true, name: true } },
      uploadedBy: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-6">
      <AutoFilterBar
        textInputs={[
          {
            name: "q",
            defaultValue: q,
            placeholder: "Search title, company, or notes...",
          },
          {
            name: "tag",
            defaultValue: tag,
            placeholder: "Topic tag (e.g. DSA)",
          },
        ]}
        selects={[
          {
            name: "companyId",
            defaultValue: companyId,
            allLabel: "All companies",
            options: companies.map((c) => ({ value: c.id, label: c.name })),
          },
          {
            name: "type",
            defaultValue: type,
            allLabel: "All types",
            options: [
              { value: "LINK", label: "Link" },
              { value: "NOTE", label: "Note" },
              { value: "PDF", label: "PDF" },
            ],
          },
        ]}
      />

      {resources.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No study resources match your filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resources.map((res) => (
            <Card key={res.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/companies/${res.company.id}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {res.company.name}
                    </Link>
                    <CardTitle className="text-base mt-0.5">{res.title}</CardTitle>
                  </div>
                  <Badge variant="secondary">{res.type}</Badge>
                </div>
                <CardDescription>Shared by {res.uploadedBy.name}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {res.content && (
                  <p className="text-muted-foreground whitespace-pre-line">
                    {res.content}
                  </p>
                )}
                {res.url && (
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    Open Resource <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                {res.topicTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {res.topicTags.map((t) => (
                      <Badge key={t} variant="outline" className="text-[11px]">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {user ? (
        <AddResourceForm companies={companies} defaultCompanyId={companyId} />
      ) : (
        <Card>
          <CardContent className="py-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">
              Sign in with your college email to share company prep links and
              notes.
            </span>
            <Button asChild size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<ResourcesSearchParams>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Study Resources</h1>
        <p className="text-sm text-muted-foreground">
          Company-specific prep guides, links, and student study notes tagged by
          topic.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-44 animate-pulse rounded-xl bg-muted" />
            <div className="h-44 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <ResourcesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
