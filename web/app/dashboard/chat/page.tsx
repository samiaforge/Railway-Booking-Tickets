"use client";

import * as React from "react";
import { Bot, Send } from "lucide-react";

import { ChatMarkdown } from "@/components/chat-markdown";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAuthHeaders } from "@/lib/admin-api";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function DashboardChatPage() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: 1,
      role: "assistant",
      text: "Hi. I can help with railway ticketing questions, including booking and policy FAQs.",
    },
  ]);
  const [input, setInput] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;

    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text }]);
    setInput("");
    setIsSending(true);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_URL}/api/v1/chats/general`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ message: text }),
      });
      const data = (await res.json()) as { message?: string; error?: { message?: string } };
      if (!res.ok) {
        throw new Error(data.error?.message || data.message || "Could not get a response.");
      }
      const reply = data.message || "No response.";
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "assistant", text: reply }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not get a response. Please try again.";
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: message },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100svh-10.5rem)] max-w-4xl flex-col">
      <header className="flex items-start gap-4 border-b border-track-mist pb-6">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#f2ce2e] text-signal-navy">
          <Bot className="h-5 w-5" />
        </span>
        <div>
          <h1 className="-mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            Assistant
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            Ask questions in plain language. Policy answers use our FAQ, and account questions can use your booking/payment data.
          </p>
        </div>
      </header>

      <Card className="mt-6 flex min-h-0 flex-1 flex-col overflow-hidden">
        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div key={message.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={[
                    "max-w-[85%] rounded-sm px-4 py-3 text-sm leading-7",
                    isUser
                      ? "bg-signal-navy text-timetable-white"
                      : "border border-track-mist bg-[#f4f6f3] text-signal-navy",
                  ].join(" ")}
                >
                  {!isUser ? (
                    <p className="mb-1 font-mono text-[0.6rem] tracking-[0.08em] text-muted uppercase">
                      Assistant
                    </p>
                  ) : null}
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  ) : (
                    <ChatMarkdown content={message.text} />
                  )}
                </div>
              </div>
            );
          })}
          {isSending ? (
            <div className="flex justify-start">
              <div className="rounded-sm border border-track-mist bg-[#f4f6f3] px-4 py-3 text-sm text-muted">
                Thinking...
              </div>
            </div>
          ) : null}
        </div>

        <form onSubmit={handleSend} className="border-t border-track-mist bg-white p-4">
          <div className="flex items-end gap-3">
            <label htmlFor="chat-message" className="sr-only">
              Message
            </label>
            <textarea
              id="chat-message"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Type a message..."
              rows={2}
              disabled={isSending}
              className="min-h-[2.75rem] flex-1 resize-none rounded-sm border border-track-mist bg-white px-3 py-2 text-sm text-signal-navy outline-none transition-colors placeholder:text-muted/70 focus:border-signal-navy/40 disabled:opacity-60"
            />
            <Button type="submit" disabled={!input.trim() || isSending} className="shrink-0">
              <Send className="h-4 w-4" />
              {isSending ? "Sending" : "Send"}
            </Button>
          </div>
          <p className="mt-2 font-mono text-[0.62rem] tracking-[0.04em] text-muted">
            Enter to send, Shift+Enter for a new line.
          </p>
        </form>
      </Card>
    </div>
  );
}
