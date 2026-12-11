"use client";

import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function LoginCard({
  allowedDomains,
  error,
}: {
  allowedDomains: string[];
  error?: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    setLoading(true);
    try {
      await signIn.social({
        provider: "google",
        callbackURL: "/",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <GraduationCap className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Sign in to Campus Drives</CardTitle>
        <CardDescription>
          Access placement drives, past interview questions, and company prep
          resources.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error === "FORBIDDEN"
              ? "Please use an approved college email address to sign in."
              : "Sign in failed. Please try again."}
          </div>
        )}

        <Button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? "Redirecting to Google..." : "Continue with Google"}
        </Button>

        {allowedDomains.length > 0 ? (
          <p className="text-center text-xs text-muted-foreground">
            Restricted to college accounts:{" "}
            <span className="font-medium">
              {allowedDomains.map((d) => `@${d}`).join(", ")}
            </span>
          </p>
        ) : (
          <p className="text-center text-xs text-muted-foreground">
            Tip: Set <code>ALLOWED_EMAIL_DOMAINS</code> in <code>.env</code>{" "}
            when ready to restrict sign-in to your college email domain.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
