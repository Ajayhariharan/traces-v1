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
  inline = false,
  onNavigatePage,
  onSelectEvent,
  onOpenLogin,
}: {
  inline?: boolean;
  onNavigatePage: (page: PageRoute) => void;
  onSelectEvent: (ev: EventItem) => void;
  onOpenLogin: () => void;
}) {
  const [open, setOpen] = useState(inline);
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
      {!open && !inline ? (
        <div className="fixed right-5 bottom-5 z-40">
          {/* Forged Runic Medallion Seal Chat Button */}
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Open ${BRAND.name} Help Desk chatbot`}
            title={`${BRAND.name} Help Desk`}
            className="gow-medallion group relative flex h-13 w-13 items-center justify-center rounded-full border border-[#D4B074]/55 text-[#BFF0D5] hover:border-[#6EE7B7]"
          >
            <MessageSquare
              className="relative z-10 h-5 w-5"
              aria-hidden="true"
            />
          </button>
        </div>
      ) : null}

      {!open && inline ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="glow-btn-assemble inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold uppercase"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>Open Help Desk Chatbot</span>
        </button>
      ) : null}

      {open ? (
        <div
          role={inline ? "region" : "dialog"}
          aria-modal={inline ? undefined : "true"}
          aria-label={`${BRAND.name} Help Desk Chatbot`}
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-strong)" }}
          className={
            inline
              ? "hud-panel flex h-[440px] w-full flex-col overflow-hidden rounded-2xl border shadow-xl"
              : "hud-panel fixed inset-x-3 bottom-4 z-50 flex h-[520px] max-h-[80dvh] flex-col overflow-hidden rounded-2xl border shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[388px]"
          }
        >
          <div
            aria-hidden="true"
            style={{
              backgroundImage: "linear-gradient(90deg, #BE185D 0%, #F472B6 48%, #38BDF8 100%)",
            }}
            className="h-[2.5px] w-full shrink-0"
          />
          <div
            style={{ borderColor: "var(--border-color)" }}
            className="flex shrink-0 items-center justify-between gap-3 border-b bg-[#060914]/90 px-4 py-3.5"
          >
            <div>
              <h2 className="font-display text-sm font-bold text-white">{BRAND.name} Help Desk</h2>
              <p className="text-[11px] text-[#7DD3FC]">Official Codex Assistant</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close Help Desk chatbot"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/20 bg-white/5 text-white hover:border-[#38BDF8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            style={{ borderColor: "var(--border-color)" }}
            className="shrink-0 border-b px-3 py-2"
          >
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="shrink-0 rounded-full border border-sky-300/20 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div aria-live="polite" className="no-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-[#BE185D] text-white"
                      : "border border-sky-300/20 bg-[#060914]/80 text-white"
                  }`}
                >
                  {msg.text}

                  {msg.refusalOrFallback ? (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-sky-300/20 pt-2.5">
                      <a
                        href={siteConfig.contact.enquiryPhone.tel}
                        style={{ backgroundImage: "linear-gradient(135deg, #0284C7 0%, #2563EB 100%)" }}
                        className="keep-white inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold text-white"
                      >
                        <Phone className="h-3 w-3" />
                        <span>Call {siteConfig.contact.enquiryPhone.display}</span>
                      </a>
                      <a
                        href={`mailto:${siteConfig.contact.email}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sky-300/20 px-3 text-[11px] font-semibold text-white"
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
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#F472B6]/45 bg-[#BE185D]/15 px-2.5 text-[11px] font-semibold text-[#F472B6] hover:underline"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            key={`${msg.id}-${act.label}`}
                            type="button"
                            onClick={() => handleAction(act)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-sky-300/20 bg-white/5 px-2.5 text-[11px] font-semibold text-[#38BDF8] hover:underline"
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
              className="h-10 flex-1 rounded-lg border border-sky-300/20 bg-[#060914]/80 px-3.5 text-xs text-white placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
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
