import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { NavLinks } from "@/components/nav-links";
import { UserMenu } from "@/components/user-menu";

async function NavLinksAndUser() {
  const user = await getCurrentUser();
  const isMod = user?.role === "MODERATOR" || user?.role === "ADMIN";
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="flex flex-1 items-center justify-between gap-4">
      {user ? <NavLinks isAdmin={isAdmin} isMod={isMod} /> : <div />}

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
          prefetch={true}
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
