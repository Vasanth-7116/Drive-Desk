import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth, isBootstrapAdmin } from "@/lib/auth";
import { getCachedUserById } from "@/lib/cached-data";
import { invalidateUserCache } from "@/lib/cache-tags";
import { db } from "@/lib/db";

export const getCurrentUser = cache(async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return null;
  }

  let user = await getCachedUserById(session.user.id);

  if (user && user.role !== "ADMIN" && isBootstrapAdmin(user.email)) {
    user = await db.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
      include: { department: true },
    });
    invalidateUserCache(user.id);
  }

  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(allowedRoles: Role[]) {
  const user = await requireUser();
  if (!allowedRoles.includes(user.role)) {
    redirect("/");
  }
  return user;
}
