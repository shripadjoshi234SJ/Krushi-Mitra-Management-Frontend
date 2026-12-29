import { motion } from "framer-motion";
import { Bot, Leaf, Send, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge, PageHeader, PageShell, SectionCard } from "@/components/ui";
import { askAssistant } from "@/services/analytics";
import { apiErrorMessage } from "@/services/api";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  source?: "ai" | "rules";
}

const SUGGESTIONS = [
  "What is my net profit this month?",
  "Show today's sales",
  "Which products are low on stock?",
  "What are my expenses this month?",
  "Which products expire soon?",
  "What are my best selling products?",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Namaste! I am your KrushiMitra shop assistant. Ask me about sales, profit, expenses, stock levels, expiry alerts or reorder suggestions.",
      source: "rules",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || busy) return;
    setInput("");
    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    setBusy(true);
    try {
      const reply = await askAssistant(trimmed);
      setMessages((current) => [...current, { role: "assistant", content: reply.answer, source: reply.source }]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: `Sorry, I could not answer that right now. ${apiErrorMessage(error)}`, source: "rules" },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="AI Shop Assistant"
        subtitle="Answers computed from your live sales, expense and inventory data"
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <SectionCard title="Chat">
          <div className="flex h-[480px] flex-col gap-4 overflow-y-auto pr-1">
            {messages.map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${message.role === "user" ? "bg-brand-green text-white" : "bg-brand text-brand-yellow"}`}>
                  {message.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "bg-brand text-white" : "bg-slate-50 text-slate-700"}`}>
                  {message.content}
                  {message.role === "assistant" && message.source ? (
                    <div className="mt-2">
                      <Badge tone={message.source === "ai" ? "green" : "slate"}>
                        {message.source === "ai" ? "AI provider" : "Built-in analytics"}
                      </Badge>
                    </div>
                  ) : null}
                </div>
              </motion.div>
            ))}
            {busy ? (
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-green" /> Assistant is thinking...
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <input
              className="input flex-1"
              placeholder="Ask about profit, stock, expenses..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn-green" disabled={busy || !input.trim()}>
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </SectionCard>

        <SectionCard title="Suggested questions">
          <ul className="space-y-2">
            {SUGGESTIONS.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600 transition hover:border-brand-green hover:text-brand"
                  onClick={() => void send(question)}
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl bg-brand-light/70 p-3 text-xs text-brand">
            <Leaf className="mb-1.5 h-4 w-4" />
            When an AI provider key is configured on the backend, answers use the LLM; otherwise a rule-based engine answers from your real shop data.
          </div>
        </SectionCard>
      </div>
    </PageShell>
  );
}
