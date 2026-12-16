import Link from "next/link";
import { Suspense } from "react";
import {
  Activity,
  ArrowRight,
  Bookmark,
  BookOpen,
  Building2,
  CalendarClock,
  HelpCircle,
  MessageSquarePlus,
} from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DriveCard } from "@/components/drive-card";
import { OngoingDriveCard } from "@/components/ongoing-drive-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function DashboardContent() {
  const user = await getCurrentUser();
  const isStudent = user?.role === "STUDENT";
  const studentDeptId = isStudent ? user.departmentId : null;

  const [
    upcomingCount,
    ongoingCount,
    pastCount,
    questionCount,
    resourceCount,
    ongoingDrives,
    upcomingDrives,
    recentPastDrives,
    bookmarks,
  ] = await Promise.all([
    db.drive.count({ where: { status: "UPCOMING" } }),
    db.drive.count({ where: { status: "ONGOING" } }),
    db.drive.count({ where: { status: "COMPLETED" } }),
    db.question.count({ where: { status: "APPROVED" } }),
    db.resource.count(),
    db.drive.findMany({
      where: {
        status: "ONGOING",
        ...(studentDeptId
          ? {
              eligibleDepartments: {
                some: { departmentId: studentDeptId },
              },
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: {
        company: { select: { id: true, name: true } },
        eligibleDepartments: {
          include: { department: { select: { id: true, code: true } } },
        },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    }),
    db.drive.findMany({
      where: {
        status: "UPCOMING",
        ...(studentDeptId
          ? {
              eligibleDepartments: {
                some: { departmentId: studentDeptId },
              },
            }
          : {}),
      },
      orderBy: { driveDate: "asc" },
      take: 6,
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
    user && user.role !== "ADMIN"
      ? db.bookmark.findMany({
          where: { userId: user.id },
          include: {
            company: {
              include: {
                _count: { select: { drives: true, resources: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-muted/40 p-6 sm:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <Badge variant="secondary">Campus Placement Hub</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {user
                ? `Welcome back, ${user.name.split(" ")[0]}`
                : "One place for every campus drive & prep resource"}
            </h1>
            <p className="text-muted-foreground">
              Track upcoming drives by department eligibility, explore past
              rounds and student-contributed questions, and prepare with
              company-specific notes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild>
              <Link href="/drives/upcoming">
                <CalendarClock className="mr-1.5 h-4 w-4" />
                Upcoming Drives
              </Link>
            </Button>
            {user?.role === "ADMIN" ? (
              <Button asChild variant="outline">
                <Link href="/admin">Manage Drives</Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link href="/submit">
                  <MessageSquarePlus className="mr-1.5 h-4 w-4" />
                  Submit Experience
                </Link>
              </Button>
            )}
          </div>
        </div>

        {isStudent && !user.departmentId && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background/80 px-4 py-3 text-sm">
            <span>
              Complete your department & CGPA in your profile to filter upcoming
              drives automatically.
            </span>
            <Button asChild size="sm" variant="secondary">
              <Link href="/profile">Set Department</Link>
            </Button>
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-amber-600" /> Ongoing Drives
            </CardDescription>
            <CardTitle className="text-3xl">{ongoingCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4" /> Upcoming Drives
            </CardDescription>
            <CardTitle className="text-3xl">{upcomingCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4" /> Past Drives Logged
            </CardDescription>
            <CardTitle className="text-3xl">{pastCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <HelpCircle className="h-4 w-4" /> Approved Questions
            </CardDescription>
            <CardTitle className="text-3xl">{questionCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" /> Study Resources
            </CardDescription>
            <CardTitle className="text-3xl">{resourceCount}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      {bookmarks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-primary" />
            <h2 className="text-xl font-semibold tracking-tight">
              Bookmarked Companies
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map(({ company }) => (
              <Link
                key={company.id}
                href={`/companies/${company.id}`}
                className="flex items-center justify-between rounded-xl border p-4 transition-colors hover:bg-muted/50"
              >
                <div>
                  <p className="font-medium">{company.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {company._count.drives} drives • {company._count.resources}{" "}
                    resources
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {ongoingDrives.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Ongoing Placements
              </h2>
              <p className="text-sm text-muted-foreground">
                Live round progress and shortlists currently underway
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/drives/ongoing">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {ongoingDrives.map((drive) => (
              <OngoingDriveCard key={drive.id} drive={drive} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {isStudent && user?.department
                ? `Upcoming Drives for ${user.department.code}`
                : "Upcoming Drives"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isStudent && user?.department
                ? "Filtered by your department eligibility"
                : "Latest scheduled campus visits"}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/drives/upcoming">
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {upcomingDrives.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No upcoming drives match right now.{" "}
              <Link
                href="/drives/upcoming"
                className="font-medium text-primary hover:underline"
              >
                Browse all drives
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcomingDrives.map((drive) => (
              <DriveCard key={drive.id} drive={drive} />
            ))}
          </div>
        )}
      </section>

      {ongoingDrives.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Ongoing Placements
              </h2>
              <p className="text-sm text-muted-foreground">
                Live round progress and shortlists currently underway
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/drives/ongoing">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {ongoingDrives.map((drive) => (
              <OngoingDriveCard key={drive.id} drive={drive} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Recent Past Drives
            </h2>
            <p className="text-sm text-muted-foreground">
              Review packages, rounds, and questions from earlier cohorts
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/drives/past">
              Explore archive <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recentPastDrives.map((drive) => (
            <DriveCard key={drive.id} drive={drive} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-2xl bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
