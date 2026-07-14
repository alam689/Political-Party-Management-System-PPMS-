/* Stylised party emblem — red/green split disc, black cog ring, gold rice
   sheaf and a white star. Scales cleanly from favicon to hero size. */

function starPoints(cx, cy, outer, inner, points = 5) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (-90 + i * (180 / points)) * (Math.PI / 180);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

export default function PartyLogo({ size = 40, ring = true, title = "Party emblem" }) {
  const teeth = Array.from({ length: 10 }, (_, i) => i * 36);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id="ppmsDisc">
          <circle cx="50" cy="50" r="47" />
        </clipPath>
      </defs>

      {/* red top / green bottom flag field */}
      <g clipPath="url(#ppmsDisc)">
        <rect x="0" y="0" width="100" height="50" fill="#e30613" />
        <rect x="0" y="50" width="100" height="50" fill="#0a7d3b" />
      </g>

      {/* light-green outer ring */}
      {ring && (
        <circle cx="50" cy="50" r="46.5" fill="none" stroke="#9ccc65" strokeWidth="4.5" />
      )}

      {/* cog teeth */}
      <g fill="#111417">
        {teeth.map((a) => (
          <rect key={a} x="46" y="16.5" width="8" height="13" rx="1.4"
            transform={`rotate(${a} 50 50)`} />
        ))}
      </g>
      {/* cog ring (centre hole shows the flag colours through) */}
      <circle cx="50" cy="50" r="20.5" fill="none" stroke="#111417" strokeWidth="11" />

      {/* gold rice sheaf rising through the hole */}
      <g stroke="#f2b705" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M50 47 C 50 38 50 30 50 21" />
        <path d="M50 40 C 46 34 43 30 42 25" />
        <path d="M50 40 C 54 34 57 30 58 25" />
        <path d="M50 35 C 47 31 45 28 44 24" />
        <path d="M50 35 C 53 31 55 28 56 24" />
      </g>

      {/* white star */}
      <polygon points={starPoints(50, 15, 7, 2.9)} fill="#ffffff" />
    </svg>
  );
}
