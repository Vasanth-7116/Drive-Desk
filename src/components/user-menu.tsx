"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogIn, LogOut, User as UserIcon } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface UserMenuProps {
  user: {
    name: string;
    email: string;
    role: string;
    departmentCode?: string | null;
  } | null;
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const pathname = usePathname();

  if (!user) {
    if (pathname === "/login") {
      return null;
    }
    return (
      <Button asChild size="sm">
        <Link href="/login">
          <LogIn className="mr-1.5 h-4 w-4" />
          Sign in
        </Link>
      </Button>
    );
  }

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/profile"
        className="flex items-center gap-2 rounded-md border px-2.5 py-1 text-sm hover:bg-muted transition-colors"
      >
        <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="hidden sm:inline font-medium max-w-[130px] truncate">
          {user.name}
        </span>
        {user.departmentCode && (
          <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
            {user.departmentCode}
          </Badge>
        )}
        {user.role !== "STUDENT" && (
          <Badge variant="outline" className="text-[11px] px-1.5 py-0">
            {user.role}
          </Badge>
        )}
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={handleSignOut}
        title="Sign out"
        aria-label="Sign out"
      >
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}
