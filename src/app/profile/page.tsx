import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ProfileForm } from "@/components/profile-form";

async function ProfileContent() {
  const user = await requireUser();
  const departments = await db.department.findMany({
    orderBy: { code: "asc" },
  });

  return (
    <ProfileForm
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        year: user.year,
        cgpa: user.cgpa,
      }}
      departments={departments}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Manage your department, batch, and CGPA for personalized drive
          matching.
        </p>
      </div>
      <Suspense fallback={<div className="h-80 max-w-xl animate-pulse rounded-xl bg-muted" />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
