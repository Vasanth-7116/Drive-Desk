import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

function parseCsvEnv(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAllowed(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS);
  if (adminEmails.includes(normalized)) {
    return true;
  }

  const allowedDomains = parseCsvEnv(process.env.ALLOWED_EMAIL_DOMAINS);
  if (allowedDomains.length === 0) {
    return true;
  }

  const domain = normalized.split("@")[1] ?? "";
  return allowedDomains.includes(domain);
}

export function isBootstrapAdmin(email: string): boolean {
  const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS);
  return adminEmails.includes(email.trim().toLowerCase());
}

export const auth = betterAuth({
  database: prismaAdapter(db, {
    provider: "postgresql",
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "STUDENT",
        input: false,
      },
      departmentId: {
        type: "string",
        required: false,
      },
      year: {
        type: "number",
        required: false,
      },
      cgpa: {
        type: "number",
        required: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isEmailAllowed(user.email)) {
            throw new APIError("FORBIDDEN", {
              message: "Sign-in is restricted to approved college email domains.",
            });
          }

          return {
            data: {
              ...user,
              role: isBootstrapAdmin(user.email) ? "ADMIN" : "STUDENT",
            },
          };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
