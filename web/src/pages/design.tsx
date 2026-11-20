import { Download, Network, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, Spinner } from "@/components/ui/misc";
import { api, type Dashboard, type DesignComponent, type DesignConnection, type WbsNode, useProjectMutation } from "@/lib/api";

// System design of the software the project is building: an LLM-drafted
// component graph (POST /design) laid out here in tiers and drawn as SVG.

// ---------------------------------------------------------------- colors
// SVG gets literal colors (read from the CSS variables) so a downloaded SVG
// looks the same outside the app.

type Group = "client" | "compute" | "data" | "queue" | "external";
const GROUP: Record<DesignComponent["kind"], Group> = {
  client: "client", edge: "compute", service: "compute", worker: "compute",
  database: "data", cache: "data", storage: "data", queue: "queue", external: "external",
};
const GROUP_LABEL: Record<Group, string> = {
  client: "Clients", compute: "Services & jobs", data: "Data stores", queue: "Messaging", external: "Third-party",
};
const KIND_LABEL: Record<DesignComponent["kind"], string> = {
  client: "Client", edge: "Edge / gateway", service: "Service", worker: "Background worker", database: "Database",
  cache: "Cache", storage: "Object storage", queue: "Queue / event bus", external: "Third-party service",
};
const BADGE = { client: "secondary", compute: "blue", data: "green", queue: "amber", external: "violet" } as const;

