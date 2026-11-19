import { Download } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";

// ---------------------------------------------------------------- theme colors
// SVG attributes get literal colors (read from the CSS variables) so a
// downloaded SVG looks identical outside the app.

type Palette = Record<"bg" | "card" | "fg" | "muted" | "border" | "primary" | "lane" | "llm" | "code" | "store" | "client" | "crit" | "ok", string>;

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, alpha = 1) => `hsla(${css.getPropertyValue(name).trim().split(" ").join(", ")}, ${alpha})`;
  const dark = document.documentElement.classList.contains("dark");
  return {
    bg: v("--background"), card: v("--card"), fg: v("--foreground"), muted: v("--muted-foreground"),
    border: v("--border"), primary: v("--primary"), lane: v("--muted", dark ? 0.5 : 0.55),
    llm: dark ? "hsla(262, 70%, 70%, 1)" : "hsla(262, 65%, 52%, 1)",
    code: dark ? "hsla(199, 80%, 62%, 1)" : "hsla(199, 85%, 38%, 1)",
    store: dark ? "hsla(152, 50%, 55%, 1)" : "hsla(152, 60%, 32%, 1)",
    client: v("--foreground", 0.75), crit: v("--crit"), ok: v("--ok"),
  };
}

function usePalette() {
  const [p, setP] = useState<Palette>(readPalette);
  useEffect(() => {
    const obs = new MutationObserver(() => setP(readPalette()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return p;
}

// ---------------------------------------------------------------- primitives

type Kind = "client" | "code" | "llm" | "store";
interface NodeSpec {
  id: string; x: number; y: number; w: number; h: number; title: string; sub?: string; kind: Kind;
  detail: { what: string; file?: string; tests?: string };
}

function NodeBox({ n, p, active, onClick }: { n: NodeSpec; p: Palette; active: boolean; onClick: () => void }) {
  const accent = { client: p.client, code: p.code, llm: p.llm, store: p.store }[n.kind];
  return (
    <g onClick={onClick} style={{ cursor: "pointer" }}>
      <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={10} fill={p.card}
        stroke={active ? p.primary : p.border} strokeWidth={active ? 2 : 1} />
      <rect x={n.x} y={n.y + 10} width={3} height={n.h - 20} rx={1.5} fill={accent} />
      <text x={n.x + 16} y={n.y + (n.sub ? n.h / 2 - 3 : n.h / 2 + 5)} fill={p.fg} fontSize={14} fontWeight={600}>{n.title}</text>
      {n.sub && <text x={n.x + 16} y={n.y + n.h / 2 + 15} fill={p.muted} fontSize={11.5}>{n.sub}</text>}
    </g>
  );
}

function Lane({ x, y, w, h, label, p }: { x: number; y: number; w: number; h: number; label: string; p: Palette }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill={p.lane} />
      <text x={x + 16} y={y + 22} fill={p.muted} fontSize={10.5} fontWeight={600} letterSpacing={0.8}>{label.toUpperCase()}</text>
    </g>
  );
}

function Arrow({ d, p, label, lx, ly, dashed, color }: {
  d: string; p: Palette; label?: string; lx?: number; ly?: number; dashed?: boolean; color?: string;
}) {
  const c = color ?? p.muted;
  return (
    <g>
      <path d={d} fill="none" stroke={c} strokeWidth={1.4} strokeDasharray={dashed ? "5 4" : undefined}
        markerEnd={`url(#arrow-${c.replace(/[^a-z0-9]/gi, "")})`} />
      {label && lx !== undefined && ly !== undefined && (
        <g>
          <rect x={lx - label.length * 3.1 - 6} y={ly - 9} width={label.length * 6.2 + 12} height={17} rx={8} fill={p.bg} stroke={p.border} />
          <text x={lx} y={ly + 3.5} fill={p.muted} fontSize={10.5} textAnchor="middle">{label}</text>
        </g>
      )}
    </g>
  );
}

function Markers({ p, colors }: { p: Palette; colors: string[] }) {
  return (
    <defs>
      {[...new Set([p.muted, ...colors])].map((c) => (
        <marker key={c} id={`arrow-${c.replace(/[^a-z0-9]/gi, "")}`} viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" fill={c} />
        </marker>
      ))}
    </defs>
  );
}

function Legend({ p, x, y }: { p: Palette; x: number; y: number }) {
  const items: [string, string][] = [["Interface", p.client], ["Deterministic code", p.code], ["LLM-backed", p.llm], ["Storage", p.store]];
  return (
    <g>{items.map(([l, c], i) => (
      <g key={l} transform={`translate(${x + i * 150}, ${y})`}>
        <rect width={10} height={10} rx={2} fill={c} />
        <text x={16} y={9} fill={p.muted} fontSize={11}>{l}</text>
      </g>))}</g>
  );
}

// ---------------------------------------------------------------- 1. system view

const W = 1180;
const DOMAIN_Y = 322, DOMAIN_H = 64, DW = 166, DGAP = 18, DX0 = 46;
const dx = (i: number) => DX0 + i * (DW + DGAP);

const SYSTEM: NodeSpec[] = [
  { id: "web", x: 210, y: 46, w: 260, h: 58, kind: "client", title: "Web app", sub: "React · TypeScript · shadcn/ui",
    detail: { what: "Dashboard, Gantt, board, team, risks, reports, plan and assistant pages. Talks only to the HTTP API.", file: "web/src/", tests: "Type-checked build; pages verified by screenshot" } },
  { id: "cli", x: 710, y: 46, w: 260, h: 58, kind: "client", title: "Command line", sub: "pm-agent (Typer)",
    detail: { what: "Every feature as a command: new, schedule, level, update, progress, risks, report, chat, ui.", file: "src/pm_agent/cli.py" } },
  { id: "api", x: 210, y: 168, w: 260, h: 58, kind: "code", title: "HTTP API", sub: "FastAPI · api.py",
    detail: { what: "Thin JSON layer over the domain modules. Runs long planning jobs in the background; serves the built frontend.", file: "src/pm_agent/api.py", tests: "tests/test_api.py" } },
  { id: "agent", x: 710, y: 168, w: 260, h: 58, kind: "llm", title: "PM agent", sub: "Tool-calling loop · 10 tools",
    detail: { what: "Turns natural language into tool calls (find/update tasks, workload, assign, level, risks, report, plan). Every write goes through the tested domain functions; tool errors are returned to the model.", file: "src/pm_agent/agent.py", tests: "tests/test_agent.py" } },
  { id: "planning", x: dx(0), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "llm", title: "Planning", sub: "Charter · scope · WBS",
    detail: { what: "LLM drafts the charter, scope and WBS; code checks milestone dates, WBS ids and depth, estimates, unknown dependencies, cycles and team capacity, and feeds problems back.", file: "src/pm_agent/planning.py", tests: "tests/test_planning.py" } },
  { id: "scheduling", x: dx(1), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "code", title: "Scheduling", sub: "CPM · calendar",
    detail: { what: "Critical path method over working days (weekends, holidays). Forward/backward pass, float, critical tasks, deadline overrun; progress-aware forecasting.", file: "src/pm_agent/scheduling.py", tests: "tests/test_scheduling.py" } },
  { id: "resources", x: dx(2), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "code", title: "Resources", sub: "Skill match · leveling",
    detail: { what: "Serial schedule generation scheme: least-slack task first, earliest-finishing skilled member, one task at a time per person, part-time FTE durations. Utilization and skill gaps.", file: "src/pm_agent/resources.py", tests: "tests/test_resources.py" } },
  { id: "tracking", x: dx(3), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "code", title: "Tracking", sub: "Forecast · earned value",
    detail: { what: "Task updates, WBS roll-up, baseline comparison, planned vs earned value (SPI), milestone status and red/amber/green.", file: "src/pm_agent/tracking.py", tests: "tests/test_tracking.py" } },
  { id: "risks", x: dx(4), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "llm", title: "Risks", sub: "Rules + LLM",
    detail: { what: "Nine rules detect measurable risks (overrun, overload, skill gaps, single points of failure, low SPI, slips, blocks, milestones). The LLM adds project-specific risks and writes mitigations and owners.", file: "src/pm_agent/risks.py", tests: "tests/test_risks_reporting.py" } },
  { id: "reporting", x: dx(5), y: DOMAIN_Y, w: DW, h: DOMAIN_H, kind: "llm", title: "Reporting", sub: "Facts → narrative",
    detail: { what: "Code computes every fact against the previous snapshot; the LLM writes only the narrative, and a grounding check rejects numbers, dates or task ids that are not in the facts.", file: "src/pm_agent/reporting.py", tests: "tests/test_risks_reporting.py" } },
  { id: "llm", x: 46, y: 500, w: 300, h: 64, kind: "llm", title: "LLM client", sub: "Schema + semantic checks · retries · log",
    detail: { what: "Structured output validated by Pydantic, semantic check callbacks, retry with feedback, truncation handling, disk cache, per-call token/cost/latency log.", file: "src/pm_agent/llm.py", tests: "tests/test_core.py" } },
  { id: "openrouter", x: 400, y: 500, w: 200, h: 64, kind: "llm", title: "OpenRouter", sub: "OpenAI-compatible API",
    detail: { what: "Single gateway to many model providers; the model is a setting (PM_MODEL)." } },
  { id: "models", x: 640, y: 500, w: 170, h: 64, kind: "llm", title: "Models", sub: "Claude Sonnet 5.5 (default)",
    detail: { what: "Default anthropic/claude-sonnet-5.5; the evaluation compares Opus, Sonnet, Haiku and Gemini Flash." } },
  { id: "prompts", x: 46, y: 610, w: 300, h: 50, kind: "store", title: "Prompt files", sub: "prompts/*.md · PROMPTS.md log",
    detail: { what: "Every prompt is a versioned file; changes are logged with the reason.", file: "prompts/" } },
  { id: "db", x: 870, y: 500, w: 264, h: 64, kind: "store", title: "SQLite store", sub: "Projects · weekly snapshots",
    detail: { what: "Each project is one validated JSON document; snapshots power week-over-week reports and the progress chart.", file: "src/pm_agent/store.py", tests: "tests/test_core.py" } },
  { id: "log", x: 870, y: 610, w: 264, h: 50, kind: "store", title: "LLM call log", sub: "llm_calls.jsonl",
    detail: { what: "One line per model call: model, tokens, cost, latency, finish reason; used for the cost analysis." } },
];

function SystemView({ p, sel, setSel }: { p: Palette; sel: string | null; setSel: (s: string) => void }) {
  const n = Object.fromEntries(SYSTEM.map((s) => [s.id, s]));
  const bot = (id: string) => [n[id].x + n[id].w / 2, n[id].y + n[id].h] as const;
  const BUS = 300;      // fan-out from interfaces to the domain modules
  const AI_BUS = 419;   // gap between the domain and AI lanes
  const GAP_X = dx(3) + DW + DGAP / 2;   // vertical channel between Tracking and Risks
  const llmX = n.llm.x + n.llm.w / 2;
  return (
    <svg viewBox={`0 0 ${W} 720`} className="w-full" fontFamily="Inter, ui-sans-serif, system-ui">
      <Markers p={p} colors={[p.llm, p.store]} />
      <rect width={W} height={720} fill={p.bg} />
      <Lane x={20} y={20} w={W - 40} h={104} label="Interfaces" p={p} />
      <Lane x={20} y={142} w={W - 40} h={104} label="Application" p={p} />
      <Lane x={20} y={262} w={W - 40} h={148} label="Domain modules" p={p} />
      <Lane x={20} y={428} w={812} h={252} label="AI layer" p={p} />
      <Lane x={850} y={428} w={310} h={252} label="Storage" p={p} />

      {/* interfaces -> application */}
      <Arrow d={`M ${bot("web")[0]} ${bot("web")[1]} V ${n.api.y}`} p={p} label="JSON / HTTP" lx={bot("web")[0] + 52} ly={136} />
      <Arrow d={`M ${bot("cli")[0]} ${bot("cli")[1]} V ${n.agent.y}`} p={p} label="pm-agent chat" lx={bot("cli")[0] + 56} ly={136} />
      <Arrow d={`M ${n.api.x + n.api.w} ${n.api.y + 29} H ${n.agent.x}`} p={p} label="/chat" lx={590} ly={190} />
      <path d={`M ${n.cli.x + n.cli.w} ${n.cli.y + 29} H 1140 V ${BUS} H ${dx(5) + DW / 2}`} stroke={p.muted} strokeWidth={1.4} strokeDasharray="5 4" fill="none" />
      <text x={1132} y={n.cli.y + 22} fill={p.muted} fontSize={10.5} textAnchor="end">commands</text>

      {/* application -> domain modules */}
      <path d={`M ${dx(0) + DW / 2} ${BUS} H ${dx(5) + DW / 2}`} stroke={p.muted} strokeWidth={1.4} fill="none" />
      <path d={`M ${bot("api")[0]} ${bot("api")[1]} V ${BUS}`} stroke={p.muted} strokeWidth={1.4} fill="none" />
      <path d={`M ${bot("agent")[0] + 60} ${bot("agent")[1]} V ${BUS}`} stroke={p.muted} strokeWidth={1.4} fill="none" />
      <text x={bot("agent")[0] + 68} y={276} fill={p.muted} fontSize={10.5}>tool calls</text>
      {[0, 1, 2, 3, 4, 5].map((i) => <Arrow key={i} d={`M ${dx(i) + DW / 2} ${BUS} V ${DOMAIN_Y}`} p={p} />)}

      {/* LLM-backed modules and the agent -> LLM client */}
      <path d={`M ${dx(5) + DW / 2} ${DOMAIN_Y + DOMAIN_H} V ${AI_BUS} H ${llmX}`} stroke={p.llm} strokeWidth={1.4} fill="none" />
      <path d={`M ${dx(4) + DW / 2} ${DOMAIN_Y + DOMAIN_H} V ${AI_BUS}`} stroke={p.llm} strokeWidth={1.4} fill="none" />
      <path d={`M ${dx(0) + DW / 2} ${DOMAIN_Y + DOMAIN_H} V ${AI_BUS} H ${llmX}`} stroke={p.llm} strokeWidth={1.4} fill="none" />
      <path d={`M ${GAP_X} ${n.agent.y + n.agent.h} V ${AI_BUS}`} stroke={p.llm} strokeWidth={1.4} strokeDasharray="5 4" fill="none" />
      <Arrow d={`M ${llmX} ${AI_BUS} V ${n.llm.y}`} p={p} color={p.llm} />
      <text x={llmX + 8} y={AI_BUS + 20} fill={p.llm} fontSize={10.5}>structured calls (planning, risks, reporting, agent)</text>

      <Arrow d={`M ${n.llm.x + n.llm.w} ${n.llm.y + 32} H ${n.openrouter.x}`} p={p} color={p.llm} />
      <Arrow d={`M ${n.openrouter.x + n.openrouter.w} ${n.openrouter.y + 32} H ${n.models.x}`} p={p} color={p.llm} />
      <Arrow d={`M ${n.prompts.x + 150} ${n.prompts.y} V ${n.llm.y + n.llm.h}`} p={p} color={p.store} label="loads" lx={n.prompts.x + 184} ly={588} />
      <Arrow d={`M ${n.llm.x + 24} ${n.llm.y + n.llm.h} V 672 H 1000 V ${n.log.y + n.log.h}`} p={p} color={p.store} dashed />
      <text x={600} y={666} fill={p.store} fontSize={10.5} textAnchor="middle">every call logged</text>

      {/* domain modules -> storage */}
      <Arrow d={`M 1110 ${DOMAIN_Y + DOMAIN_H} V ${n.db.y}`} p={p} color={p.store} label="load / save / snapshot" lx={1040} ly={470} />

      {SYSTEM.map((s) => <NodeBox key={s.id} n={s} p={p} active={sel === s.id} onClick={() => setSel(s.id)} />)}
      <Legend p={p} x={W - 620} y={700} />
    </svg>
  );
}

// ---------------------------------------------------------------- 2. data flow

const STEP_W = 196, STEP_H = 78;
type Step = Omit<NodeSpec, "w" | "h"> & { n: number };
const STEPS: Step[] = [
  { n: 1, id: "f1", x: 40, y: 70, kind: "client", title: "Project input", sub: "Description · budget · dates · team",
    detail: { what: "Entered in the New project dialog or a JSON file (pm-agent new)." } },
  { n: 2, id: "f2", x: 270, y: 70, kind: "llm", title: "Charter & scope", sub: "LLM draft + date checks",
    detail: { what: "Objectives, success criteria, stakeholders, dated milestones, budget split, assumptions, constraints, in/out of scope.", file: "planning.py · prompts/charter.md" } },
  { n: 3, id: "f3", x: 500, y: 70, kind: "llm", title: "Work breakdown", sub: "LLM draft + WBS checks",
    detail: { what: "Flat list of items assembled into a tree (providers reject recursive schemas). Checked for ids, depth, PERT estimates, unknown deps, cycles and capacity.", file: "planning.py · prompts/wbs.md" } },
  { n: 4, id: "f4", x: 730, y: 70, kind: "code", title: "CPM schedule", sub: "Critical path · float",
    detail: { what: "Working-day calendar, forward and backward pass, critical tasks, deadline overrun.", file: "scheduling.py" } },
  { n: 5, id: "f5", x: 960, y: 70, kind: "code", title: "Resource leveling", sub: "Who does what, when",
    detail: { what: "Assigns by skill and levels workloads; the leveled order becomes resource links in the schedule.", file: "resources.py" } },
  { n: 6, id: "f6", x: 960, y: 250, kind: "code", title: "Baseline", sub: "Frozen approved plan",
    detail: { what: "Copies task and project dates for planned-vs-actual comparison; saved as a snapshot.", file: "scheduling.set_baseline" } },
  { n: 7, id: "f7", x: 730, y: 250, kind: "client", title: "Progress updates", sub: "Board · dialog · chat",
    detail: { what: "Status, % complete, actual dates and notes, kept consistent by tracking.update_task. The agent turns plain English into these updates.", file: "tracking.py · agent.py" } },
  { n: 8, id: "f8", x: 500, y: 250, kind: "code", title: "Forecast & EV", sub: "SPI · slip · milestones",
    detail: { what: "Re-forecast from the status date: finished work keeps actual dates, in-progress work needs its remainder. Earned value, milestone status, RAG.", file: "tracking.py" } },
  { n: 9, id: "f9", x: 270, y: 250, kind: "llm", title: "Risk register", sub: "Rules + LLM mitigations",
    detail: { what: "Rule risks update and close automatically; the LLM adds project-specific risks and writes mitigations with owners from the team.", file: "risks.py · prompts/risks.md" } },
  { n: 10, id: "f10", x: 40, y: 250, kind: "llm", title: "Status report", sub: "Facts → narrative → check",
    detail: { what: "Week-over-week facts from snapshots; the narrative is grounding-checked; the report and a snapshot are saved.", file: "reporting.py · prompts/status_report.md" } },
];
const FLOW: (NodeSpec & { n: number })[] = STEPS.map((s) => ({ ...s, w: STEP_W, h: STEP_H }));

function FlowView({ p, sel, setSel }: { p: Palette; sel: string | null; setSel: (s: string) => void }) {
  const f = Object.fromEntries(FLOW.map((s) => [s.id, s]));
  const right = (id: string) => [f[id].x + STEP_W, f[id].y + STEP_H / 2] as const;
  const left = (id: string) => [f[id].x, f[id].y + STEP_H / 2] as const;
  return (
    <svg viewBox={`0 0 ${W} 440`} className="w-full" fontFamily="Inter, ui-sans-serif, system-ui">
      <Markers p={p} colors={[p.primary, p.llm]} />
      <rect width={W} height={440} fill={p.bg} />
      <Lane x={20} y={20} w={W - 40} h={148} label="Plan (once per project)" p={p} />
      <Lane x={20} y={200} w={W - 40} h={148} label="Track (every week)" p={p} />
      {["f1", "f2", "f3", "f4"].map((id, i) => {
        const nxt = ["f2", "f3", "f4", "f5"][i];
        return <Arrow key={id} d={`M ${right(id)[0]} ${right(id)[1]} H ${left(nxt)[0]}`} p={p} />;
      })}
      <Arrow d={`M ${f.f5.x + STEP_W / 2} ${f.f5.y + STEP_H} V ${f.f6.y}`} p={p} />
      {["f6", "f7", "f8", "f9"].map((id, i) => {
        const nxt = ["f7", "f8", "f9", "f10"][i];
        return <Arrow key={id} d={`M ${left(id)[0]} ${left(id)[1]} H ${right(nxt)[0]}`} p={p} />;
      })}
      {/* weekly loop */}
      <Arrow d={`M ${f.f10.x + STEP_W / 2} ${f.f10.y + STEP_H} V 392 H ${f.f7.x + STEP_W / 2} V ${f.f7.y + STEP_H}`} p={p} color={p.primary}
        label="next week: snapshot, update, repeat" lx={480} ly={392} />
      {/* validation loops on LLM steps */}
      {["f2", "f3"].map((id) => (
        <Arrow key={id} d={`M ${f[id].x + STEP_W - 40} ${f[id].y} C ${f[id].x + STEP_W - 40} ${f[id].y - 26}, ${f[id].x + 40} ${f[id].y - 26}, ${f[id].x + 40} ${f[id].y}`}
          p={p} color={p.llm} dashed />
      ))}
      <text x={f.f2.x + STEP_W / 2} y={f.f2.y - 22} fill={p.llm} fontSize={10.5} textAnchor="middle">checks fail → fix</text>
      <text x={f.f3.x + STEP_W / 2} y={f.f3.y - 22} fill={p.llm} fontSize={10.5} textAnchor="middle">checks fail → fix</text>
      {FLOW.map((s) => (
        <g key={s.id}>
          <NodeBox n={s} p={p} active={sel === s.id} onClick={() => setSel(s.id)} />
          <circle cx={s.x + STEP_W - 16} cy={s.y + 16} r={9} fill={p.lane} />
          <text x={s.x + STEP_W - 16} y={s.y + 19.5} fill={p.muted} fontSize={10} fontWeight={600} textAnchor="middle">{s.n}</text>
        </g>
      ))}
      <Legend p={p} x={W - 620} y={420} />
    </svg>
  );
}

// ---------------------------------------------------------------- 3. guardrail loop

const G: NodeSpec[] = [
  { id: "g1", x: 40, y: 120, w: 170, h: 64, kind: "code", title: "Facts & prompt", sub: "Computed by code",
    detail: { what: "Each LLM step gets only data computed by code (project input, schedule, progress facts) and a versioned prompt file." } },
  { id: "g2", x: 260, y: 120, w: 170, h: 64, kind: "llm", title: "Model drafts", sub: "JSON schema mode",
    detail: { what: "The request includes the Pydantic JSON schema as the response format." } },
  { id: "g3", x: 480, y: 120, w: 170, h: 64, kind: "code", title: "Schema check", sub: "Pydantic validation",
    detail: { what: "Types, required fields and ranges (e.g. probability 1-5, valid RAG). Truncated output is detected and retried with a larger budget." } },
  { id: "g4", x: 700, y: 120, w: 170, h: 64, kind: "code", title: "Semantic check", sub: "Domain rules",
    detail: { what: "Planning: dates, WBS structure, cycles, capacity. Risks: every id mitigated, owners from the team. Reports: every number, date and task id must appear in the facts." } },
  { id: "g5", x: 930, y: 120, w: 200, h: 64, kind: "store", title: "Accept & save", sub: "Validated object only",
    detail: { what: "Only validated objects reach the database. Reports that still have unverified claims after retries are saved with a visible warning." } },
  { id: "g6", x: 480, y: 270, w: 390, h: 58, kind: "llm", title: "Feedback to the model", sub: "Exact errors, up to 2-3 retries",
    detail: { what: "The model sees its previous answer and the list of problems, and returns a corrected object.", file: "llm.structured_with_issues" } },
];

function GuardView({ p, sel, setSel }: { p: Palette; sel: string | null; setSel: (s: string) => void }) {
  const g = Object.fromEntries(G.map((s) => [s.id, s]));
  const mid = (id: string) => g[id].y + g[id].h / 2;
  return (
    <svg viewBox={`0 0 ${W} 380`} className="w-full" fontFamily="Inter, ui-sans-serif, system-ui">
      <Markers p={p} colors={[p.crit, p.ok, p.llm]} />
      <rect width={W} height={380} fill={p.bg} />
      <Lane x={20} y={20} w={W - 40} h={330} label="Every LLM call: the model drafts, code decides" p={p} />
      <Arrow d={`M ${g.g1.x + g.g1.w} ${mid("g1")} H ${g.g2.x}`} p={p} />
      <Arrow d={`M ${g.g2.x + g.g2.w} ${mid("g2")} H ${g.g3.x}`} p={p} />
      <Arrow d={`M ${g.g3.x + g.g3.w} ${mid("g3")} H ${g.g4.x}`} p={p} color={p.ok} label="valid" lx={675} ly={mid("g3") - 14} />
      <Arrow d={`M ${g.g4.x + g.g4.w} ${mid("g4")} H ${g.g5.x}`} p={p} color={p.ok} label="no issues" lx={900} ly={mid("g4") - 14} />
      <Arrow d={`M ${g.g3.x + 85} ${g.g3.y + g.g3.h} V ${g.g6.y}`} p={p} color={p.crit} label="invalid" lx={g.g3.x + 85 + 34} ly={228} />
      <Arrow d={`M ${g.g4.x + 85} ${g.g4.y + g.g4.h} V ${g.g6.y}`} p={p} color={p.crit} label="issues" lx={g.g4.x + 85 + 30} ly={228} />
      <Arrow d={`M ${g.g6.x} ${mid("g6")} H ${g.g2.x + 85} V ${g.g2.y + g.g2.h}`} p={p} color={p.llm} label="retry" lx={g.g2.x + 85 + 26} ly={250} />
      {G.map((s) => <NodeBox key={s.id} n={s} p={p} active={sel === s.id} onClick={() => setSel(s.id)} />)}
      <Legend p={p} x={W - 620} y={362} />
    </svg>
  );
}

// ---------------------------------------------------------------- page

const ALL = [...SYSTEM, ...FLOW, ...G];

export function Architecture() {
  const p = usePalette();
  const [params, setParams] = useSearchParams();
  const tab = ["system", "flow", "guard"].includes(params.get("tab") ?? "") ? params.get("tab")! : "system";
  const setTab = (t: string) => setParams((q) => { q.set("tab", t); return q; }, { replace: true });
  const [sel, setSel] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const node = useMemo(() => ALL.find((n) => n.id === sel) ?? null, [sel]);

  const download = () => {
    const svg = box.current?.querySelector(`[data-tab="${tab}"] svg`);
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = URL.createObjectURL(new Blob([clone.outerHTML], { type: "image/svg+xml" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `pm-agent-${tab}-architecture.svg` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const kindBadge = { client: "secondary", code: "blue", llm: "violet", store: "green" } as const;
  const kindLabel = { client: "Interface", code: "Deterministic code", llm: "LLM-backed", store: "Storage" };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Architecture</h1>
          <p className="text-sm text-muted-foreground">How PM-Agent is built. Click any box for details.</p>
        </div>
        <Button variant="outline" className="ml-auto" onClick={download}><Download />Download SVG</Button>
      </div>
      <Tabs value={tab} onValueChange={(v) => { setTab(v); setSel(null); }}>
        <TabsList>
          <TabsTrigger value="system">System</TabsTrigger>
          <TabsTrigger value="flow">Data flow</TabsTrigger>
          <TabsTrigger value="guard">AI guardrails</TabsTrigger>
        </TabsList>
        <div ref={box} className="mt-4 grid gap-4">
          <Card className="overflow-hidden p-2">
            <TabsContent value="system" data-tab="system"><SystemView p={p} sel={sel} setSel={setSel} /></TabsContent>
            <TabsContent value="flow" data-tab="flow"><FlowView p={p} sel={sel} setSel={setSel} /></TabsContent>
            <TabsContent value="guard" data-tab="guard"><GuardView p={p} sel={sel} setSel={setSel} /></TabsContent>
          </Card>
          <Card className="h-fit p-5">
            {node ? (
              <div className="space-y-3">
                <Badge variant={kindBadge[node.kind]}>{kindLabel[node.kind]}</Badge>
                <div>
                  <div className="font-semibold">{node.title}</div>
                  {node.sub && <div className="text-xs text-muted-foreground">{node.sub}</div>}
                </div>
                <p className="text-sm leading-relaxed">{node.detail.what}</p>
                {node.detail.file && <div className="text-xs"><span className="text-muted-foreground">Code: </span><code className="rounded bg-muted px-1 py-0.5">{node.detail.file}</code></div>}
                {node.detail.tests && <div className="text-xs"><span className="text-muted-foreground">Tests: </span><code className="rounded bg-muted px-1 py-0.5">{node.detail.tests}</code></div>}
              </div>
            ) : (
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>Select a component to see what it does, where the code lives and which tests cover it.</p>
                <p className="text-xs">Design principle: the LLM writes language; deterministic code does scheduling, tracking and every number, and validates everything the model returns.</p>
              </div>
            )}
          </Card>
        </div>
      </Tabs>
    </div>
  );
}
