import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Mail, MessageSquare, Phone, Send, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";
import { answerHelpDeskQuestion, type HelpDeskAction } from "@/lib/helpdesk";
import type { PageRoute } from "@/types/navigation";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: HelpDeskAction[];
  refusalOrFallback?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "Registration fee for all events?",
  "Registration deadline & dates?",
  "Participant ID format (TB/TG/TU)?",
  "Accommodation coordinator contact?",
  "Proshows & DJ Concert details?",
  "Official helpline & contact?",
];

export function HelpDeskChatbot({
  onNavigatePage,
  onSelectEvent,
  onOpenLogin,
}: {
  onNavigatePage: (page: PageRoute) => void;
  onSelectEvent: (ev: EventItem) => void;
  onOpenLogin: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `Vanakkam! Ask me anything about ${BRAND.name} events, rules, fees, deadlines, clubs, accommodation, or Participant IDs. Replies come strictly from official festival information.`,
      actions: [{ type: "page", label: "Browse Competitions (22)", page: "events" }],
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView();
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const sendQuestion = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    const reply = answerHelpDeskQuestion(clean);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: clean },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: reply.text,
        actions: reply.actions,
        refusalOrFallback: reply.refusalOrFallback,
      },
    ]);
    setInput("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleAction = (action: HelpDeskAction) => {
    if (action.type === "page") {
      onNavigatePage(action.page);
      setOpen(false);
    } else if (action.type === "event") {
      onSelectEvent(action.event);
      setOpen(false);
    } else if (action.type === "login") {
      onOpenLogin();
      setOpen(false);
    }
  };

  return (
    <>
      {!open ? (
        <div className="fixed right-5 bottom-5 z-40">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Open ${BRAND.name} Help Desk chatbot`}
            title={`${BRAND.name} Help Desk`}
            className="glow-btn-assemble flex h-12 w-12 items-center justify-center rounded-full border border-[#C99A3E]/55 text-white shadow-lg"
          >
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${BRAND.name} Help Desk Chatbot`}
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-color)" }}
          className="fixed inset-x-3 bottom-4 z-50 flex h-[520px] max-h-[80dvh] flex-col overflow-hidden rounded-2xl border shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[388px]"
        >
          <div
            style={{ borderColor: "var(--border-color)" }}
            className="flex shrink-0 items-center justify-between gap-3 border-b bg-[#080B12]/90 px-4 py-3.5"
          >
            <div>
              <h2 className="font-display text-sm font-bold text-white">{BRAND.name} Help Desk</h2>
              <p className="text-[11px] text-[#94A3B8]">Official Information Assistant</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close Help Desk chatbot"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#C99A3E]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            style={{ borderColor: "var(--border-color)" }}
            className="shrink-0 border-b px-3 py-2"
          >
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#C99A3E] hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-[#9E1B32] text-white"
                      : "border border-white/10 bg-[#080B12]/70 text-white"
                  }`}
                >
                  {msg.text}

                  {msg.refusalOrFallback ? (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
                      <a
                        href={siteConfig.contact.enquiryPhone.tel}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#C99A3E] px-3 text-[11px] font-semibold text-[#0B1120]"
                      >
                        <Phone className="h-3 w-3" />
                        <span>Call {siteConfig.contact.enquiryPhone.display}</span>
                      </a>
                      <a
                        href={`mailto:${siteConfig.contact.email}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-[11px] font-semibold text-white"
                      >
                        <Mail className="h-3 w-3" />
                        <span>Email</span>
                      </a>
                    </div>
                  ) : null}

                  {msg.actions && msg.actions.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.actions.map((act) =>
                        act.type === "external" ? (
                          <a
                            key={`${msg.id}-${act.label}`}
                            href={act.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#C99A3E]/45 bg-[#C99A3E]/10 px-2.5 text-[11px] font-semibold text-[#C99A3E] hover:underline"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            key={`${msg.id}-${act.label}`}
                            type="button"
                            onClick={() => handleAction(act)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-[#60A5FA] hover:underline"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        )
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ borderColor: "var(--border-color)" }}
            className="flex shrink-0 items-center gap-2 border-t p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={400}
              placeholder="Ask about events, fees, deadlines..."
              aria-label={`Ask ${BRAND.name} Help Desk`}
              className="h-10 flex-1 rounded-lg border border-white/15 bg-[#080B12]/70 px-3.5 text-xs text-white placeholder:text-[#64748B] focus:border-[#C99A3E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="glow-btn-assemble inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
