import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth, isBootstrapAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return null;
  }

  let user = await db.user.findUnique({
    where: { id: session.user.id },
    include: { department: true },
  });

  if (user && user.role !== "ADMIN" && isBootstrapAdmin(user.email)) {
    user = await db.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
      include: { department: true },
    });
  }

  return user;
}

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