type Palette = Record<"bg" | "card" | "fg" | "muted" | "border" | "primary" | "lane" | Group, string>;

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, a = 1) => `hsla(${css.getPropertyValue(name).trim().split(" ").join(", ")}, ${a})`;
  const dark = document.documentElement.classList.contains("dark");
  return {
    bg: v("--background"), card: v("--card"), fg: v("--foreground"), muted: v("--muted-foreground"),
    border: v("--border"), primary: v("--primary"), lane: v("--muted", dark ? 0.5 : 0.55),
    client: v("--foreground", 0.7),
    compute: dark ? "hsla(199, 80%, 62%, 1)" : "hsla(199, 85%, 38%, 1)",
    data: dark ? "hsla(152, 50%, 55%, 1)" : "hsla(152, 60%, 32%, 1)",
    queue: dark ? "hsla(38, 90%, 60%, 1)" : "hsla(32, 90%, 42%, 1)",
    external: dark ? "hsla(262, 70%, 70%, 1)" : "hsla(262, 65%, 52%, 1)",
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

// ---------------------------------------------------------------- layout

const NW = 220, NH = 64, GX = 44, ROW_GAP = 92, PAD = 28, LANE_TOP = 30, EXT_GAP = 90;
const ROWS: { label: string; kinds: DesignComponent["kind"][] }[] = [
  { label: "Clients", kinds: ["client"] },
  { label: "Edge", kinds: ["edge"] },
  { label: "Services", kinds: ["service"] },
  { label: "Messaging & jobs", kinds: ["queue", "worker"] },
  { label: "Data", kinds: ["database", "cache", "storage"] },
];

interface Box { c: DesignComponent; x: number; y: number }
interface Layout { boxes: Record<string, Box>; rows: { label: string; y: number }[]; ext: { x: number; y: number; h: number } | null; w: number; h: number }

function layout(comps: DesignComponent[], conns: DesignConnection[]): Layout {
  const rows = ROWS.map((r) => ({ label: r.label, items: comps.filter((c) => r.kinds.includes(c.kind)) }))
    .filter((r) => r.items.length);
  const external = comps.filter((c) => c.kind === "external");
  const nbrs = (id: string) => conns.flatMap((e) => (e.source === id ? [e.target] : e.target === id ? [e.source] : []));

  // Order each row by the mean position of its neighbours (barycenter), a few
  // sweeps down and up, to keep edges short and reduce crossings. Third-party
  // services sit in a column on the right, so they pull their callers right.
  const maxN = Math.max(1, ...rows.map((r) => r.items.length));
  const pos: Record<string, number> = {};
  external.forEach((c) => (pos[c.id] = maxN));
  rows.forEach((r) => r.items.forEach((c, i) => (pos[c.id] = i - (r.items.length - 1) / 2)));
  const inRow = (r: { items: DesignComponent[] }, id: string) => r.items.some((x) => x.id === id);
  for (let sweep = 0; sweep < 4; sweep++) {
    for (const r of sweep % 2 ? [...rows].reverse() : rows) {
      const bary = (c: DesignComponent) => {
        const ns = nbrs(c.id).filter((n) => n in pos && !inRow(r, n));
        return ns.length ? ns.reduce((s, n) => s + pos[n], 0) / ns.length : pos[c.id];
      };
      r.items.sort((a, b) => bary(a) - bary(b));
      r.items.forEach((c, i) => (pos[c.id] = i - (r.items.length - 1) / 2));
    }
  }

  // x coordinates: start centred, then move each box toward the mean x of its
  // neighbours (keeping order and spacing), so a box does not sit in the path
  // of an edge that skips its row.
  const mainW = Math.max(maxN, 2) * NW + (Math.max(maxN, 2) - 1) * GX;
  const left = PAD + 20, right = left + mainW, extX = right + EXT_GAP;
  const X: Record<string, number> = {};
  external.forEach((c) => (X[c.id] = extX));
  rows.forEach((r) => {
    const rowW = r.items.length * NW + (r.items.length - 1) * GX;
    r.items.forEach((c, i) => (X[c.id] = left + (mainW - rowW) / 2 + i * (NW + GX)));
  });
  for (let sweep = 0; sweep < 6; sweep++) {
    for (const r of sweep % 2 ? [...rows].reverse() : rows) {
      const want = r.items.map((c) => {
        const ns = nbrs(c.id).filter((n) => n in X && !inRow(r, n));
        const xs = ns.map((n) => Math.min(X[n], right - NW));
        return xs.length ? (X[c.id] + 2 * xs.reduce((a, b) => a + b, 0) / xs.length) / 3 : X[c.id];
      });
      const xs = want.map((w) => Math.min(Math.max(w, left), right - NW));
      for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + NW + GX);
      for (let i = xs.length - 1; i >= 0; i--) {
        xs[i] = Math.min(xs[i], (i === xs.length - 1 ? right : xs[i + 1] - GX) - NW);
      }
      r.items.forEach((c, i) => (X[c.id] = xs[i]));
    }
  }
  const boxes: Record<string, Box> = {};
  const rowOut: Layout["rows"] = [];
  rows.forEach((r, ri) => {
    const y = PAD + LANE_TOP + ri * (NH + ROW_GAP);
    r.items.forEach((c) => (boxes[c.id] = { c, x: X[c.id], y }));
    rowOut.push({ label: r.label, y: y - LANE_TOP });
  });
  const mainH = rows.length ? rows.length * (NH + ROW_GAP) - ROW_GAP + LANE_TOP : 0;

  let ext: Layout["ext"] = null;
  let w = PAD * 2 + 40 + mainW;
  if (external.length) {
    // third-party column, each placed near the mean height of what calls it
    const ex = extX - 20;
    const want = external.map((c) => {
      const ys = nbrs(c.id).filter((n) => boxes[n]).map((n) => boxes[n].y);
      return { c, y: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : PAD + LANE_TOP };
    }).sort((a, b) => a.y - b.y);
    let next = PAD + LANE_TOP;
    for (const { c, y } of want) {
      const yy = Math.max(next, y);
      boxes[c.id] = { c, x: ex + 20, y: yy };
      next = yy + NH + 24;
    }
    ext = { x: ex, y: PAD, h: Math.max(mainH, next - 24 - PAD + 20) };
    w = ex + NW + 40 + PAD;
  }
  const h = PAD * 2 + Math.max(mainH + 20, ext ? ext.h : 0) + 34;
  return { boxes, rows: rowOut, ext, w: Math.max(w, 640), h };
}

// ---------------------------------------------------------------- edges

interface EdgeGeom { e: DesignConnection; d: string; lx: number; ly: number }

