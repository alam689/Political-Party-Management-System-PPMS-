/* Visual QR placeholder: authentic-looking finder patterns + deterministic
   data modules derived from the payload. Not a scannable code — swap for a real
   encoder (e.g. `qrcode`) when the verification app is wired up. */

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const N = 25; // modules per side

function isFinderZone(r, c) {
  const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
  return inBox(0, 0) || inBox(0, N - 7) || inBox(N - 7, 0);
}

function Finder({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="7" height="7" fill="currentColor" />
      <rect x="1" y="1" width="5" height="5" fill="var(--qr-bg, #fff)" />
      <rect x="2" y="2" width="3" height="3" fill="currentColor" />
    </g>
  );
}

export default function QrCode({ value = "", size = 132 }) {
  const seed = hashStr(value || "PPMS");
  const modules = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (isFinderZone(r, c)) continue;
      // deterministic bit from position + seed
      const bit = (hashStr(`${seed}:${r}:${c}`) & 1) === 1;
      if (bit) modules.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="currentColor" />);
    }
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${N + 2} ${N + 2}`}
      role="img"
      aria-label="Membership QR code"
      style={{ color: "var(--qr-fg, #10241c)" }}
      shapeRendering="crispEdges"
    >
      <rect x="-1" y="-1" width={N + 2} height={N + 2} fill="var(--qr-bg, #fff)" />
      {modules}
      <Finder x={0} y={0} />
      <Finder x={N - 7} y={0} />
      <Finder x={0} y={N - 7} />
    </svg>
  );
}
