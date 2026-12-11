"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { formatDate, formatDateTimeInput, PLACEMENT_TYPE_LABELS } from "@/lib/format";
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
  minCgpa: number;
  arrearsAllowed: boolean;
  notes: string | null;
  departmentIds: string[];
  departmentCodes: string[];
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

export function AdminPanel({
  drives,
  companies,
  departments,
  users,
}: {
  drives: AdminDriveRow[];
  companies: AdminCompanyRow[];
  departments: AdminDepartmentRow[];
  users: AdminUserRow[];
}) {
  const router = useRouter();

  // Create Drive state
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [roleTitle, setRoleTitle] = useState("");
  const [driveDate, setDriveDate] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [status, setStatus] = useState("UPCOMING");
  const [placementType, setPlacementType] = useState("FULL_TIME");
  const [pkg, setPkg] = useState("");
  const [stipend, setStipend] = useState("");
  const [internshipDuration, setInternshipDuration] = useState("");
  const [studentsPlaced, setStudentsPlaced] = useState("");
  const [minCgpa, setMinCgpa] = useState("6.0");
  const [arrearsAllowed, setArrearsAllowed] = useState(false);
  const [notes, setNotes] = useState("");
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>(
    departments.map((d) => d.id)
  );
  const [driveSaving, setDriveSaving] = useState(false);
  const [driveMsg, setDriveMsg] = useState<string | null>(null);

  // Edit Drive Modal
  const [editingDrive, setEditingDrive] = useState<AdminDriveRow | null>(null);
  const [editStatus, setEditStatus] = useState("UPCOMING");
  const [editRoleTitle, setEditRoleTitle] = useState("");
  const [editDriveDate, setEditDriveDate] = useState("");
  const [editPackage, setEditPackage] = useState("");
  const [editStipend, setEditStipend] = useState("");
  const [editPlaced, setEditPlaced] = useState("");
  const [editMinCgpa, setEditMinCgpa] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDeptIds, setEditDeptIds] = useState<string[]>([]);
  const [editSaving, setEditSaving] = useState(false);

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

  async function handleCreateDrive(e: React.FormEvent) {
    e.preventDefault();
    setDriveSaving(true);
    setDriveMsg(null);
    try {
      const res = await fetch("/api/admin/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          roleTitle,
          driveDate,
          registrationDeadline: registrationDeadline || null,
          status,
          placementType,
          package: pkg,
          stipend,
          internshipDuration,
          studentsPlaced,
          minCgpa,
          arrearsAllowed,
          notes,
          departmentIds: selectedDeptIds,
        }),
      });
      if (res.ok) {
        setRoleTitle("");
        setDriveDate("");
        setRegistrationDeadline("");
        setPkg("");
        setStipend("");
        setInternshipDuration("");
        setStudentsPlaced("");
        setNotes("");
        setDriveMsg("Drive created successfully.");
        router.refresh();
      } else {
        const d = await res.json();
        setDriveMsg(d.error ?? "Failed to create drive");
      }
    } finally {
      setDriveSaving(false);
    }
  }

  function openEditModal(drive: AdminDriveRow) {
    setEditingDrive(drive);
    setEditRoleTitle(drive.roleTitle);
    setEditStatus(drive.status);
    setEditDriveDate(formatDateTimeInput(drive.driveDate));
    setEditPackage(drive.package ?? "");
    setEditStipend(drive.stipend ?? "");
    setEditPlaced(drive.studentsPlaced !== null ? String(drive.studentsPlaced) : "");
    setEditMinCgpa(String(drive.minCgpa));
    setEditNotes(drive.notes ?? "");
    setEditDeptIds(drive.departmentIds);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDrive) return;
    setEditSaving(true);
    try {
      const res = await fetch(`/api/admin/drives/${editingDrive.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleTitle: editRoleTitle,
          status: editStatus,
          driveDate: editDriveDate,
          package: editPackage,
          stipend: editStipend,
          studentsPlaced: editPlaced,
          minCgpa: editMinCgpa,
          notes: editNotes,
          departmentIds: editDeptIds,
        }),
      });
      if (res.ok) {
        setEditingDrive(null);
        router.refresh();
      }
    } finally {
      setEditSaving(false);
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
          <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="drives" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Plus className="h-4 w-4" /> Post New Drive
              </CardTitle>
              <CardDescription>
                Add an upcoming or historical campus placement drive.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateDrive} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <Label>Company</Label>
                    <select
                      required
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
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
                    <Label>Status</Label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                    >
                      <option value="UPCOMING">Upcoming</option>
                      <option value="COMPLETED">Completed</option>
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
                    <Label>Placement Type</Label>
                    <select
                      value={placementType}
                      onChange={(e) => setPlacementType(e.target.value)}
                      className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                    >
                      <option value="FULL_TIME">Full-Time</option>
                      <option value="INTERN_PPO">Internship + PPO</option>
                      <option value="INTERNSHIP">Internship</option>
                    </select>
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

                  <div>
                    <Label>Students Placed (if completed)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={studentsPlaced}
                      onChange={(e) => setStudentsPlaced(e.target.value)}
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
                  <div className="mt-1.5 flex flex-wrap gap-3">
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

                {driveMsg && (
                  <p className="text-sm text-muted-foreground">{driveMsg}</p>
                )}

                <Button type="submit" disabled={driveSaving}>
                  {driveSaving ? "Creating..." : "Create Drive"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Manage Drives</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company & Role</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type / Status</TableHead>
                    <TableHead>Departments</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drives.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <Link
                          href={`/drives/${d.id}`}
                          className="font-medium hover:underline"
                        >
                          {d.companyName} — {d.roleTitle}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(d.driveDate)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge
                            variant={
                              d.status === "UPCOMING" ? "default" : "secondary"
                            }
                          >
                            {d.status}
                          </Badge>
                          <Badge variant="outline">
                            {PLACEMENT_TYPE_LABELS[d.placementType] ??
                              d.placementType}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {d.departmentCodes.join(", ")}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEditModal(d)}
                          title="Edit drive"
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
                      </TableCell>
                    </TableRow>
                  ))}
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
      </Tabs>

      <Dialog
        open={Boolean(editingDrive)}
        onOpenChange={(open) => !open && setEditingDrive(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Edit Drive — {editingDrive?.companyName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div>
              <Label>Role Title</Label>
              <Input
                value={editRoleTitle}
                onChange={(e) => setEditRoleTitle(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
              <div>
                <Label>Drive Date</Label>
                <Input
                  type="date"
                  value={editDriveDate}
                  onChange={(e) => setEditDriveDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Package</Label>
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
            </div>

            <div className="grid grid-cols-2 gap-3">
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
              <div>
                <Label>Students Placed</Label>
                <Input
                  type="number"
                  value={editPlaced}
                  onChange={(e) => setEditPlaced(e.target.value)}
                  className="mt-1"
                />
              </div>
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
