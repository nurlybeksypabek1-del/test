import { score } from "@/lib/util";

// Round SVG coordinates so server and browser render identical attributes.
const f = (n: number) => Math.round(n * 10) / 10;

export function Bars({ rows, violet }: { rows: { label: string; value: unknown; note?: string }[]; violet?: boolean }) {
  return (
    <div className="bars">
      {rows.map((r) => (
        <div key={r.label}>
          <div className={`bar${violet ? " v" : ""}`}>
            <span>{r.label}</span>
            <div className="t"><i style={{ width: `${score(r.value)}%` }} /></div>
            <b>{score(r.value)}</b>
          </div>
          {r.note ? <p className="note" style={{ marginTop: 2 }}>{r.note}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function Radar({ scores, areas }: { scores: Record<string, unknown> | null; areas: readonly (readonly [string, string])[] }) {
  const W = 440, H = 300, cx = W / 2, cy = H / 2, r = 104, n = areas.length;
  if (!scores) return <div className="empty">No session yet.</div>;
  const pt = (i: number, v: number) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * v * Math.sin(a), cy - r * v * Math.cos(a)] as const;
  };
  const poly = (v: (i: number) => number) => areas.map((_, i) => pt(i, v(i)).map((z) => z.toFixed(1)).join(",")).join(" ");
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={areas.map(([k, t]) => `${t} ${score(scores[k])}`).join(", ")}>
      {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={poly(() => k)} fill="none" stroke="#28336a" />)}
      {areas.map((_, i) => { const [x, y] = pt(i, 1); return <line key={i} x1={cx} y1={cy} x2={f(x)} y2={f(y)} stroke="#28336a" />; })}
      <polygon points={poly((i) => score(scores[areas[i][0]]) / 100)} fill="#4F7CFF" fillOpacity=".28" stroke="#86A6FF" strokeWidth="2.5" />
      {areas.map(([k, t], i) => {
        const [x, y] = pt(i, 1.2);
        const s = Math.sin((i / n) * Math.PI * 2);
        return (
          <text key={k} x={f(x)} y={f(y + 4)} textAnchor={s > 0.2 ? "start" : s < -0.2 ? "end" : "middle"} fill="#A9B1D6" fontSize="14">
            {t} <tspan fill="#EEF1FF" fontWeight="600">{score(scores[k])}</tspan>
          </text>
        );
      })}
    </svg>
  );
}

export function Progress({ points }: { points: { label: string; value: number }[] }) {
  if (points.length < 2)
    return <div className="empty">{points.length ? "One session so far. The trend appears after the next one." : "Run a simulation to start your progress line."}</div>;
  const W = 640, H = 240, L = 36, R = W - 44, T = 14, B = H - 28;
  const x = (i: number) => f(L + ((R - L) * i) / (points.length - 1));
  const y = (v: number) => f(B - ((B - T) * v) / 100);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const step = Math.ceil(points.length / 7);
  const last = points[points.length - 1];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scores: ${points.map((p) => p.value).join(", ")}`}>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke="#28336a" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fill="#A9B1D6" fontSize="12">{v}</text>
        </g>
      ))}
      <path d={`${d}L${x(points.length - 1).toFixed(1)} ${B}L${L} ${B}Z`} fill="#4F7CFF" opacity=".16" />
      <path d={d} fill="none" stroke="#4F7CFF" strokeWidth="3" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="5" fill="#0A0F1F" stroke="#86A6FF" strokeWidth="2.5" />
          {(i % step === 0 || i === points.length - 1) && <text x={x(i)} y={H - 6} textAnchor="middle" fill="#A9B1D6" fontSize="12">{p.label}</text>}
        </g>
      ))}
      <text x={x(points.length - 1) + 10} y={y(last.value) + 5} fill="#EEF1FF" fontSize="15" fontWeight="600">{last.value}</text>
    </svg>
  );
}

export function Dial(o: { share: number; pres: number; qa: number; hand: number | null; center: string; label: string; live?: boolean; presLabel: string; qaLabel: string }) {
  const S = 400, cx = 200, cy = 212, r = 150, TAU = Math.PI * 2, gap = 0.05;
  const presA = o.share * TAU;
  const arc = (a0: number, a1: number) => {
    const p = (a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const pr = Math.max(0, Math.min(1, o.pres)), qr = Math.max(0, Math.min(1, o.qa));
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * TAU, l = i % 5 ? 5 : 11, s = Math.sin(a), c = -Math.cos(a);
    return <line key={i} x1={f(cx + (r + 18) * s)} y1={f(cy + (r + 18) * c)} x2={f(cx + (r + 18 - l) * s)} y2={f(cy + (r + 18 - l) * c)} stroke="#28336a" strokeWidth={i % 5 ? 1 : 2} />;
  });
  return (
    <svg className="chart" viewBox={`0 0 ${S} ${S + 24}`} role="img" aria-label={`${o.center} ${o.label}`}>
      <circle cx="20" cy="20" r="5" fill="#4F7CFF" />
      <text x="32" y="25" fill="#C9D6FF" fontSize="13" fontWeight="600">{o.presLabel}</text>
      <circle cx={S - 20} cy="20" r="5" fill="#A07FFF" />
      <text x={S - 32} y="25" textAnchor="end" fill="#D8CBFF" fontSize="13" fontWeight="600">{o.qaLabel}</text>
      <circle cx={cx} cy={cy} r={r + 22} fill="#0D1430" />
      <circle cx={cx} cy={cy} r={r - 26} fill="#111833" stroke="#28336a" />
      {ticks}
      <path d={arc(gap, presA - gap)} fill="none" stroke="#4F7CFF" strokeWidth="14" strokeLinecap="round" opacity=".28" />
      <path d={arc(presA + gap, TAU - gap)} fill="none" stroke="#A07FFF" strokeWidth="14" strokeLinecap="round" opacity=".28" />
      {pr > 0.002 && <path d={arc(gap, gap + (presA - 2 * gap) * pr)} fill="none" stroke="#4F7CFF" strokeWidth="14" strokeLinecap="round" />}
      {qr > 0.002 && <path d={arc(presA + gap, presA + gap + (TAU - presA - 2 * gap) * qr)} fill="none" stroke="#A07FFF" strokeWidth="14" strokeLinecap="round" />}
      {o.hand != null && <circle cx={f(cx + r * Math.sin(o.hand * TAU))} cy={f(cy - r * Math.cos(o.hand * TAU))} r="10" fill="#EEF1FF" stroke="#0A0F1F" strokeWidth="4" />}
      {o.live && (<><circle cx={cx - 34} cy={cy - 50} r="5" fill="#FF5C6C" /><text x={cx - 24} y={cy - 45} fill="#FF9AA5" fontSize="13">LIVE</text></>)}
      <text x={cx} y={cy + 20} textAnchor="middle" fill="#EEF1FF" fontFamily="Space Grotesk, sans-serif" fontWeight="600" fontSize="62">{o.center}</text>
      <text x={cx} y={cy + 48} textAnchor="middle" fill="#A9B1D6" fontSize="14">{o.label}</text>
    </svg>
  );
}

export function List({ items, kind }: { items: unknown; kind?: "v" | "r" }) {
  const arr = Array.isArray(items) ? items.map(String).filter(Boolean) : [];
  if (!arr.length) return <p className="note">Nothing here yet.</p>;
  return <ul className={`clean${kind ? " " + kind : ""}`}>{arr.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
