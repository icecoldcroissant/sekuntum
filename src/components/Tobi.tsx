/** Tobi, the pipe-cleaner octopus who helps make every bouquet. */
const RED = "#A3172E";
const INK = "#231C20";

const ARMS: { d: string; colour: string }[] = [
  { d: "M150 242 C118 280 92 300 84 336 C78 360 100 372 110 354", colour: RED },
  { d: "M168 252 C158 300 140 328 150 358 C158 380 180 372 175 354", colour: INK },
  { d: "M190 258 C190 302 180 338 194 368 C202 384 220 374 212 358", colour: RED },
  { d: "M212 258 C216 302 226 336 212 366 C204 384 186 376 194 360", colour: INK },
  { d: "M234 252 C246 298 264 328 256 358 C250 380 228 372 234 354", colour: RED },
  { d: "M252 242 C284 280 310 300 318 336 C324 360 302 372 292 354", colour: INK },
  { d: "M128 214 C92 200 70 172 78 142 C82 126 100 128 98 144", colour: INK },
  { d: "M274 214 C306 204 322 180 318 150", colour: RED },
];

export function Tobi({ size = 320, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Tobi, a red and black pipe-cleaner octopus, waving and holding a pink flower"
    >
      <ellipse cx="202" cy="384" rx="120" ry="10" fill="#F3D3DD" />
      <path d="M322 152 L330 72" stroke="#4F7A2E" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M326 112 C342 102 352 108 350 118 C340 122 332 118 326 112" fill="#8DBB5A" />
      {[
        [331, 52],
        [351, 66],
        [343, 89],
        [318, 89],
        [311, 66],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="15" fill="#EE91B3" />
      ))}
      <circle cx="331" cy="71" r="10" fill="#F2C53D" />
      {ARMS.map((arm) => (
        <g key={arm.d}>
          <path d={arm.d} stroke={arm.colour} strokeWidth="17" strokeLinecap="round" fill="none" />
          <path
            d={arm.d}
            stroke="rgba(255,255,255,.26)"
            strokeWidth="11"
            strokeDasharray="1 7"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      ))}
      <ellipse cx="201" cy="160" rx="98" ry="104" fill={RED} />
      <ellipse
        cx="201"
        cy="160"
        rx="98"
        ry="104"
        fill="none"
        stroke="rgba(255,255,255,.22)"
        strokeWidth="10"
        strokeDasharray="1 8"
        strokeLinecap="round"
      />
      <ellipse cx="168" cy="98" rx="22" ry="12" fill="rgba(255,255,255,.26)" transform="rotate(-25 168 98)" />
      <ellipse cx="166" cy="176" rx="15" ry="18" fill={INK} />
      <ellipse cx="236" cy="176" rx="15" ry="18" fill={INK} />
      <circle cx="171" cy="168" r="5.5" fill="#fff" />
      <circle cx="241" cy="168" r="5.5" fill="#fff" />
      <ellipse cx="138" cy="206" rx="16" ry="9" fill="#F7A9C2" />
      <ellipse cx="264" cy="206" rx="16" ry="9" fill="#F7A9C2" />
      <path d="M188 207 Q201 220 214 207" stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <circle cx="318" cy="154" r="11" fill={RED} />
    </svg>
  );
}
