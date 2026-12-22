"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AddResourceForm } from "@/components/add-resource-form";
import { InstantFilterBar } from "@/components/instant-filter-bar";
import { ResourceCard, type ResourceCardData } from "@/components/resource-card";
import { Card, CardContent } from "@/components/ui/card";

interface CompanyOption {
  id: string;
  name: string;
}

function syncResourceQuery(paramsObj: Record<string, string>) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(paramsObj)) {
    if (v.trim()) params.set(k, v.trim());
  }
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

export function FilterableResourcesView({
  resources,
  companies,
  isSignedIn,
  canManageMaterials,
}: {
  resources: ResourceCardData[];
  companies: CompanyOption[];
  isSignedIn: boolean;
  canManageMaterials: boolean;
}) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [tag, setTag] = useState(() => searchParams.get("tag")?.trim() ?? "");
  const [companyId, setCompanyId] = useState(
    () => searchParams.get("companyId") ?? ""
  );
  const [type, setType] = useState(() => searchParams.get("type") ?? "");

  useEffect(() => {
    syncResourceQuery({ q, tag, companyId, type });
  }, [q, tag, companyId, type]);

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const tagLower = tag.trim().toLowerCase();
    return resources.filter((res) => {
      if (companyId && res.company?.id !== companyId) return false;
      if (type && res.type !== type) return false;
      if (tagLower) {
        const hasTag = res.topicTags.some((t) =>
          t.toLowerCase().includes(tagLower)
        );
        if (!hasTag) return false;
      }
      if (qLower) {
        const matchesText =
          res.title.toLowerCase().includes(qLower) ||
          (res.content ?? "").toLowerCase().includes(qLower) ||
          (res.fileName ?? "").toLowerCase().includes(qLower) ||
          (res.company?.name ?? "").toLowerCase().includes(qLower);
        if (!matchesText) return false;
      }
      return true;
    });
  }, [resources, q, tag, companyId, type]);

  const hasActiveFilters = Boolean(q.trim() || tag.trim() || companyId || type);

  return (
    <div className="space-y-6">
      <InstantFilterBar
        textInputs={[
          {
            key: "q",
            value: q,
            onChange: setQ,
            placeholder: "Search title, filename, or notes...",
          },
          {
            key: "tag",
            value: tag,
            onChange: setTag,
            placeholder: "Topic tag (e.g. DSA)",
          },
        ]}
        selects={[
          {
            key: "companyId",
            value: companyId,
            onChange: setCompanyId,
            allLabel: "All companies",
            options: companies.map((c) => ({ value: c.id, label: c.name })),
          },
          {
            key: "type",
            value: type,
            onChange: setType,
            allLabel: "All types",
            options: [
              { value: "PDF", label: "PDF" },
              { value: "PPTX", label: "PPTX" },
              { value: "LINK", label: "Link" },
              { value: "NOTE", label: "Note" },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClearAll={() => {
          setQ("");
          setTag("");
          setCompanyId("");
          setType("");
        }}
      />

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No study resources match your filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((res) => (
            <ResourceCard
              key={res.id}
              resource={res}
              isSignedIn={isSignedIn}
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
