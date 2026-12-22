import { Suspense } from "react";
import { getCachedCompanies, getCachedResources } from "@/lib/cached-data";
import { requireUser } from "@/lib/session";
import { FilterableResourcesView } from "@/components/filterable-resources-view";

async function ResourcesContent() {
  const user = await requireUser();
  const [companies, resources] = await Promise.all([
    getCachedCompanies(),
    getCachedResources(),
  ]);

  const canManageMaterials =
    user.role === "ADMIN" || user.role === "MODERATOR";

  const serializedResources = resources.map((res) => ({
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
  }));

  return (
    <FilterableResourcesView
      resources={serializedResources}
      companies={companies}
      isSignedIn={Boolean(user)}
      canManageMaterials={canManageMaterials}
    />
  );
}

export default function ResourcesPage() {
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
        <ResourcesContent />
      </Suspense>
    </div>
  );
}
