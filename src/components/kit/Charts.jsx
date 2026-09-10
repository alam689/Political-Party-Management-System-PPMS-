/* Dependency-free SVG charts sized for panels. Colours come from CSS tokens
   so they follow light/dark themes. */
const TONES = ["var(--primary)", "var(--tone-blue)", "var(--tone-amber)", "var(--tone-violet)", "var(--tone-teal)", "var(--tone-rose)", "var(--tone-green)"];
export const toneAt = (i) => TONES[i % TONES.length];

/* Horizontal bar list — label, bar, value */
export function BarList({ data, format = (v) => v.toLocaleString(), max }) {
  const mx = max || Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="barlist">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="barlist-row"><span>{d.label}</span><b>{format(d.value)}</b></div>
          <div className="progress"><span style={{ width: `${Math.round((d.value / mx) * 100)}%`, background: d.color || toneAt(i) }} /></div>
        </li>
      ))}
    </ul>
  );
}

/* Vertical columns with axis labels */
export function ColumnChart({ data, height = 180, color = "var(--primary)", format = (v) => v.toLocaleString(), series }) {
  const w = 600, padL = 8, padB = 26, padT = 18;
  const keys = series || [{ key: "value", color }];
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => Number(d[k.key]) || 0)));
  const gw = (w - padL * 2) / Math.max(1, data.length);
  const bw = Math.min(46, (gw * 0.7) / keys.length);
  const h = height - padB - padT;
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" role="img">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={padL} x2={w - padL} y1={padT + h - h * f} y2={padT + h - h * f} stroke="var(--border)" strokeWidth="1" />
        ))}
        {data.map((d, i) => keys.map((k, j) => {
          const v = Number(d[k.key]) || 0;
          const bh = (v / max) * h;
          const x = padL + i * gw + (gw - bw * keys.length) / 2 + j * bw;
          return (
            <g key={k.key}>
              <rect x={x} y={padT + h - bh} width={bw - 2} height={bh} rx="4" fill={k.color || toneAt(j)} opacity="0.92" />
              {keys.length === 1 && <text x={x + (bw - 2) / 2} y={padT + h - bh - 5} textAnchor="middle" fontSize="11" fill="var(--text-muted)">{format(v)}</text>}
            </g>
          );
        }))}
        {data.map((d, i) => (
          <text key={d.label} x={padL + i * gw + gw / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--text-faint)">{d.label}</text>
        ))}
      </svg>
      {keys.length > 1 && (
        <div className="chart-legend">
          {keys.map((k, j) => <span key={k.key}><i style={{ background: k.color || toneAt(j) }} />{k.label || k.key}</span>)}
        </div>
      )}
    </div>
  );
}

/* Donut with legend */
export function Donut({ data, size = 150, thickness = 22, format = (v) => v.toLocaleString(), centerLabel }) {
  const total = Math.max(1, data.reduce((s, d) => s + (Number(d.value) || 0), 0));
  const r = (size - thickness) / 2, c = size / 2, circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
        {data.map((d, i) => {
          const frac = (Number(d.value) || 0) / total;
          const el = (
            <circle key={d.label} cx={c} cy={c} r={r} fill="none" stroke={d.color || toneAt(i)} strokeWidth={thickness}
              strokeDasharray={`${frac * circ} ${circ}`} strokeDashoffset={-offset * circ} transform={`rotate(-90 ${c} ${c})`} strokeLinecap="butt" />
          );
          offset += frac;
          return el;
        })}
        <text x={c} y={c - 4} textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--text)">{format(total)}</text>
        {centerLabel && <text x={c} y={c + 14} textAnchor="middle" fontSize="10.5" fill="var(--text-faint)">{centerLabel}</text>}
      </svg>
      <ul className="donut-legend">
        {data.map((d, i) => (
          <li key={d.label}><i style={{ background: d.color || toneAt(i) }} /><span>{d.label}</span><b>{format(d.value)}</b></li>
        ))}
      </ul>
    </div>
  );
}

/* Smooth-ish line */
export function LineChart({ data, height = 160, color = "var(--primary)", format = (v) => v.toLocaleString() }) {
  const w = 600, padL = 8, padB = 24, padT = 16;
  const max = Math.max(1, ...data.map((d) => d.value));
  const h = height - padB - padT;
  const step = (w - padL * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [padL + i * step, padT + h - (d.value / max) * h]);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const area = `${path} L${pts[pts.length - 1]?.[0] || 0},${padT + h} L${padL},${padT + h} Z`;
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" role="img">
        <path d={area} fill={color} opacity="0.12" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill={color} />)}
        {data.map((d, i) => <text key={i} x={pts[i][0]} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--text-faint)">{d.label}</text>)}
        {data.map((d, i) => <text key={`v${i}`} x={pts[i][0]} y={pts[i][1] - 8} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">{format(d.value)}</text>)}
      </svg>
    </div>
  );
}

export function Sparkline({ values, width = 90, height = 28, color = "var(--primary)" }) {
  const max = Math.max(1, ...values), min = Math.min(...values);
  const step = width / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => `${i * step},${height - ((v - min) / Math.max(1, max - min)) * (height - 4) - 2}`).join(" ");
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}><polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" /></svg>;
}
