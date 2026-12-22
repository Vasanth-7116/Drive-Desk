"use client";

import { useState } from "react";
import { GraduationCap, Loader2, ShieldCheck, UserCheck } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
  showDemoLogin,
}: {
  allowedDomains: string[];
  error?: string;
  showDemoLogin: boolean;
}) {
  const [loading, setLoading] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setLoading("google");
    setAuthError(null);
    try {
      const result = await signIn.social({
        provider: "google",
        callbackURL: "/",
      });
      if (result?.error) {
        setAuthError(result.error.message ?? "Google sign-in failed.");
        setLoading(null);
      }
    } catch {
      setAuthError("Unable to start Google sign-in.");
      setLoading(null);
    }
  }

  async function handleDemoSignIn(
    roleKey: "student" | "moderator",
    email: string,
    password: string
  ) {
    setLoading(roleKey);
    setAuthError(null);
    try {
      const result = await signIn.email({
        email,
        password,
      });
      if (result.error) {
        setAuthError(
          result.error.message ??
            "Demo login failed. Make sure seed script has been run."
        );
        setLoading(null);
        return;
      }
      window.location.replace("/");
    } catch {
      setAuthError("Unable to sign in with demo account.");
      setLoading(null);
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
        {(error || authError) && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {authError ??
              (error === "FORBIDDEN"
                ? "Please use an approved college email address to sign in."
                : "Sign in failed. Please try again.")}
          </div>
        )}

        <Button
          onClick={handleGoogleSignIn}
          disabled={loading !== null}
          className="w-full"
          size="lg"
        >
          {loading === "google" && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {loading === "google"
            ? "Redirecting to Google..."
            : "Continue with Google"}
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

        {showDemoLogin && (
          <>
            <Separator />
            <div className="space-y-2.5">
              <p className="text-center text-xs font-medium text-muted-foreground">
                Quick Demo Accounts (for testing roles)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading !== null}
                  onClick={() =>
                    handleDemoSignIn(
                      "student",
                      "student.demo@campus.local",
                      "DemoStudent@123"
                    )
                  }
                >
                  <UserCheck className="mr-1.5 h-4 w-4" />
                  {loading === "student" ? "Signing in..." : "Demo Student"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading !== null}
                  onClick={() =>
                    handleDemoSignIn(
                      "moderator",
                      "moderator.demo@campus.local",
                      "DemoMod@123"
                    )
                  }
                >
                  <ShieldCheck className="mr-1.5 h-4 w-4" />
                  {loading === "moderator" ? "Signing in..." : "Demo Moderator"}
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
