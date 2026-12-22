"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Activity } from "lucide-react";
import { DriveCard, type DriveCardData } from "@/components/drive-card";
import {
  OngoingDriveCard,
  type OngoingDriveCardData,
} from "@/components/ongoing-drive-card";
import { InstantFilterBar } from "@/components/instant-filter-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

interface CompanyOption {
  id: string;
  name: string;
}

function syncUrlQuery(paramsObj: Record<string, string>) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(paramsObj)) {
    if (v.trim()) params.set(k, v.trim());
  }
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

function matchesSearchText(
  drive: {
    roleTitle: string;
    eligibleBatch?: string | null;
    company: { name: string };
  },
  query: string
) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    drive.roleTitle.toLowerCase().includes(q) ||
    drive.company.name.toLowerCase().includes(q) ||
    (drive.eligibleBatch ?? "").toLowerCase().includes(q)
  );
}

function matchesDepartment(
  eligibleDepartments: { department: { id: string } }[],
  deptId: string
) {
  if (!deptId) return true;
  return eligibleDepartments.some((d) => d.department.id === deptId);
}

export function FilterableUpcomingDrives({
  drives,
  departments,
  studentProfile,
}: {
  drives: DriveCardData[];
  departments: DepartmentOption[];
  studentProfile?: {
    departmentId: string | null;
    departmentCode: string | null;
    cgpa: number | null;
  } | null;
}) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [dept, setDept] = useState(() => searchParams.get("dept") ?? "");
  const [type, setType] = useState(() => searchParams.get("type") ?? "");
  const [eligibleOnly, setEligibleOnly] = useState(
    () => searchParams.get("eligibleOnly") === "1"
  );

  useEffect(() => {
    syncUrlQuery({
      q,
      dept,
      type,
      eligibleOnly: eligibleOnly ? "1" : "",
    });
  }, [q, dept, type, eligibleOnly]);

  const filtered = useMemo(() => {
    return drives.filter((d) => {
      if (!matchesSearchText(d, q)) return false;
      if (!matchesDepartment(d.eligibleDepartments, dept)) return false;
      if (type && d.placementType !== type) return false;
      if (eligibleOnly && studentProfile) {
        if (
          studentProfile.departmentId &&
          !matchesDepartment(d.eligibleDepartments, studentProfile.departmentId)
        ) {
          return false;
        }
        if (
          studentProfile.cgpa !== null &&
          d.minCgpa > studentProfile.cgpa
        ) {
          return false;
        }
      }
      return true;
    });
  }, [drives, q, dept, type, eligibleOnly, studentProfile]);

  const hasActiveFilters = Boolean(q.trim() || dept || type || eligibleOnly);

  return (
    <div className="space-y-6">
      <InstantFilterBar
        textInputs={[
          {
            key: "q",
            value: q,
            onChange: setQ,
            placeholder: "Search company or role...",
            wide: true,
          },
        ]}
        selects={[
          {
            key: "dept",
            value: dept,
            onChange: setDept,
            allLabel: "All departments",
            options: departments.map((d) => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            })),
          },
          {
            key: "type",
            value: type,
            onChange: setType,
            allLabel: "All placement types",
            options: [
              { value: "FULL_TIME", label: "Full-Time" },
              { value: "INTERN_PPO", label: "Internship + PPO" },
              { value: "INTERNSHIP", label: "Internship" },
            ],
          },
        ]}
        checkbox={
          studentProfile
            ? {
                checked: eligibleOnly,
                onChange: setEligibleOnly,
                label: `Only show drives matching my profile (${
                  studentProfile.departmentCode ?? "any dept"
                }, CGPA ${studentProfile.cgpa !== null ? studentProfile.cgpa : "unset"})`,
              }
            : undefined
        }
        hasActiveFilters={hasActiveFilters}
        onClearAll={() => {
          setQ("");
          setDept("");
          setType("");
          setEligibleOnly(false);
        }}
      />

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No upcoming drives found matching those filters.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drive) => (
            <DriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FilterableOngoingDrives({
  drives,
  departments,
}: {
  drives: OngoingDriveCardData[];
  departments: DepartmentOption[];
}) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [dept, setDept] = useState(() => searchParams.get("dept") ?? "");

  useEffect(() => {
    syncUrlQuery({ q, dept });
  }, [q, dept]);

  const filtered = useMemo(() => {
    return drives.filter((d) => {
      if (!matchesSearchText(d, q)) return false;
      if (!matchesDepartment(d.eligibleDepartments, dept)) return false;
      return true;
    });
  }, [drives, q, dept]);

  const hasActiveFilters = Boolean(q.trim() || dept);

  return (
    <div className="space-y-6">
      <InstantFilterBar
        textInputs={[
          {
            key: "q",
            value: q,
            onChange: setQ,
            placeholder: "Search ongoing company or role...",
            wide: true,
          },
        ]}
        selects={[
          {
            key: "dept",
            value: dept,
            onChange: setDept,
            allLabel: "All departments",
            options: departments.map((d) => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            })),
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClearAll={() => {
          setQ("");
          setDept("");
        }}
      />

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">No ongoing placements right now</p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {dept || q.trim()
                  ? "No active drives match your current department or search filter."
                  : "When the placement cell starts a drive, live round progress and shortlists will appear here."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button asChild size="sm" variant="outline">
                <Link href="/drives/upcoming">Browse Upcoming Drives</Link>
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link href="/drives/past">View Past Drives</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((drive) => (
            <OngoingDriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FilterablePastDrives({
  drives,
  companies,
  departments,
  years,
}: {
  drives: DriveCardData[];
  companies: CompanyOption[];
  departments: DepartmentOption[];
  years: number[];
}) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [companyId, setCompanyId] = useState(
    () => searchParams.get("companyId") ?? ""
  );
  const [dept, setDept] = useState(() => searchParams.get("dept") ?? "");
  const [year, setYear] = useState(() => searchParams.get("year") ?? "");

  useEffect(() => {
    syncUrlQuery({ q, companyId, dept, year });
  }, [q, companyId, dept, year]);

  const filtered = useMemo(() => {
    const yearNum = year ? Number(year) : null;
    return drives.filter((d) => {
      if (!matchesSearchText(d, q)) return false;
      if (companyId && d.company.id !== companyId) return false;
      if (!matchesDepartment(d.eligibleDepartments, dept)) return false;
      if (yearNum && new Date(d.driveDate).getFullYear() !== yearNum) {
        return false;
      }
      return true;
    });
  }, [drives, q, companyId, dept, year]);

  const hasActiveFilters = Boolean(q.trim() || companyId || dept || year);

  return (
    <div className="space-y-6">
      <InstantFilterBar
        textInputs={[
          {
            key: "q",
            value: q,
            onChange: setQ,
            placeholder: "Search company or role...",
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
            key: "dept",
            value: dept,
            onChange: setDept,
            allLabel: "All departments",
            options: departments.map((d) => ({ value: d.id, label: d.code })),
          },
          {
            key: "year",
            value: year,
            onChange: setYear,
            allLabel: "All years",
            options: years.map((y) => ({ value: String(y), label: String(y) })),
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClearAll={() => {
          setQ("");
          setCompanyId("");
          setDept("");
          setYear("");
        }}
      />

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No past drives match these filters.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drive) => (
            <DriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      )}
    </div>
  );
}
