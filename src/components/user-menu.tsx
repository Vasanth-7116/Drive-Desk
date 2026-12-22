"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, LogIn, LogOut, User as UserIcon } from "lucide-react";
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
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    if (pathname === "/login") {
      return null;
    }
    return (
      <Button asChild size="sm">
        <Link href="/login" prefetch={true}>
          <LogIn className="mr-1.5 h-4 w-4" />
          Sign in
        </Link>
      </Button>
    );
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      window.location.replace("/login");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/profile"
        prefetch={true}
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
        disabled={signingOut}
        title={signingOut ? "Signing out..." : "Sign out"}
        aria-label="Sign out"
      >
        {signingOut ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
