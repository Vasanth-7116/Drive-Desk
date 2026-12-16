"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

export function ProfileForm({
  user,
  departments,
}: {
  user: {
    name: string;
    email: string;
    role: string;
    departmentId: string | null;
    year: number | null;
    cgpa: number | null;
  };
  departments: DepartmentOption[];
}) {
  const router = useRouter();
  const [departmentId, setDepartmentId] = useState(user.departmentId ?? "");
  const [year, setYear] = useState(user.year ? String(user.year) : "");
  const [cgpa, setCgpa] = useState(user.cgpa !== null ? String(user.cgpa) : "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: departmentId || null,
          year: year ? Number(year) : null,
          cgpa: cgpa ? Number(cgpa) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update profile");
        return;
      }
      setMessage("Profile saved. Your dashboard and eligibility filters are updated.");
      router.refresh();
    } catch {
      setError("Network error while saving profile");
    } finally {
      setSaving(false);
    }
  }

  const isAdmin = user.role === "ADMIN";

  if (isAdmin) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Placement Cell Profile</CardTitle>
          <CardDescription>
            Signed in as Placement Officer / Coordinator. You manage drives,
            rounds, and final placement results from the Admin panel.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Name</Label>
              <Input value={user.name} disabled className="mt-1.5" />
            </div>
            <div>
              <Label>Role</Label>
              <Input value={user.role} disabled className="mt-1.5" />
            </div>
          </div>
          <div>
            <Label>Email</Label>
            <Input value={user.email} disabled className="mt-1.5" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Academic Profile</CardTitle>
        <CardDescription>
          Set your department and CGPA so upcoming drives are tailored to your
          eligibility.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Name</Label>
              <Input value={user.name} disabled className="mt-1.5" />
            </div>
            <div>
              <Label>Role</Label>
              <Input value={user.role} disabled className="mt-1.5" />
            </div>
          </div>

          <div>
            <Label>Email</Label>
            <Input value={user.email} disabled className="mt-1.5" />
          </div>

          <div>
            <Label htmlFor="departmentId">Department</Label>
            <select
              id="departmentId"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="year">Graduation Year</Label>
              <Input
                id="year"
                type="number"
                min={2020}
                max={2035}
                placeholder="2027"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="cgpa">Current CGPA</Label>
              <Input
                id="cgpa"
                type="number"
                step="0.01"
                min={0}
                max={10}
                placeholder="8.25"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          {message && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              {message}
            </p>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
