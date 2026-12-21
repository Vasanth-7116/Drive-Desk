import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { FloatingChatShell } from "@/components/floating-chat-shell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Campus Drives Platform",
  description:
    "Central hub for upcoming and past campus placement drives, interview questions, and company-wise study resources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          {children}
        </main>
        <footer className="border-t py-5 text-center text-xs text-muted-foreground">
          Campus Drives Platform — Built for students & placement cells
        </footer>
        <Suspense fallback={null}>
          <FloatingChatShell />
        </Suspense>
      </body>
    </html>
  );
}
