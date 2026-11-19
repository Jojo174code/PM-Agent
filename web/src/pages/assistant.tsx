import { ArrowUp, Bot, CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/misc";
import { api, type Dashboard, useProjectMutation } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; text: string; actions?: string[] };
const SUGGESTIONS = ["What's at risk this week?", "Who is the most overloaded?",
  "What is slipping on the critical path?", "Summarize progress since last week"];

export function Assistant({ data }: { data: Dashboard }) {
  const key = `chat:${data.id}:${data.as_of}`;
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    try { return JSON.parse(sessionStorage.getItem(key) ?? "[]"); } catch { return []; }
  });
  const [text, setText] = useState("");
  const [session] = useState(() => Math.random().toString(36).slice(2));
  const end = useRef<HTMLDivElement>(null);
  const send = useProjectMutation((m: string) => api.chat(data.id, session, m, data.as_of));

  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(msgs)); } catch { /* ignore */ } end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, key]);

  const submit = async (m: string) => {
    if (!m.trim() || send.isPending) return;
    setText("");
    setMsgs((x) => [...x, { role: "user", text: m }]);
    try {
      const r = await send.mutateAsync(m);
      setMsgs((x) => [...x, { role: "assistant", text: r.answer, actions: r.actions }]);
    } catch (e) {
      setMsgs((x) => [...x, { role: "assistant", text: `Something went wrong: ${(e as Error).message}` }]);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-3xl flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto pb-6 scrollbar-thin">
        {msgs.length === 0 && (
          <div className="flex flex-col items-center pt-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="h-6 w-6" /></div>
            <h2 className="mt-4 text-lg font-semibold">Ask PM-Agent about {data.name}</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Ask questions or report progress in plain English, e.g. “Ben finished the SSO login yesterday”. Status date: {fmtDate(data.as_of, true)}.</p>
            <div className="mt-6 grid w-full max-w-lg grid-cols-2 gap-2">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => submit(s)}
                className="rounded-lg border bg-card p-3 text-left text-sm shadow-sm transition hover:bg-accent">{s}</button>)}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "justify-end")}>
            {m.role === "assistant" && <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Bot className="h-4 w-4" /></div>}
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm",
              m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-card shadow-sm")}>
              {m.role === "assistant" ? <div className="markdown [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown></div> : m.text}
              {m.actions && m.actions.length > 0 && (
                <div className="mt-3 space-y-1 border-t pt-2">{m.actions.map((a) => (
                  <div key={a} className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />{a}</div>))}</div>)}
            </div>
          </div>
        ))}
        {send.isPending && <div className="flex items-center gap-2 pl-10 text-sm text-muted-foreground"><Spinner />Working…</div>}
        <div ref={end} />
      </div>
      <div className="relative rounded-2xl border bg-card shadow-sm focus-within:ring-1 focus-within:ring-ring">
        <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(text); } }}
          placeholder="Ask a question or report progress…" className="resize-none border-0 pr-14 shadow-none focus-visible:ring-0" />
        <Button size="icon" className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full" disabled={!text.trim() || send.isPending} onClick={() => submit(text)}>
          <ArrowUp /></Button>
      </div>
    </div>
  );
}
