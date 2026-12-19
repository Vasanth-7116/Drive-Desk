import { Suspense } from "react";
import { ResourceType } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { AddResourceForm } from "@/components/add-resource-form";
import { AutoFilterBar } from "@/components/auto-filter-bar";
import { ResourceCard } from "@/components/resource-card";
import { Card, CardContent } from "@/components/ui/card";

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
  const user = await requireUser();
  const params = await searchParams;
  const canManageMaterials =
    user.role === "ADMIN" || user.role === "MODERATOR";

  const companies = await db.company.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  const companyId = params.companyId ?? "";
  const tag = params.tag?.trim() ?? "";
  const type = params.type ?? "";
  const q = params.q?.trim() ?? "";
  const validTypes = ["LINK", "NOTE", "PDF", "PPTX"];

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
              { fileName: { contains: q, mode: "insensitive" } },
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
            placeholder: "Search title, filename, or notes...",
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
              { value: "PDF", label: "PDF" },
              { value: "PPTX", label: "PPTX" },
              { value: "LINK", label: "Link" },
              { value: "NOTE", label: "Note" },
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
                company: res.company,
                uploadedByName: res.uploadedBy.name,
              }}
              isSignedIn={Boolean(user)}
              canManage={canManageMaterials}
            />
          ))}
        </div>
      )}

      {canManageMaterials && (
        <AddResourceForm
          companies={companies}
          defaultCompanyId={companyId}
          canUploadFiles={true}
        />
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
          Company-specific PDFs, PPTX slides, prep links, and study notes tagged
          by topic.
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
