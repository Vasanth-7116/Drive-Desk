"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Layers,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  DRIVE_STATUS_LABELS,
  formatDate,
  formatDateTimeInput,
  PLACEMENT_TYPE_LABELS,
  ROUND_STATUS_LABELS,
  ROUND_TYPE_LABELS,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddResourceForm } from "@/components/add-resource-form";
import { ResourceCard, type ResourceCardData } from "@/components/resource-card";

export interface AdminRoundRow {
  id: string;
  roundNumber: number;
  type: string;
  status: string;
  roundDate: string | null;
  shortlistedCount: number | null;
  description: string | null;
}

export interface AdminDriveRow {
  id: string;
  companyId: string;
  companyName: string;
  roleTitle: string;
  driveDate: string;
  registrationDeadline: string | null;
  status: string;
  placementType: string;
  package: string | null;
  stipend: string | null;
  internshipDuration: string | null;
  studentsPlaced: number | null;
  offerDetails: string | null;
  eligibleBatch: string | null;
  minCgpa: number;
  arrearsAllowed: boolean;
  notes: string | null;
  departmentIds: string[];
  departmentCodes: string[];
  rounds: AdminRoundRow[];
}

export interface AdminCompanyRow {
  id: string;
  name: string;
  website: string | null;
  description: string | null;
  driveCount: number;
}

export interface AdminDepartmentRow {
  id: string;
  code: string;
  name: string;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  departmentCode: string | null;
}

