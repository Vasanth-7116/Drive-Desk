import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { UserMenu } from "@/components/user-menu";

async function NavLinksAndUser() {
  const user = await getCurrentUser();
  const isMod = user?.role === "MODERATOR" || user?.role === "ADMIN";
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="flex flex-1 items-center justify-between gap-4">
      {user ? (
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto text-sm">
          <Link
            href="/drives/upcoming"
            className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
          >
            Upcoming
          </Link>
          <Link
            href="/drives/ongoing"
            className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
          >
            Ongoing
          </Link>
          <Link
            href="/drives/past"
            className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
          >
            Past Drives
          </Link>
          <Link
            href="/resources"
            className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
          >
            Resources
          </Link>
          {!isAdmin && (
            <Link
              href="/submit"
              className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
            >
              Submit
            </Link>
          )}
          {isMod && (
            <Link
              href="/moderate"
              className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
            >
              Moderate
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
            >
              Admin
            </Link>
          )}
        </nav>
      ) : (
        <div />
      )}

      <UserMenu
        user={
          user
            ? {
                name: user.name,
                email: user.email,
                role: user.role,
                departmentCode: user.department?.code ?? null,
              }
            : null
        }
      />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight whitespace-nowrap"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="hidden md:inline">Campus Drives</span>
        </Link>

        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-between">
              <div className="h-5 w-64 animate-pulse rounded bg-muted" />
              <div className="h-8 w-20 animate-pulse rounded bg-muted" />
            </div>
          }
        >
          <NavLinksAndUser />
        </Suspense>
      </div>
    </header>
  );
}
