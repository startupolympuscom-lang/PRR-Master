/* Line-art side profiles in brand colours, used whenever a car has no photo yet. */

type Shape = {
  body: string;
  glass: string;
  pillars: string;
  wheels: [number, number];
  r: number;
  belt: [number, number, number];
  head: [number, number];
  tail: [number, number];
};

const GROUND = 126;

const SHAPES: Record<string, Shape> = {
  sedan: {
    body: "M34 116 C30 104 30 94 40 88 L108 80 C130 60 152 46 186 43 L248 43 C270 44 286 56 304 76 L352 82 C368 85 374 94 374 104 L372 116 L336 116 A31 31 0 0 0 274 116 L126 116 A31 31 0 0 0 64 116 Z",
    glass: "M122 79 C142 60 160 51 188 50 L244 50 C262 51 276 60 290 76 Z",
    pillars: "M210 50 L206 78",
    wheels: [95, 305],
    r: 25,
    belt: [52, 94, 360],
    head: [356, 88],
    tail: [38, 92],
  },
  hatch: {
    body: "M44 116 C40 100 40 86 46 72 C52 60 70 52 92 50 L118 48 C138 40 160 38 196 38 L238 38 C262 40 282 56 300 76 L346 82 C362 85 368 94 368 104 L366 116 L334 116 A30 30 0 0 0 274 116 L136 116 A30 30 0 0 0 76 116 Z",
    glass: "M60 74 C64 64 76 58 96 56 L120 55 C140 47 162 45 196 45 L234 45 C254 47 270 60 284 76 Z",
    pillars: "M138 50 L132 76 M206 45 L204 76",
    wheels: [106, 304],
    r: 24,
    belt: [52, 94, 352],
    head: [352, 88],
    tail: [46, 84],
  },
  suv: {
    body: "M32 112 C28 98 28 80 34 66 C38 54 50 46 70 44 L120 40 C140 30 162 28 200 28 L252 28 C274 30 290 44 306 66 L352 74 C368 78 374 88 374 100 L372 112 L340 112 A34 34 0 0 0 272 112 L130 112 A34 34 0 0 0 62 112 Z",
    glass: "M46 66 C50 56 60 51 76 50 L122 47 C142 38 162 36 200 36 L248 36 C266 38 280 50 292 66 Z",
    pillars: "M134 45 L130 66 M212 36 L210 66",
    wheels: [96, 306],
    r: 29,
    belt: [40, 86, 360],
    head: [356, 82],
    tail: [36, 72],
  },
  van: {
    body: "M30 114 L28 40 C28 30 36 24 48 24 L262 24 C282 24 296 34 310 54 L330 76 L356 82 C370 86 374 94 374 104 L372 114 L338 114 A31 31 0 0 0 276 114 L124 114 A31 31 0 0 0 62 114 Z",
    glass: "M40 58 L40 38 C40 34 44 32 48 32 L256 32 C272 32 284 40 294 54 L312 76 L40 76 Z",
    pillars: "M110 32 L110 76 M190 32 L190 76 M258 32 L262 76",
    wheels: [93, 307],
    r: 26,
    belt: [36, 90, 362],
    head: [358, 88],
    tail: [32, 84],
  },
};

export function CarArt({
  body = "sedan",
  tone = "light",
  className = "",
  title,
}: {
  body?: string;
  tone?: "light" | "dark";
  className?: string;
  title?: string;
}) {
  const s = SHAPES[body] ?? SHAPES.sedan;
  const stroke = tone === "dark" ? "#f3f1ec" : "#0b0b0c";
  const fill = tone === "dark" ? "#141416" : "#ffffff";
  const glass = tone === "dark" ? "#26262b" : "#ebe8e1";
  return (
    <svg viewBox="0 0 400 150" className={className} role="img" aria-label={title ?? "Véhicule"}>
      <ellipse cx="200" cy={GROUND + 4} rx="178" ry="6" fill={tone === "dark" ? "#000" : "#0b0b0c"} opacity={tone === "dark" ? 0.5 : 0.08} />
      <path d={s.body} fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={s.glass} fill={glass} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={s.pillars} stroke={stroke} strokeWidth="5" strokeLinecap="round" />
      <line x1={s.belt[0]} y1={s.belt[1]} x2={s.belt[2]} y2={s.belt[1]} stroke="#ffc914" strokeWidth="3" />
      <rect x={s.head[0]} y={s.head[1]} width="14" height="5" rx="2" fill="#ffc914" />
      <rect x={s.tail[0]} y={s.tail[1]} width="8" height="9" rx="2" fill={stroke} />
      {s.wheels.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={GROUND - s.r + 2} r={s.r} fill={stroke} />
          <circle cx={cx} cy={GROUND - s.r + 2} r={s.r * 0.52} fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx={cx} cy={GROUND - s.r + 2} r={s.r * 0.16} fill="#ffc914" />
        </g>
      ))}
    </svg>
  );
}

export function CarVisual({
  photoId,
  body,
  alt,
  tone = "light",
  className = "",
}: {
  photoId: string | null;
  body: string;
  alt: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  if (photoId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/photos/${photoId}`} alt={alt} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`flex h-full w-full items-center justify-center px-6 ${className}`}>
      <CarArt body={body} tone={tone} title={alt} className="w-full max-w-[420px]" />
    </div>
  );
}
