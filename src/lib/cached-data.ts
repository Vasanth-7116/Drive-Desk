import { cacheLife, cacheTag } from "next/cache";
import { DriveStatus } from "@prisma/client";
import { db } from "@/lib/db";

export async function getCachedUserById(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`user-${userId}`, "users");

  return db.user.findUnique({
    where: { id: userId },
    include: { department: true },
  });
}

export async function getCachedDepartments() {
  "use cache";
  cacheLife("hours");
  cacheTag("departments");

  return db.department.findMany({
    orderBy: { code: "asc" },
  });
}

export async function getCachedCompanies() {
  "use cache";
  cacheLife("minutes");
  cacheTag("companies");

  return db.company.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getCachedDrivesForListing(status: DriveStatus) {
  "use cache";
  cacheLife("minutes");
  cacheTag("drives", "companies", "departments");

  if (status === "ONGOING") {
    return db.drive.findMany({
      where: { status: "ONGOING" },
      orderBy: { updatedAt: "desc" },
      include: {
        company: { select: { id: true, name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        rounds: {
          orderBy: { roundNumber: "asc" },
        },
      },
    });
  }

  return db.drive.findMany({
    where: { status },
    orderBy: { driveDate: status === "UPCOMING" ? "asc" : "desc" },
    include: {
      company: { select: { id: true, name: true } },
      eligibleDepartments: {
        include: { department: { select: { id: true, code: true } } },
      },
      _count: { select: { rounds: true } },
    },
  });
}

export async function getCachedResources() {
  "use cache";
  cacheLife("minutes");
  cacheTag("resources", "companies");

  return db.resource.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      company: { select: { id: true, name: true } },
      uploadedBy: { select: { name: true } },
    },
  });
}

export async function getCachedDashboardData() {
  "use cache";
  cacheLife("minutes");
  cacheTag("drives", "questions", "resources", "companies", "departments");

  const [
    upcomingCount,
    ongoingCount,
    pastCount,
    questionCount,
    resourceCount,
    ongoingDrives,
    upcomingDrives,
    recentPastDrives,
  ] = await Promise.all([
    db.drive.count({ where: { status: "UPCOMING" } }),
    db.drive.count({ where: { status: "ONGOING" } }),
    db.drive.count({ where: { status: "COMPLETED" } }),
    db.question.count({ where: { status: "APPROVED" } }),
    db.resource.count(),
    db.drive.findMany({
      where: { status: "ONGOING" },
      orderBy: { updatedAt: "desc" },
      include: {
        company: { select: { id: true, name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    }),
    db.drive.findMany({
      where: { status: "UPCOMING" },
      orderBy: { driveDate: "asc" },
      include: {
        company: { select: { id: true, name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        _count: { select: { rounds: true } },
      },
    }),
    db.drive.findMany({
      where: { status: "COMPLETED" },
      orderBy: { driveDate: "desc" },
      take: 3,
      include: {
        company: { select: { id: true, name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        _count: { select: { rounds: true } },
      },
    }),
  ]);

  return {
    upcomingCount,
    ongoingCount,
    pastCount,
    questionCount,
    resourceCount,
    ongoingDrives,
    upcomingDrives,
    recentPastDrives,
  };
}

export async function getCachedModerationData() {
  "use cache";
  cacheLife("minutes");
  cacheTag("moderation", "questions", "drives", "companies");

  const include = {
    submittedBy: { select: { name: true, email: true } },
    round: {
      include: {
        drive: {
          include: {
            company: { select: { id: true, name: true } },
          },
        },
      },
    },
  } as const;

  const [pending, approved, rejected, rejectedTotal] = await Promise.all([
    db.question.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include,
    }),
    db.question.findMany({
      where: { status: "APPROVED" },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include,
    }),
    db.question.findMany({
      where: { status: "REJECTED" },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include,
    }),
    db.question.count({
      where: { status: "REJECTED" },
    }),
  ]);

  const serialize = (rows: typeof pending) =>
    rows.map((q) => ({
      id: q.id,
      text: q.text,
      status: q.status,
      difficulty: q.difficulty,
      topicTags: q.topicTags,
      createdAt: q.createdAt.toISOString(),
      updatedAt: q.updatedAt.toISOString(),
      submittedBy: q.submittedBy,
      round: {
        roundNumber: q.round.roundNumber,
        type: q.round.type,
        drive: {
          id: q.round.drive.id,
          roleTitle: q.round.drive.roleTitle,
          company: {
            id: q.round.drive.company.id,
            name: q.round.drive.company.name,
          },
        },
      },
    }));

  return {
    pending: serialize(pending),
    approved: serialize(approved),
    rejected: serialize(rejected),
    rejectedTotal,
  };
}

export async function getCachedCompletedDrivesForSubmit() {
  "use cache";
  cacheLife("minutes");
  cacheTag("drives", "companies", "departments");

  return db.drive.findMany({
    where: { status: "COMPLETED" },
    orderBy: { driveDate: "desc" },
    include: {
      company: { select: { name: true } },
      eligibleDepartments: {
        include: { department: { select: { code: true } } },
      },
      rounds: { orderBy: { roundNumber: "asc" } },
    },
  });
}

export async function getCachedAdminCatalog() {
  "use cache";
  cacheLife("minutes");
  cacheTag("drives", "companies", "departments", "resources");

  const [drives, companies, departments, resources] = await Promise.all([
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
    db.resource.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { id: true, name: true } },
        uploadedBy: { select: { name: true } },
      },
    }),
  ]);

  return { drives, companies, departments, resources };
}
