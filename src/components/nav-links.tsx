"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
}

export function NavLinks({
  isAdmin,
  isMod,
}: {
  isAdmin: boolean;
  isMod: boolean;
}) {
  const pathname = usePathname();

  const items: NavItem[] = [
    { href: "/drives/upcoming", label: "Upcoming" },
    { href: "/drives/ongoing", label: "Ongoing" },
    { href: "/drives/past", label: "Past Drives" },
    { href: "/resources", label: "Resources" },
    ...(!isAdmin ? [{ href: "/submit", label: "Submit" }] : []),
    ...(isMod ? [{ href: "/moderate", label: "Moderate" }] : []),
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto text-sm">
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname?.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            className={cn(
              "rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
