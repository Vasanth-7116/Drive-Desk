import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AdminPanel } from "@/components/admin-panel";

async function AdminContent() {
  await requireRole(["ADMIN"]);

  const [drives, companies, departments, users, resources] = await Promise.all([
    db.drive.findMany({
      orderBy: [{ status: "asc" }, { driveDate: "desc" }],
      include: {
        company: { select: { name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        rounds: {
          orderBy: { roundNumber: "asc" },
        },
      },
    }),
    db.company.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { drives: true } } },
    }),
    db.department.findMany({ orderBy: { code: "asc" } }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { department: { select: { code: true } } },
    }),
    db.resource.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { id: true, name: true } },
        uploadedBy: { select: { name: true } },
      },
    }),
  ]);

  return (
    <AdminPanel
      drives={drives.map((d) => ({
        id: d.id,
        companyId: d.companyId,
        companyName: d.company.name,
        roleTitle: d.roleTitle,
        driveDate: d.driveDate.toISOString(),
        registrationDeadline: d.registrationDeadline
          ? d.registrationDeadline.toISOString()
          : null,
        status: d.status,
        placementType: d.placementType,
        package: d.package,
        stipend: d.stipend,
        internshipDuration: d.internshipDuration,
        studentsPlaced: d.studentsPlaced,
        offerDetails: d.offerDetails,
        eligibleBatch: d.eligibleBatch,
        minCgpa: d.minCgpa,
        arrearsAllowed: d.arrearsAllowed,
        notes: d.notes,
        departmentIds: d.eligibleDepartments.map((ed) => ed.department.id),
        departmentCodes: d.eligibleDepartments.map((ed) => ed.department.code),
        rounds: d.rounds.map((r) => ({
          id: r.id,
          roundNumber: r.roundNumber,
          type: r.type,
          status: r.status,
          roundDate: r.roundDate ? r.roundDate.toISOString() : null,
          shortlistedCount: r.shortlistedCount,
          description: r.description,
        })),
      }))}
      companies={companies.map((c) => ({
        id: c.id,
        name: c.name,
        website: c.website,
        description: c.description,
        driveCount: c._count.drives,
      }))}
      departments={departments}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        departmentCode: u.department?.code ?? null,
      }))}
      resources={resources.map((r) => ({
        id: r.id,
        title: r.title,
        type: r.type,
        url: r.url,
        content: r.content,
        filePath: r.filePath,
        fileName: r.fileName,
        fileSize: r.fileSize,
        topicTags: r.topicTags,
        company: r.company,
        uploadedByName: r.uploadedBy.name,
      }))}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Placement Cell Admin
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage upcoming drives, live ongoing rounds, final placement results,
          companies, departments, and user roles.
        </p>
      </div>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
