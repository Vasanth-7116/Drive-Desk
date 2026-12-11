"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BookmarkButton({
  companyId,
  initialBookmarked,
  isSignedIn,
}: {
  companyId: string;
  initialBookmarked: boolean;
  isSignedIn: boolean;
}) {
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    if (!isSignedIn) {
      router.push("/login");
      return;
    }

    setLoading(true);
    const prev = bookmarked;
    setBookmarked(!prev);

    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      if (!res.ok) {
        setBookmarked(prev);
        return;
      }
      const data = await res.json();
      setBookmarked(Boolean(data.bookmarked));
      router.refresh();
    } catch {
      setBookmarked(prev);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant={bookmarked ? "default" : "outline"}
      size="sm"
      onClick={toggle}
      disabled={loading}
    >
      <Bookmark className={`mr-1.5 h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
      {bookmarked ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}