function RoundEditorRow({
  round,
  onSaved,
}: {
  round: AdminRoundRow;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState(round.status);
  const [type, setType] = useState(round.type);
  const [roundDate, setRoundDate] = useState(formatDateTimeInput(round.roundDate));
  const [shortlistedCount, setShortlistedCount] = useState(
    round.shortlistedCount !== null ? String(round.shortlistedCount) : ""
  );
  const [description, setDescription] = useState(round.description ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveRound(overrideStatus?: string) {
    setSaving(true);
    setMsg(null);
    const nextStatus = overrideStatus ?? status;
    if (overrideStatus) {
      setStatus(overrideStatus);
    }
    try {
      const res = await fetch(`/api/admin/rounds/${round.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          status: nextStatus,
          roundDate: roundDate || null,
          shortlistedCount: shortlistedCount === "" ? null : Number(shortlistedCount),
          description,
        }),
      });
      if (res.ok) {
        setMsg("Saved");
        onSaved();
      } else {
        const d = await res.json();
        setMsg(d.error ?? "Failed");
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteRound() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/rounds/${round.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  const isDirty =
    status !== round.status ||
    type !== round.type ||
    roundDate !== formatDateTimeInput(round.roundDate) ||
    shortlistedCount !==
      (round.shortlistedCount !== null ? String(round.shortlistedCount) : "") ||
    description !== (round.description ?? "");

  return (
    <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold">
            Round {round.roundNumber}: {ROUND_TYPE_LABELS[type] ?? type}
          </span>
          <Badge
            variant={
              status === "IN_PROGRESS"
                ? "default"
                : status === "COMPLETED"
                ? "secondary"
                : "outline"
            }
            className={
              status === "COMPLETED"
                ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : status === "IN_PROGRESS"
                ? "bg-amber-600 text-white"
                : ""
            }
          >
            {ROUND_STATUS_LABELS[status] ?? status}
          </Badge>
          {isDirty && (
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Unsaved changes
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {msg}
            </span>
          )}
          {status === "UPCOMING" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => saveRound("IN_PROGRESS")}
            >
              Start Round
            </Button>
          )}
          {status === "IN_PROGRESS" && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => saveRound("COMPLETED")}
            >
              Mark Completed
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={isDirty ? "default" : "outline"}
            disabled={saving}
            onClick={() => saveRound()}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={saving}
            onClick={deleteRound}
            title="Remove round"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label className="text-xs font-medium text-muted-foreground">
            Type
          </Label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="APTITUDE">Aptitude</option>
            <option value="CODING">Coding</option>
            <option value="TECHNICAL">Technical</option>
            <option value="HR">HR</option>
            <option value="GD">Group Discussion</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <Label className="text-xs font-medium text-muted-foreground">
            Status
          </Label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="UPCOMING">Upcoming</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div>
          <Label className="text-xs font-medium text-muted-foreground">
            Round Date
          </Label>
          <Input
            type="date"
            value={roundDate}
            onChange={(e) => setRoundDate(e.target.value)}
            className="mt-1 h-9 text-sm"
          />
        </div>

        <div>
          <Label className="text-xs font-medium text-muted-foreground">
            Students Shortlisted
          </Label>
          <Input
            type="number"
            min={0}
            placeholder="e.g. 28"
            value={shortlistedCount}
            onChange={(e) => setShortlistedCount(e.target.value)}
            className="mt-1 h-9 text-sm"
          />
        </div>
      </div>

      <div>
        <Label className="text-xs font-medium text-muted-foreground">
          Description / Notes
        </Label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Round format, topics, or instructions..."
          className="mt-1 h-9 text-sm"
        />
      </div>
    </div>
  );
}

interface DraftRound {
  roundNumber: number;
  type: string;
  description: string;
}

const ROUND_TEMPLATES: {
  id: string;
  label: string;
  rounds: Omit<DraftRound, "roundNumber">[];
}[] = [
  {
    id: "STANDARD_TECH",
    label: "Standard Tech (4)",
    rounds: [
      { type: "APTITUDE", description: "Aptitude & CS fundamentals screening" },
      { type: "CODING", description: "Online coding / DSA problems" },
      { type: "TECHNICAL", description: "Technical interview & project deep dive" },
      { type: "HR", description: "HR & culture fit discussion" },
    ],
  },
  {
    id: "CODING_FIRST",
    label: "Coding + Tech + HR (3)",
    rounds: [
      { type: "CODING", description: "Online coding assessment" },
      { type: "TECHNICAL", description: "Live problem solving & system design" },
      { type: "HR", description: "Final HR discussion" },
    ],
  },
  {
    id: "CORE_GD",
    label: "Core / GD (4)",
    rounds: [
      { type: "APTITUDE", description: "Aptitude & core engineering test" },
      { type: "GD", description: "Group discussion" },
      { type: "TECHNICAL", description: "Core technical interview" },
      { type: "HR", description: "HR interview" },
    ],
  },
  {
    id: "NONE",
    label: "No rounds (add later)",
    rounds: [],
  },
];

function buildTemplateRounds(templateId: string): DraftRound[] {
  const tpl = ROUND_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return [];
  return tpl.rounds.map((r, i) => ({
    roundNumber: i + 1,
    type: r.type,
    description: r.description,
  }));
}

export function AdminPanel({
  drives,
  companies,
  departments,
  users,
  resources,
}: {
  drives: AdminDriveRow[];
  companies: AdminCompanyRow[];
  departments: AdminDepartmentRow[];
  users: AdminUserRow[];
  resources: ResourceCardData[];
}) {
  const router = useRouter();

  // Stage filter & Create Drive modal
  const [stageFilter, setStageFilter] = useState<
    "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED"
  >("ALL");
  const [createDriveOpen, setCreateDriveOpen] = useState(false);

  // Create Drive state (all new drives start as UPCOMING)
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [roleTitle, setRoleTitle] = useState("");
  const [driveDate, setDriveDate] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [placementType, setPlacementType] = useState("FULL_TIME");
  const [pkg, setPkg] = useState("");
  const [stipend, setStipend] = useState("");
  const [internshipDuration, setInternshipDuration] = useState("");
  const [eligibleBatch, setEligibleBatch] = useState("2024 - 2028");
  const [minCgpa, setMinCgpa] = useState("6.0");
  const [arrearsAllowed, setArrearsAllowed] = useState(false);
  const [notes, setNotes] = useState("");
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>(
    departments.map((d) => d.id)
  );
  const [selectedTemplate, setSelectedTemplate] = useState("STANDARD_TECH");
  const [draftRounds, setDraftRounds] = useState<DraftRound[]>(() =>
    buildTemplateRounds("STANDARD_TECH")
  );
  const [driveSaving, setDriveSaving] = useState(false);
  const [driveMsg, setDriveMsg] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit General Info / Final Results Modal
  const [editingDrive, setEditingDrive] = useState<AdminDriveRow | null>(null);
  const [editRoleTitle, setEditRoleTitle] = useState("");
  const [editDriveDate, setEditDriveDate] = useState("");
  const [editPackage, setEditPackage] = useState("");
  const [editStipend, setEditStipend] = useState("");
  const [editPlaced, setEditPlaced] = useState("");
  const [editOfferDetails, setEditOfferDetails] = useState("");
  const [editEligibleBatch, setEditEligibleBatch] = useState("");
  const [editMinCgpa, setEditMinCgpa] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDeptIds, setEditDeptIds] = useState<string[]>([]);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Complete Drive Modal (ONGOING -> COMPLETED)
  const [completingDrive, setCompletingDrive] = useState<AdminDriveRow | null>(null);
  const [compRoleTitle, setCompRoleTitle] = useState("");
  const [compPlaced, setCompPlaced] = useState("");
  const [compPackage, setCompPackage] = useState("");
  const [compStipend, setCompStipend] = useState("");
  const [compOfferDetails, setCompOfferDetails] = useState("");
  const [completeSaving, setCompleteSaving] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);

  // Manage Rounds Modal
  const [managingDriveId, setManagingDriveId] = useState<string | null>(null);
  const managingDrive = drives.find((d) => d.id === managingDriveId) ?? null;
  const [newRoundNumber, setNewRoundNumber] = useState("1");
  const [newRoundType, setNewRoundType] = useState("APTITUDE");
  const [newRoundStatus, setNewRoundStatus] = useState("UPCOMING");
  const [newRoundDate, setNewRoundDate] = useState("");
  const [newRoundShortlisted, setNewRoundShortlisted] = useState("");
  const [newRoundDesc, setNewRoundDesc] = useState("");
  const [addingRound, setAddingRound] = useState(false);
  const [roundError, setRoundError] = useState<string | null>(null);

  // Company form
  const [compName, setCompName] = useState("");
  const [compWebsite, setCompWebsite] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [compSaving, setCompSaving] = useState(false);

  // Department form
  const [deptCode, setDeptCode] = useState("");
  const [deptName, setDeptName] = useState("");
  const [deptSaving, setDeptSaving] = useState(false);

  function toggleDept(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function applyRoundTemplate(templateId: string) {
    setSelectedTemplate(templateId);
    setDraftRounds(buildTemplateRounds(templateId));
  }

  function addDraftRound() {
    setSelectedTemplate("CUSTOM");
    setDraftRounds((prev) => [
      ...prev,
      {
        roundNumber: prev.length + 1,
        type: "TECHNICAL",
        description: "",
      },
    ]);
  }

  function removeDraftRound(idx: number) {
    setSelectedTemplate("CUSTOM");
    setDraftRounds((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((r, i) => ({ ...r, roundNumber: i + 1 }))
    );
  }

  async function handleCreateDrive(e: React.FormEvent) {
    e.preventDefault();
    setDriveSaving(true);
    setDriveMsg(null);
    setDriveError(null);
    try {
      const res = await fetch("/api/admin/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          roleTitle,
          driveDate,
          registrationDeadline: registrationDeadline || null,
          status: "UPCOMING",
          placementType,
          package: pkg,
          stipend,
          internshipDuration,
          eligibleBatch,
          minCgpa,
          arrearsAllowed,
          notes,
          departmentIds: selectedDeptIds,
          rounds: draftRounds,
        }),
      });
      if (res.ok) {
        setRoleTitle("");
        setDriveDate("");
        setRegistrationDeadline("");
        setPkg("");
        setStipend("");
        setInternshipDuration("");
        setEligibleBatch("2024 - 2028");
        setNotes("");
        setSelectedTemplate("STANDARD_TECH");
        setDraftRounds(buildTemplateRounds("STANDARD_TECH"));
        setCreateDriveOpen(false);
        setDriveMsg("Drive posted to Upcoming Drives.");
        router.refresh();
      } else {
        const d = await res.json();
        setDriveError(d.error ?? "Failed to create drive");
      }
    } finally {
      setDriveSaving(false);
    }
  }

  async function handleMoveToOngoing(driveId: string) {
    setActionError(null);
    const res = await fetch(`/api/admin/drives/${driveId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ONGOING" }),
    });
    if (!res.ok) {
      const d = await res.json();
      setActionError(d.error ?? "Could not move drive to Ongoing");
      return;
    }
    router.refresh();
  }

  function openCompleteModal(drive: AdminDriveRow) {
    setCompletingDrive(drive);
    setCompRoleTitle(drive.roleTitle);
    setCompPlaced(
      drive.studentsPlaced !== null ? String(drive.studentsPlaced) : ""
    );
    setCompPackage(drive.package ?? "");
    setCompStipend(drive.stipend ?? "");
    setCompOfferDetails(drive.offerDetails ?? "");
    setCompError(null);
  }

  async function handleCompleteDrive(e: React.FormEvent) {
    e.preventDefault();
    if (!completingDrive) return;
    setCompleteSaving(true);
    setCompError(null);
    try {
      const res = await fetch(`/api/admin/drives/${completingDrive.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMPLETED",
          roleTitle: compRoleTitle,
          studentsPlaced: compPlaced === "" ? null : Number(compPlaced),
          package: compPackage,
          stipend: compStipend,
          offerDetails: compOfferDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCompError(data.error ?? "Failed to complete drive");
        return;
      }
      setCompletingDrive(null);
      router.refresh();
    } finally {
      setCompleteSaving(false);
    }
  }

  function openEditModal(drive: AdminDriveRow) {
    setEditingDrive(drive);
    setEditRoleTitle(drive.roleTitle);
    setEditDriveDate(formatDateTimeInput(drive.driveDate));
    setEditPackage(drive.package ?? "");
    setEditStipend(drive.stipend ?? "");
    setEditPlaced(
      drive.studentsPlaced !== null ? String(drive.studentsPlaced) : ""
    );
    setEditOfferDetails(drive.offerDetails ?? "");
    setEditEligibleBatch(drive.eligibleBatch ?? "");
    setEditMinCgpa(String(drive.minCgpa));
    setEditNotes(drive.notes ?? "");
    setEditDeptIds(drive.departmentIds);
    setEditError(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDrive) return;
    setEditSaving(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/admin/drives/${editingDrive.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleTitle: editRoleTitle,
          driveDate: editDriveDate,
          package: editPackage,
          stipend: editStipend,
          studentsPlaced: editPlaced,
          offerDetails: editOfferDetails,
          eligibleBatch: editEligibleBatch,
          minCgpa: editMinCgpa,
          notes: editNotes,
          departmentIds: editDeptIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error ?? "Failed to save changes");
        return;
      }
      setEditingDrive(null);
      router.refresh();
    } finally {
      setEditSaving(false);
    }
  }

  function openManageRounds(drive: AdminDriveRow) {
    const nextNum =
      drive.rounds.length > 0
        ? Math.max(...drive.rounds.map((r) => r.roundNumber)) + 1
        : 1;
    setManagingDriveId(drive.id);
    setNewRoundNumber(String(nextNum));
    setNewRoundType("APTITUDE");
    setNewRoundStatus("UPCOMING");
    setNewRoundDate("");
    setNewRoundShortlisted("");
    setNewRoundDesc("");
    setRoundError(null);
  }

  async function handleAddRound(e: React.FormEvent) {
    e.preventDefault();
    if (!managingDrive) return;
    setAddingRound(true);
    setRoundError(null);
    try {
      const res = await fetch(`/api/admin/drives/${managingDrive.id}/rounds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roundNumber: Number(newRoundNumber),
          type: newRoundType,
          status: newRoundStatus,
          roundDate: newRoundDate || null,
          shortlistedCount:
            newRoundShortlisted === "" ? null : Number(newRoundShortlisted),
          description: newRoundDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRoundError(data.error ?? "Failed to add round");
        return;
      }
      setNewRoundNumber(String(Number(newRoundNumber) + 1));
      setNewRoundDate("");
      setNewRoundShortlisted("");
      setNewRoundDesc("");
      router.refresh();
    } finally {
      setAddingRound(false);
    }
  }

  async function handleDeleteDrive(id: string) {
    const res = await fetch(`/api/admin/drives/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.refresh();
    }
  }

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    setCompSaving(true);
    try {
      const res = await fetch("/api/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: compName,
          website: compWebsite,
          description: compDesc,
        }),
      });
      if (res.ok) {
        setCompName("");
        setCompWebsite("");
        setCompDesc("");
        router.refresh();
      }
    } finally {
      setCompSaving(false);
    }
  }

  async function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    setDeptSaving(true);
    try {
      const res = await fetch("/api/admin/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: deptCode, name: deptName }),
      });
      if (res.ok) {
        setDeptCode("");
        setDeptName("");
        router.refresh();
      }
    } finally {
      setDeptSaving(false);
    }
  }

  async function handleChangeRole(userId: string, role: string) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <>
      <Tabs defaultValue="drives" className="space-y-6">
        <TabsList>
          <TabsTrigger value="drives">Drives ({drives.length})</TabsTrigger>
          <TabsTrigger value="companies">
            Companies ({companies.length})
          </TabsTrigger>
          <TabsTrigger value="departments">
            Departments ({departments.length})
          </TabsTrigger>
          <TabsTrigger value="materials">
            Materials ({resources.length})
          </TabsTrigger>
          <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="drives" className="space-y-4">
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    Drive Lifecycle & Round Management
                  </CardTitle>
                  <CardDescription>
                    Move drives from Upcoming → Ongoing → Past, manage rounds
                    and shortlists, and publish final offer details.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setDriveError(null);
                    setCreateDriveOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Post New Drive
                </Button>
              </div>

              {(() => {
                const counts = {
                  ALL: drives.length,
                  ONGOING: drives.filter((d) => d.status === "ONGOING").length,
                  UPCOMING: drives.filter((d) => d.status === "UPCOMING").length,
                  COMPLETED: drives.filter((d) => d.status === "COMPLETED")
                    .length,
                };
                const pills: {
                  key: "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED";
                  label: string;
                }[] = [
                  { key: "ALL", label: `All (${counts.ALL})` },
                  { key: "ONGOING", label: `Ongoing (${counts.ONGOING})` },
                  { key: "UPCOMING", label: `Upcoming (${counts.UPCOMING})` },
                  { key: "COMPLETED", label: `Past (${counts.COMPLETED})` },
                ];

                return (
                  <div className="flex flex-wrap gap-2">
                    {pills.map((pill) => (
                      <Button
                        key={pill.key}
                        type="button"
                        size="sm"
                        variant={
                          stageFilter === pill.key ? "default" : "outline"
                        }
                        onClick={() => setStageFilter(pill.key)}
                      >
                        {pill.label}
                      </Button>
                    ))}
                  </div>
                );
              })()}
            </CardHeader>
            <CardContent className="space-y-3">
              {driveMsg && (
                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  {driveMsg}
                </p>
              )}
              {actionError && (
                <p className="text-sm text-destructive">{actionError}</p>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company & Role</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Stage & Rounds</TableHead>
                    <TableHead>Departments</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const filteredDrives =
                      stageFilter === "ALL"
                        ? drives
                        : drives.filter((d) => d.status === stageFilter);

                    if (filteredDrives.length === 0) {
                      return (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-sm text-muted-foreground"
                          >
                            No drives in this stage.
                          </TableCell>
                        </TableRow>
                      );
                    }

                    return filteredDrives.map((d) => {
                      const doneRounds = d.rounds.filter(
                        (r) => r.status === "COMPLETED"
                      ).length;
                      const allRoundsCompleted =
                        d.rounds.length > 0 && doneRounds === d.rounds.length;

                      return (
                        <TableRow key={d.id}>
                          <TableCell>
                            <Link
                              href={`/drives/${d.id}`}
                              className="font-medium hover:underline"
                            >
                              {d.companyName} — {d.roleTitle}
                            </Link>
                            {d.status === "COMPLETED" &&
                              d.studentsPlaced !== null && (
                                <p className="text-xs text-muted-foreground">
                                  {d.studentsPlaced} placed •{" "}
                                  {d.package ?? d.stipend ?? "Results posted"}
                                </p>
                              )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatDate(d.driveDate)}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant={
                                  d.status === "UPCOMING"
                                    ? "default"
                                    : d.status === "ONGOING"
                                    ? "outline"
                                    : "secondary"
                                }
                                className={
                                  d.status === "ONGOING"
                                    ? "border-amber-600 bg-amber-600 text-white"
                                    : ""
                                }
                              >
                                {DRIVE_STATUS_LABELS[d.status] ?? d.status}
                              </Badge>
                              <Badge variant="outline">
                                {PLACEMENT_TYPE_LABELS[d.placementType] ??
                                  d.placementType}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                ({doneRounds}/{d.rounds.length} rounds)
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <div>{d.departmentCodes.join(", ")}</div>
                            {d.eligibleBatch && (
                              <div className="text-muted-foreground mt-0.5">
                                Batch: {d.eligibleBatch}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {d.status === "UPCOMING" && (
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => handleMoveToOngoing(d.id)}
                                  title="Move to Ongoing"
                                >
                                  <Play className="mr-1 h-3.5 w-3.5" />
                                  Start Drive
                                </Button>
                              )}

                              {d.status === "COMPLETED" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleMoveToOngoing(d.id)}
                                  title="Reopen mistakenly completed drive to Ongoing"
                                >
                                  <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                  Reopen
                                </Button>
                              )}

                              {d.status === "ONGOING" && (
                                <Button
                                  variant={
                                    allRoundsCompleted ? "default" : "outline"
                                  }
                                  size="sm"
                                  onClick={() => openCompleteModal(d)}
                                  title={
                                    allRoundsCompleted
                                      ? "Enter final details and complete drive"
                                      : "Complete all rounds before finishing drive"
                                  }
                                >
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                  Complete
                                </Button>
                              )}

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openManageRounds(d)}
                                title="Add or update rounds"
                              >
                                <Layers className="mr-1 h-3.5 w-3.5" />
                                Rounds
                              </Button>

                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => openEditModal(d)}
                                title={
                                  d.status === "COMPLETED"
                                    ? "Edit final results"
                                    : "Edit drive details"
                                }
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleDeleteDrive(d.id)}
                                title="Delete drive"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    });
                  })()}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="companies" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Add Company</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateCompany}
                className="grid gap-4 sm:grid-cols-2"
              >
                <div>
                  <Label>Company Name</Label>
                  <Input
                    required
                    placeholder="e.g., Atlassian"
                    value={compName}
                    onChange={(e) => setCompName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label>Careers Website</Label>
                  <Input
                    type="url"
                    placeholder="https://..."
                    value={compWebsite}
                    onChange={(e) => setCompWebsite(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={2}
                    placeholder="Brief company overview and typical hiring focus..."
                    value={compDesc}
                    onChange={(e) => setCompDesc(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Button type="submit" disabled={compSaving}>
                    {compSaving ? "Adding..." : "Add Company"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Drives</TableHead>
                    <TableHead>Website</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <Link
                          href={`/companies/${c.id}`}
                          className="font-medium hover:underline"
                        >
                          {c.name}
                        </Link>
                      </TableCell>
                      <TableCell>{c.driveCount}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {c.website ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Add Department</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateDepartment}
                className="flex flex-wrap items-end gap-3"
              >
                <div className="w-32">
                  <Label>Code</Label>
                  <Input
                    required
                    placeholder="CIVIL"
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div className="flex-1 min-w-[220px]">
                  <Label>Department Name</Label>
                  <Input
                    required
                    placeholder="Civil Engineering"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <Button type="submit" disabled={deptSaving}>
                  {deptSaving ? "Adding..." : "Add Department"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.code}</TableCell>
                      <TableCell>{d.name}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">User Roles</CardTitle>
              <CardDescription>
                Assign Moderator or Admin access to faculty and student
                coordinators.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {u.email}
                      </TableCell>
                      <TableCell>{u.departmentCode ?? "—"}</TableCell>
                      <TableCell>
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u.id, e.target.value)}
                          className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="MODERATOR">MODERATOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="materials" className="space-y-6">
          <AddResourceForm
            companies={companies.map((c) => ({ id: c.id, name: c.name }))}
            canUploadFiles={true}
            defaultMode="UPLOAD"
          />

          <div className="space-y-3">
            <h3 className="text-base font-semibold">
              All Placement Materials ({resources.length})
            </h3>
            {resources.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  No materials uploaded yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {resources.map((res) => (
                  <ResourceCard
                    key={res.id}
                    resource={res}
                    isSignedIn={true}
                    canManage={true}
                  />
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Post New Upcoming Drive Modal */}
      <Dialog
        open={createDriveOpen}
        onOpenChange={(open) => setCreateDriveOpen(open)}
      >
        <DialogContent className="w-[95vw] max-w-3xl sm:max-w-3xl max-h-[88vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              <Plus className="h-5 w-5" /> Post New Upcoming Drive
            </DialogTitle>
            <DialogDescription>
              New drives begin in Upcoming and progress through Ongoing → Past.
              Choose a round template or customize rounds below.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateDrive} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <Label>Company</Label>
                <select
                  required
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Role Title</Label>
                <Input
                  required
                  placeholder="Software Engineer"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Placement Type</Label>
                <select
                  value={placementType}
                  onChange={(e) => setPlacementType(e.target.value)}
                  className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                >
                  <option value="FULL_TIME">Full-Time</option>
                  <option value="INTERN_PPO">Internship + PPO</option>
                  <option value="INTERNSHIP">Internship</option>
                </select>
              </div>

              <div>
                <Label>Drive Date</Label>
                <Input
                  type="date"
                  required
                  value={driveDate}
                  onChange={(e) => setDriveDate(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Registration Deadline</Label>
                <Input
                  type="date"
                  value={registrationDeadline}
                  onChange={(e) => setRegistrationDeadline(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Package (CTC)</Label>
                <Input
                  placeholder="10.5 LPA"
                  value={pkg}
                  onChange={(e) => setPkg(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Stipend</Label>
                <Input
                  placeholder="₹30,000 / month"
                  value={stipend}
                  onChange={(e) => setStipend(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Internship Duration</Label>
                <Input
                  placeholder="6 months"
                  value={internshipDuration}
                  onChange={(e) => setInternshipDuration(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label>Eligible Batch</Label>
                <Input
                  placeholder="e.g. 2024 - 2028"
                  value={eligibleBatch}
                  onChange={(e) => setEligibleBatch(e.target.value)}
                  className="mt-1.5"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {["2023 - 2027", "2024 - 2028", "2025 - 2029"].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setEligibleBatch(b)}
                      className="rounded border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label>Min CGPA</Label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={arrearsAllowed}
                    onChange={(e) => setArrearsAllowed(e.target.checked)}
                    className="h-4 w-4 rounded border"
                  />
                  Arrears Allowed
                </label>
              </div>
            </div>

            <div>
              <Label>Eligible Departments</Label>
              <div className="mt-1.5 flex flex-wrap gap-2.5">
                {departments.map((d) => (
                  <label
                    key={d.id}
                    className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDeptIds.includes(d.id)}
                      onChange={() =>
                        toggleDept(selectedDeptIds, setSelectedDeptIds, d.id)
                      }
                    />
                    {d.code}
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-semibold">
                  Initial Selection Rounds
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addDraftRound}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add Round
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {ROUND_TEMPLATES.map((tpl) => (
                  <Button
                    key={tpl.id}
                    type="button"
                    size="sm"
                    variant={
                      selectedTemplate === tpl.id ? "default" : "outline"
                    }
                    onClick={() => applyRoundTemplate(tpl.id)}
                  >
                    {tpl.label}
                  </Button>
                ))}
              </div>

              {draftRounds.length > 0 && (
                <div className="space-y-2 pt-1">
                  {draftRounds.map((dr, idx) => (
                    <div
                      key={dr.roundNumber}
                      className="grid gap-2 sm:grid-cols-[72px_160px_1fr_auto] items-center"
                    >
                      <span className="text-xs font-semibold text-muted-foreground">
                        Round {dr.roundNumber}
                      </span>
                      <select
                        value={dr.type}
                        onChange={(e) => {
                          setSelectedTemplate("CUSTOM");
                          setDraftRounds((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, type: e.target.value } : item
                            )
                          );
                        }}
                        className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
                      >
                        <option value="APTITUDE">Aptitude</option>
                        <option value="CODING">Coding</option>
                        <option value="TECHNICAL">Technical</option>
                        <option value="HR">HR</option>
                        <option value="GD">Group Discussion</option>
                        <option value="OTHER">Other</option>
                      </select>
                      <Input
                        value={dr.description}
                        placeholder="Round description (optional)"
                        onChange={(e) => {
                          setSelectedTemplate("CUSTOM");
                          setDraftRounds((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, description: e.target.value }
                                : item
                            )
                          );
                        }}
                        className="h-9 text-sm"
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => removeDraftRound(idx)}
                        title="Remove round"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label>Notes / Instructions</Label>
              <Textarea
                rows={2}
                placeholder="Instructions for students, venue, or test format..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1.5"
              />
            </div>

            {driveError && (
              <p className="text-sm text-destructive">{driveError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDriveOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={driveSaving}>
                {driveSaving ? "Creating..." : "Post Upcoming Drive"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Rounds Modal */}
      <Dialog
        open={Boolean(managingDrive)}
        onOpenChange={(open) => !open && setManagingDriveId(null)}
      >
        <DialogContent className="w-[95vw] max-w-4xl sm:max-w-4xl max-h-[88vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">
              Manage Rounds — {managingDrive?.companyName} ({managingDrive?.roleTitle})
            </DialogTitle>
            <DialogDescription>
              Add rounds, update each round&apos;s stage (Upcoming, In Progress,
              Completed), schedule dates, and record shortlisted counts.
            </DialogDescription>
          </DialogHeader>

          {managingDrive && (() => {
            const total = managingDrive.rounds.length;
            const completed = managingDrive.rounds.filter(
              (r) => r.status === "COMPLETED"
            ).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const readyToComplete =
              managingDrive.status === "ONGOING" &&
              total > 0 &&
              completed === total;

            return (
              <div className="space-y-5">
                <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium">
                      {total > 0
                        ? `${completed} of ${total} rounds completed`
                        : "No rounds added yet"}
                    </span>
                    {readyToComplete && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          const target = managingDrive;
                          setManagingDriveId(null);
                          openCompleteModal(target);
                        }}
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        Complete Drive & Enter Results
                      </Button>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {managingDrive.rounds.length > 0 && (
                  <div className="space-y-3">
                    {managingDrive.rounds.map((r) => (
                      <RoundEditorRow
                        key={`${r.id}-${r.status}-${r.shortlistedCount ?? ""}-${r.roundDate ?? ""}`}
                        round={r}
                        onSaved={() => router.refresh()}
                      />
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleAddRound}
                  className="rounded-xl border p-4 space-y-3.5"
                >
                  <p className="text-sm font-semibold">Add New Round</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Round #
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        required
                        value={newRoundNumber}
                        onChange={(e) => setNewRoundNumber(e.target.value)}
                        className="mt-1 h-9 text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Type
                      </Label>
                      <select
                        value={newRoundType}
                        onChange={(e) => setNewRoundType(e.target.value)}
                        className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="APTITUDE">Aptitude</option>
                        <option value="CODING">Coding</option>
                        <option value="TECHNICAL">Technical</option>
                        <option value="HR">HR</option>
                        <option value="GD">Group Discussion</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Status
                      </Label>
                      <select
                        value={newRoundStatus}
                        onChange={(e) => setNewRoundStatus(e.target.value)}
                        className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="UPCOMING">Upcoming</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Round Date
                      </Label>
                      <Input
                        type="date"
                        value={newRoundDate}
                        onChange={(e) => setNewRoundDate(e.target.value)}
                        className="mt-1 h-9 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Shortlisted Count (optional)
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 42"
                        value={newRoundShortlisted}
                        onChange={(e) => setNewRoundShortlisted(e.target.value)}
                        className="mt-1 h-9 text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-muted-foreground">
                        Description
                      </Label>
                      <Input
                        placeholder="Format, duration, or instructions"
                        value={newRoundDesc}
                        onChange={(e) => setNewRoundDesc(e.target.value)}
                        className="mt-1 h-9 text-sm"
                      />
                    </div>
                  </div>

                  {roundError && (
                    <p className="text-xs text-destructive">{roundError}</p>
                  )}

                  <Button type="submit" size="sm" disabled={addingRound}>
                    {addingRound ? "Adding..." : "Add Round"}
                  </Button>
                </form>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Complete Drive Modal (ONGOING -> COMPLETED) */}
      <Dialog
        open={Boolean(completingDrive)}
        onOpenChange={(open) => !open && setCompletingDrive(null)}
      >
        <DialogContent className="w-[95vw] max-w-2xl sm:max-w-2xl max-h-[88vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle>
              Complete Drive — {completingDrive?.companyName}
            </DialogTitle>
            <DialogDescription>
              Enter all final placement details to move this drive from Ongoing
              to Past Drives.
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const incompleteRounds =
              completingDrive?.rounds.filter((r) => r.status !== "COMPLETED") ??
              [];
            const noRounds = (completingDrive?.rounds.length ?? 0) === 0;
            const blockedByRounds = noRounds || incompleteRounds.length > 0;

            return (
              <form onSubmit={handleCompleteDrive} className="space-y-3">
                {blockedByRounds && completingDrive && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                    <p className="font-medium text-amber-800 dark:text-amber-300">
                      {noRounds
                        ? "No rounds have been added to this drive yet."
                        : `All rounds must be marked Completed before finishing this drive. Still pending: ${incompleteRounds
                            .map((r) => `R${r.roundNumber} (${ROUND_TYPE_LABELS[r.type] ?? r.type})`)
                            .join(", ")}.`}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const target = completingDrive;
                        setCompletingDrive(null);
                        openManageRounds(target);
                      }}
                    >
                      <Layers className="mr-1.5 h-3.5 w-3.5" />
                      Open Manage Rounds
                    </Button>
                  </div>
                )}

                <div>
                  <Label>Final Role Title *</Label>
                  <Input
                    required
                    value={compRoleTitle}
                    onChange={(e) => setCompRoleTitle(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Students Placed *</Label>
                    <Input
                      type="number"
                      min={0}
                      required
                      placeholder="e.g. 12"
                      value={compPlaced}
                      onChange={(e) => setCompPlaced(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Package (LPA)</Label>
                    <Input
                      placeholder="e.g. 14.5 LPA"
                      value={compPackage}
                      onChange={(e) => setCompPackage(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Stipend</Label>
                    <Input
                      placeholder="e.g. ₹40,000 / mo"
                      value={compStipend}
                      onChange={(e) => setCompStipend(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label>Other Offer Details *</Label>
                  <Textarea
                    required
                    rows={3}
                    placeholder="PPO conversion criteria, location, bond/service agreement, joining timeline..."
                    value={compOfferDetails}
                    onChange={(e) => setCompOfferDetails(e.target.value)}
                    className="mt-1"
                  />
                </div>

                {compError && (
                  <p className="text-sm text-destructive">{compError}</p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCompletingDrive(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={completeSaving || blockedByRounds}
                  >
                    {completeSaving
                      ? "Completing..."
                      : "Complete & Move to Past Drives"}
                  </Button>
                </div>
              </form>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Edit Drive / Final Results Modal */}
      <Dialog
        open={Boolean(editingDrive)}
        onOpenChange={(open) => !open && setEditingDrive(null)}
      >
        <DialogContent className="w-[95vw] max-w-2xl sm:max-w-2xl max-h-[88vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle>
              {editingDrive?.status === "COMPLETED"
                ? `Edit Final Results — ${editingDrive.companyName}`
                : `Edit Drive — ${editingDrive?.companyName}`}
            </DialogTitle>
            <DialogDescription>
              Stage: {DRIVE_STATUS_LABELS[editingDrive?.status ?? ""] ?? editingDrive?.status}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div>
              <Label>Role Title</Label>
              <Input
                required
                value={editRoleTitle}
                onChange={(e) => setEditRoleTitle(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <Label>Drive Date</Label>
                <Input
                  type="date"
                  required
                  value={editDriveDate}
                  onChange={(e) => setEditDriveDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Eligible Batch</Label>
                <Input
                  placeholder="e.g. 2024 - 2028"
                  value={editEligibleBatch}
                  onChange={(e) => setEditEligibleBatch(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Min CGPA</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={editMinCgpa}
                  onChange={(e) => setEditMinCgpa(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Package (LPA)</Label>
                <Input
                  value={editPackage}
                  onChange={(e) => setEditPackage(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Stipend</Label>
                <Input
                  value={editStipend}
                  onChange={(e) => setEditStipend(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Students Placed</Label>
                <Input
                  type="number"
                  min={0}
                  value={editPlaced}
                  onChange={(e) => setEditPlaced(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>Final Offer Details</Label>
              <Textarea
                rows={2}
                placeholder="PPO terms, location, additional offers..."
                value={editOfferDetails}
                onChange={(e) => setEditOfferDetails(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label>Eligible Departments</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                {departments.map((d) => (
                  <label
                    key={d.id}
                    className="flex items-center gap-1 rounded border px-2 py-0.5 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editDeptIds.includes(d.id)}
                      onChange={() =>
                        toggleDept(editDeptIds, setEditDeptIds, d.id)
                      }
                    />
                    {d.code}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="mt-1"
              />
            </div>

            {editError && (
              <p className="text-sm text-destructive">{editError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingDrive(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={editSaving}>
                {editSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
