/** Original technology-inspired hero graphic: layered peaks, a luminous summit and a signal network. */
export function HeroArt({ className }: { className?: string }) {
  const nodes: [number, number][] = [
    [90, 150],
    [170, 96],
    [262, 128],
    [350, 70],
    [430, 118],
    [118, 232],
    [392, 214],
  ];
  const links: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [1, 5],
    [2, 6],
    [4, 6],
    [0, 5],
  ];
  return (
    <svg viewBox="0 0 520 440" className={className} role="img" aria-label="Abstract illustration of a mountain peak radiating light above a network of connected nodes" fill="none">
      <defs>
        <radialGradient id="ha-glow" cx="260" cy="150" r="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" stopOpacity=".55" />
          <stop offset=".45" stopColor="#1677FF" stopOpacity=".18" />
          <stop offset="1" stopColor="#1677FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ha-p1" x1="260" y1="150" x2="260" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1677FF" />
          <stop offset="1" stopColor="#102C50" />
        </linearGradient>
        <linearGradient id="ha-p2" x1="130" y1="230" x2="130" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1E4A87" />
          <stop offset="1" stopColor="#0B2142" />
        </linearGradient>
        <linearGradient id="ha-p3" x1="400" y1="250" x2="400" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#17406F" />
          <stop offset="1" stopColor="#09182E" />
        </linearGradient>
        <linearGradient id="ha-beam" x1="260" y1="150" x2="260" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" stopOpacity=".7" />
          <stop offset="1" stopColor="#60A5FA" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="260" cy="150" r="190" fill="url(#ha-glow)" className="animate-beam" />

      {/* concentric signal arcs */}
      {[80, 130, 180].map((r) => (
        <path key={r} d={`M${260 - r} ${150 + r * 0.05} A${r} ${r} 0 0 1 ${260 + r} ${150 + r * 0.05}`} stroke="#60A5FA" strokeOpacity={0.22 - r / 1200} strokeWidth="1" strokeDasharray="2 6" />
      ))}

      {/* light beams */}
      <path d="M260 150 L200 0 H320 Z" fill="url(#ha-beam)" opacity=".35" className="animate-beam" />
      <path d="M260 150 L260 0" stroke="#60A5FA" strokeOpacity=".5" strokeWidth="1" />

      {/* network */}
      <g className="animate-drift">
        {links.map(([a, b], i) => (
          <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#60A5FA" strokeOpacity=".35" strokeWidth="1" />
        ))}
        {nodes.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="9" fill="#60A5FA" fillOpacity=".12" />
            <circle cx={x} cy={y} r="3.5" fill={i % 3 === 0 ? "#fff" : "#60A5FA"} />
          </g>
        ))}
      </g>

      {/* peaks */}
      <path d="M0 440 L130 232 L260 440 Z" fill="url(#ha-p2)" />
      <path d="M270 440 L400 250 L520 440 Z" fill="url(#ha-p3)" />
      <path d="M70 440 L260 150 L450 440 Z" fill="url(#ha-p1)" />
      <path d="M260 150 L330 258 L286 280 L260 238 L228 286 L190 262 Z" fill="#fff" fillOpacity=".14" />
      <path d="M260 150 L450 440 H330 L286 280 L330 258 Z" fill="#071426" fillOpacity=".28" />

      {/* summit light */}
      <circle cx="260" cy="150" r="16" fill="#60A5FA" fillOpacity=".25" />
      <circle cx="260" cy="150" r="6" fill="#fff" />
    </svg>
  );
}