function routeEdges(L: Layout, conns: DesignConnection[]): EdgeGeom[] {
  // Each edge leaves/enters one side of a box; several edges on the same side
  // are spread along it, ordered by where the other end is.
  type Side = "top" | "bottom" | "left" | "right";
  const plan = conns.filter((e) => L.boxes[e.source] && L.boxes[e.target]).map((e) => {
    const a = L.boxes[e.source], b = L.boxes[e.target];
    let sa: Side, sb: Side;
    if (b.c.kind === "external" && a.c.kind !== "external") [sa, sb] = ["right", "left"];
    else if (a.c.kind === "external" && b.c.kind !== "external") [sa, sb] = ["left", "right"];
    else if (Math.abs(a.y - b.y) < 1) [sa, sb] = a.x < b.x ? ["right", "left"] : ["left", "right"];
    else if (b.y > a.y) [sa, sb] = ["bottom", "top"];
    else [sa, sb] = ["top", "bottom"];
    return { e, a, b, sa, sb };
  });
  const ports: Record<string, { key: string; other: Box }[]> = {};
  plan.forEach((q, i) => {
    (ports[`${q.e.source}:${q.sa}`] ??= []).push({ key: `${i}a`, other: q.b });
    (ports[`${q.e.target}:${q.sb}`] ??= []).push({ key: `${i}b`, other: q.a });
  });
  const at: Record<string, [number, number]> = {};
  for (const [k, list] of Object.entries(ports)) {
    const [id, side] = k.split(":") as [string, Side];
    const box = L.boxes[id];
    const horiz = side === "top" || side === "bottom";
    list.sort((u, v) => (horiz ? u.other.x - v.other.x : u.other.y - v.other.y));
    list.forEach((pt, i) => {
      const f = (i + 1) / (list.length + 1);
      at[pt.key] = horiz
        ? [box.x + NW * (0.2 + 0.6 * f), side === "top" ? box.y : box.y + NH]
        : [side === "left" ? box.x : box.x + NW, box.y + NH * (0.25 + 0.5 * f)];
    });
  }
  const mid = (P: number[], c1: number[], c2: number[], Q: number[]) => [
    0.125 * P[0] + 0.375 * c1[0] + 0.375 * c2[0] + 0.125 * Q[0],
    0.125 * P[1] + 0.375 * c1[1] + 0.375 * c2[1] + 0.125 * Q[1]];
  const rowBoxes = Object.values(L.boxes).filter((b) => b.c.kind !== "external");
  return plan.map((q, i) => {
    const [x1, y1] = at[`${i}a`], [x2, y2] = at[`${i}b`];
    const vert = q.sa === "top" || q.sa === "bottom";
    if (vert) {
      // Vertical edge: pass every row it skips through a gap beside the boxes
      // there, with vertical tangents at each waypoint.
      const pts: number[][] = [[x1, y1]];
      const rowYs = [...new Set(rowBoxes.map((b) => b.y))]
        .filter((y) => y > Math.min(q.a.y, q.b.y) + 1 && y < Math.max(q.a.y, q.b.y) - 1)
        .sort((u, v) => (y2 > y1 ? u - v : v - u));
      for (const ry of rowYs) {
        const cy = ry + NH / 2;
        let x = x1 + ((x2 - x1) * (cy - y1)) / (y2 - y1);
        const hit = rowBoxes.find((b) => b.y === ry && x > b.x - 10 && x < b.x + NW + 10);
        if (hit) {
          const lft = hit.x - GX / 2, rgt = hit.x + NW + GX / 2;
          const free = (xx: number) => !rowBoxes.some((b) => b.y === ry && xx > b.x - 6 && xx < b.x + NW + 6);
          x = Math.abs(x - lft) <= Math.abs(x - rgt) ? (free(lft) ? lft : rgt) : (free(rgt) ? rgt : lft);
        }
        pts.push([x, cy]);
      }
      pts.push([x2, y2]);
      let d = `M ${x1} ${y1}`;
      let label = [0, 0], best = -1;
      for (let k = 0; k < pts.length - 1; k++) {
        const P = pts[k], Q = pts[k + 1], my = (P[1] + Q[1]) / 2;
        const c1 = [P[0], my], c2 = [Q[0], my];
        d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${Q[0]} ${Q[1]}`;
        // label in the first gap between rows (segments ending at a row centre
        // are half inside a lane, so prefer the first segment)
        if (best < 0) { label = mid(P, c1, c2, Q); best = k; }
      }
      if (pts.length > 2) {
        const P = pts[0], Q = pts[1];
        label = [P[0] + (Q[0] - P[0]) * 0.35, P[1] + (Q[1] - P[1]) * 0.45];
      }
      return { e: q.e, d, lx: label[0], ly: label[1] };
    }
    const k = Math.max(30, Math.abs(x2 - x1) / 2);
    const dir = (s: Side) => ({ top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[s]);
    const [d1x, d1y] = dir(q.sa), [d2x, d2y] = dir(q.sb);
    const c1 = [x1 + d1x * k, y1 + d1y * k], c2 = [x2 + d2x * k, y2 + d2y * k];
    const [lx, ly] = mid([x1, y1], c1, c2, [x2, y2]);
    return { e: q.e, d: `M ${x1} ${y1} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${x2} ${y2}`, lx, ly };
  });
}

// ---------------------------------------------------------------- diagram

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function Diagram({ comps, conns, p, sel, setSel }: {
  comps: DesignComponent[]; conns: DesignConnection[]; p: Palette; sel: string | null; setSel: (s: string | null) => void;
}) {
  const L = useMemo(() => layout(comps, conns), [comps, conns]);
  const edges = useMemo(() => routeEdges(L, conns), [L, conns]);
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover ?? sel;
  const touches = (e: DesignConnection) => !focus || e.source === focus || e.target === focus;
  const linked = new Set(focus ? conns.flatMap((e) => (e.source === focus ? [e.target] : e.target === focus ? [e.source] : [])) : []);
  const markerId = (c: string) => `dz-${c.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <svg viewBox={`0 0 ${L.w} ${L.h}`} className="w-full" style={{ maxHeight: "75vh" }}
      fontFamily="Inter, ui-sans-serif, system-ui" onClick={() => setSel(null)}>
      <defs>
        {[p.muted, p.primary].map((c) => (
          <marker key={c} id={markerId(c)} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill={c} />
          </marker>))}
      </defs>
      <rect width={L.w} height={L.h} fill={p.bg} />
      {L.rows.map((r) => (
        <g key={r.label}>
          <rect x={PAD} y={r.y - 6} width={(L.ext ? L.ext.x - EXT_GAP / 2 + 10 : L.w - PAD) - PAD} height={NH + LANE_TOP + 18} rx={14} fill={p.lane} />
          <text x={PAD + 14} y={r.y + 12} fill={p.muted} fontSize={10.5} fontWeight={600} letterSpacing={0.8}>{r.label.toUpperCase()}</text>
        </g>))}
      {L.ext && (
        <g>
          <rect x={L.ext.x} y={L.ext.y - 6} width={NW + 40} height={L.ext.h + 18} rx={14} fill={p.lane} />
          <text x={L.ext.x + 14} y={L.ext.y + 12} fill={p.muted} fontSize={10.5} fontWeight={600} letterSpacing={0.8}>THIRD-PARTY</text>
        </g>)}

      {edges.map((g, i) => {
        const on = touches(g.e);
        const c = focus && on ? p.primary : p.muted;
        return <path key={i} d={g.d} fill="none" stroke={c} strokeWidth={focus && on ? 1.8 : 1.3}
          opacity={on ? 1 : 0.15} markerEnd={`url(#${markerId(c)})`} />;
      })}
      {Object.values(L.boxes).map(({ c, x, y }) => {
        const active = sel === c.id, dim = focus && focus !== c.id && !linked.has(c.id);
        const accent = p[GROUP[c.kind]];
        return (
          <g key={c.id} opacity={dim ? 0.4 : 1} style={{ cursor: "pointer" }}
            onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)}
            onClick={(ev) => { ev.stopPropagation(); setSel(active ? null : c.id); }}>
            <title>{`${c.name}${c.tech ? ` (${c.tech})` : ""}\n${c.responsibility}`}</title>
            <rect x={x} y={y} width={NW} height={NH} rx={c.kind === "client" ? 22 : 10} fill={p.card}
              stroke={active ? p.primary : p.border} strokeWidth={active ? 2 : 1} />
            {c.kind === "database" || c.kind === "cache"
              ? <ellipse cx={x + 14} cy={y + NH / 2} rx={4} ry={9} fill="none" stroke={accent} strokeWidth={2} />
              : <rect x={x + 10} y={y + 12} width={3} height={NH - 24} rx={1.5} fill={accent} />}
            <text x={x + 26} y={y + (c.tech ? NH / 2 - 3 : NH / 2 + 5)} fill={p.fg} fontSize={13.5} fontWeight={600}>{clip(c.name, 25)}</text>
            {c.tech && <text x={x + 26} y={y + NH / 2 + 15} fill={p.muted} fontSize={11.5}>{clip(c.tech, 31)}</text>}
          </g>
        );
      })}

      {edges.map((g, i) => g.e.label && touches(g.e) && (
        <g key={`l${i}`} pointerEvents="none">
          <rect x={g.lx - clip(g.e.label, 26).length * 3 - 6} y={g.ly - 9} width={clip(g.e.label, 26).length * 6 + 12} height={17} rx={8}
            fill={p.bg} stroke={focus ? p.primary : p.border} />
          <text x={g.lx} y={g.ly + 3.5} fill={focus ? p.fg : p.muted} fontSize={10.5} textAnchor="middle">{clip(g.e.label, 26)}</text>
        </g>))}

      {(["client", "compute", "data", "queue", "external"] as Group[]).filter((g) => comps.some((c) => GROUP[c.kind] === g)).map((g, i) => (
        <g key={g} transform={`translate(${PAD + i * 140}, ${L.h - PAD})`}>
          <rect width={10} height={10} rx={2} fill={p[g]} />
          <text x={16} y={9} fill={p.muted} fontSize={11}>{GROUP_LABEL[g]}</text>
        </g>))}
    </svg>
  );
}

// ---------------------------------------------------------------- page

function wbsNames(nodes: WbsNode[], out: Record<string, string> = {}) {
  nodes.forEach((n) => { out[n.id] = n.name; wbsNames(n.children, out); });
  return out;
}

export function Design({ data }: { data: Dashboard }) {
  const p = usePalette();
  const gen = useProjectMutation(() => api.design(data.id));
  const [sel, setSel] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const d = data.design;
  const names = useMemo(() => wbsNames(data.wbs), [data.wbs]);
  const node = d?.components.find((c) => c.id === sel) ?? null;

  const progress = (ids: string[]) => {
    const ts = data.tasks.filter((t) => ids.some((w) => t.id === w || t.id.startsWith(w + ".")));
    const eff = ts.reduce((s, t) => s + t.effort_days, 0);
    return ts.length ? { n: ts.length, done: ts.filter((t) => t.status === "done").length,
      pct: eff ? ts.reduce((s, t) => s + t.effort_days * t.percent, 0) / eff : 0 } : null;
  };

  const download = () => {
    const svg = box.current?.querySelector("svg");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = URL.createObjectURL(new Blob([clone.outerHTML], { type: "image/svg+xml" }));
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    Object.assign(document.createElement("a"), { href: url, download: `${slug}-system-design.svg` }).click();
    URL.revokeObjectURL(url);
  };

  const label = gen.isPending ? "Designing… (~30s)" : d ? "Regenerate" : "Generate system design";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">System design</h1>
          <p className="text-sm text-muted-foreground">Architecture of {data.name}, drafted from the description, scope and WBS. Click a component for details.</p>
        </div>
        <div className="ml-auto flex gap-2">
          {d && <Button variant="outline" onClick={download}><Download />Download SVG</Button>}
          <Button variant={d ? "outline" : "default"} onClick={() => { setSel(null); gen.mutate(undefined); }} disabled={gen.isPending}>
            {gen.isPending ? <Spinner /> : d ? <RefreshCw /> : <Sparkles />}{label}</Button>
        </div>
      </div>
      {gen.error && <div className="text-sm text-destructive">{gen.error.message}</div>}

      {!d ? (
        <Empty icon={<Network className="h-5 w-5" />} title="No system design yet">
          Generate a component diagram of the software this project delivers: clients, services, data stores and third-party integrations, linked to the WBS.
        </Empty>
      ) : (
        <div className="grid gap-4">
          <p className="max-w-4xl text-sm leading-relaxed">{d.summary}</p>
          <Card className="overflow-hidden p-2"><div ref={box}>
            <Diagram comps={d.components} conns={d.connections} p={p} sel={sel} setSel={setSel} />
          </div></Card>
          <Card className="p-5">
            {node ? (
              <div className="space-y-3">
                <Badge variant={BADGE[GROUP[node.kind]]}>{KIND_LABEL[node.kind]}</Badge>
                <div>
                  <div className="font-semibold">{node.name}</div>
                  {node.tech && <div className="text-xs text-muted-foreground">{node.tech}</div>}
                </div>
                <p className="text-sm leading-relaxed">{node.responsibility}</p>
                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-xs font-medium text-muted-foreground">Connections</div>
                    <ul className="space-y-1">
                      {d.connections.filter((e) => e.source === node.id || e.target === node.id).map((e, i) => {
                        const out = e.source === node.id;
                        const other = d.components.find((c) => c.id === (out ? e.target : e.source));
                        return <li key={i}><span className="text-muted-foreground">{out ? "to" : "from"}</span>{" "}
                          <button className="font-medium hover:underline" onClick={() => setSel(other?.id ?? null)}>{other?.name}</button>
                          {e.label && <span className="text-muted-foreground"> · {e.label}</span>}</li>;
                      })}
                    </ul>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-medium text-muted-foreground">Built by</div>
                    {node.wbs_ids.length ? (
                      <>
                        <ul className="space-y-1">{node.wbs_ids.map((w) => (
                          <li key={w}><code className="rounded bg-muted px-1 py-0.5 text-xs">{w}</code> {names[w] ?? ""}</li>))}</ul>
                        {(() => { const pr = progress(node.wbs_ids); return pr && (
                          <div className="mt-2 text-xs text-muted-foreground">{pr.done}/{pr.n} tasks done · {pr.pct.toFixed(0)}% complete</div>); })()}
                      </>
                    ) : <div className="text-muted-foreground">{node.kind === "external" ? "Third-party: integrated, not built." : "No WBS items linked."}</div>}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                {d.components.length} components · {d.connections.length} connections · generated {new Date(d.created_at).toLocaleDateString()} by {d.model}.
                Hover a component to trace its connections; click it to see which WBS work builds it and how far along it is.
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
