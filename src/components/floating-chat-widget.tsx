"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  History,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { RagMarkdown } from "@/components/rag-markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ChatSource {
  title: string;
  url: string;
  sourceType: string;
  snippet?: string;
}

interface ChatMessageItem {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  sources?: ChatSource[] | null;
  createdAt: string;
}

interface ChatSessionSummary {
  id: string;
  title: string;
  companyId: string | null;
  company?: { id: string; name: string } | null;
  updatedAt: string;
  _count?: { messages: number };
}

interface CompanyOption {
  id: string;
  name: string;
}

const SUGGESTED_PROMPTS = [
  "Give me the topics to study for Zoho based on past drives",
  "Which drives are ongoing right now and what round are they on?",
  "Summarize NVIDIA rounds, notes, and preparation focus",
  "What upcoming drives fit CSE students with 7.5 CGPA?",
];

export function FloatingChatWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");

  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const hasLoadedRef = useRef(false);

  const loadSessionsAndCompanies = useCallback(async () => {
    setIsLoadingMeta(true);
    try {
      const res = await fetch("/api/chat/sessions");
      if (!res.ok) return;
      const data = await res.json();
      setSessions(data.sessions ?? []);
      setCompanies(data.companies ?? []);
    } catch {
      // Ignore transient load error until user sends message
    } finally {
      setIsLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadSessionsAndCompanies();
    }
  }, [isOpen, loadSessionsAndCompanies]);

  // If the user is on /companies/<id>, preselect that company on a fresh chat
  useEffect(() => {
    if (!activeSessionId && pathname?.startsWith("/companies/")) {
      const id = pathname.split("/")[2];
      if (id && companies.some((c) => c.id === id)) {
        setSelectedCompanyId(id);
      }
    }
  }, [pathname, companies, activeSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  async function openSession(sessionId: string) {
    setError(null);
    setIsLoadingMessages(true);
    setShowHistory(false);
    try {
      const res = await fetch(`/api/chat/sessions/${sessionId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not load conversation.");
        return;
      }
      setActiveSessionId(data.session.id);
      setSelectedCompanyId(data.session.companyId ?? "");
      setMessages(data.session.messages ?? []);
    } catch {
      setError("Failed to load conversation.");
    } finally {
      setIsLoadingMessages(false);
    }
  }

  function startNewChat() {
    setActiveSessionId(null);
    setMessages([]);
    setError(null);
    setShowHistory(false);
  }

  async function deleteSession(sessionId: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/chat/sessions/${sessionId}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        startNewChat();
      }
    } catch {
      // ignore
    }
  }

  async function sendMessage(textOverride?: string) {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isSending) return;

    setError(null);
    if (!textOverride) setInput("");

    const optimisticUserMsg: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          companyId: selectedCompanyId || null,
          message: trimmed,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
        if (!textOverride) setInput(trimmed);
        setError(data.error ?? "Failed to get response.");
        return;
      }

      setActiveSessionId(data.session.id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUserMsg.id),
        data.userMessage,
        data.assistantMessage,
      ]);

      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== data.session.id);
        return [data.session, ...remaining];
      });
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      if (!textOverride) setInput(trimmed);
      setError("Network error while contacting Placement AI.");
    } finally {
      setIsSending(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98]"
        aria-label="Open Placement AI Assistant"
      >
        <Sparkles className="h-4 w-4" />
        <span>Ask Placement AI</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl transition-all ${
        isExpanded
          ? "h-[min(88vh,760px)] w-[calc(100vw-2rem)] sm:w-[680px]"
          : "h-[min(82vh,620px)] w-[calc(100vw-2rem)] sm:w-[430px]"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Placement AI</p>
            <p className="truncate text-[11px] text-muted-foreground">
              Drives, rounds, notes &amp; PDF/PPTX resources
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={showHistory ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => {
              setShowHistory((v) => !v);
              if (!showHistory) loadSessionsAndCompanies();
            }}
            title="Saved chat threads"
          >
            <History className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={startNewChat}
            title="New chat"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-7 w-7 sm:inline-flex"
            onClick={() => setIsExpanded((v) => !v)}
            title={isExpanded ? "Compact view" : "Expand view"}
          >
            {isExpanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsOpen(false)}
            title="Close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Company scope bar */}
      <div className="flex items-center gap-2 border-b bg-background px-3 py-2 text-xs">
        <span className="shrink-0 text-muted-foreground">Focus:</span>
        <select
          value={selectedCompanyId}
          onChange={(e) => setSelectedCompanyId(e.target.value)}
          className="h-7 flex-1 rounded-md border bg-background px-2 text-xs outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">All companies &amp; campus drives</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Body: either Saved Threads Drawer or Messages */}
      {showHistory ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="flex items-center justify-between px-1 pb-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Your Saved Chats
            </p>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={startNewChat}>
              <MessageSquarePlus className="mr-1 h-3 w-3" />
              New Chat
            </Button>
          </div>

          {isLoadingMeta ? (
            <div className="flex items-center justify-center py-10 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading history...
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              No saved chats yet. Ask a question to start your first thread!
            </p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => openSession(s.id)}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors hover:bg-muted/60 ${
                  s.id === activeSessionId ? "border-primary bg-primary/5" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {s.company?.name ? `${s.company.name} • ` : ""}
                    {s._count?.messages ?? 0} messages
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => deleteSession(s.id, e)}
                  className="rounded p-1 text-muted-foreground opacity-70 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  title="Delete chat"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {isLoadingMessages ? (
            <div className="flex items-center justify-center py-14 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="rounded-xl border bg-muted/30 p-3.5 text-xs text-muted-foreground space-y-1.5">
                <p className="font-medium text-foreground">
                  Ask anything about campus placements
                </p>
                <p>
                  I analyze past, ongoing, and upcoming drives, round patterns,
                  approved student questions, drive notes, and uploaded study
                  PDFs/PPTXs.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Try asking
                </p>
                <div className="grid gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-lg border bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-muted/70"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "USER" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                    msg.role === "USER"
                      ? "bg-primary text-primary-foreground text-sm"
                      : "border bg-muted/30 text-foreground"
                  }`}
                >
                  {msg.role === "USER" ? (
                    <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                  ) : (
                    <RagMarkdown content={msg.content} />
                  )}
                </div>

                {msg.role === "ASSISTANT" &&
                  Array.isArray(msg.sources) &&
                  msg.sources.length > 0 && (
                    <div className="mt-1.5 flex max-w-[92%] flex-wrap gap-1.5">
                      {msg.sources.slice(0, 5).map((src, idx) => (
                        <Link
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          <Badge
                            variant="secondary"
                            className="h-4 px-1 text-[9px] font-medium"
                          >
                            {src.sourceType}
                          </Badge>
                          <span className="max-w-[170px] truncate">
                            {src.title}
                          </span>
                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Analyzing drives, rounds &amp; resources...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t bg-background p-2.5"
      >
        <div className="flex items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask about topics, rounds, past drives, resources..."
            rows={2}
            className="min-h-[44px] max-h-28 resize-none text-sm"
            disabled={isSending}
          />
          <Button
            type="submit"
            size="icon"
            className="h-10 w-10 shrink-0"
            disabled={isSending || !input.trim()}
            title="Send"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

