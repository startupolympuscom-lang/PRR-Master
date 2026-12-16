"use client";

import type { Damage } from "@/lib/types";
import { DAMAGE_COLORS } from "@/lib/damage";

/* The three outline views from the paper contract (top / front / side), with damage markers.
   Coordinates are stored normalised (0..1) per view so markers survive any rendering size. */

const VIEWS = {
  top: { w: 200, h: 110, label: "Dessus" },
  front: { w: 120, h: 110, label: "Face / arrière" },
  side: { w: 240, h: 100, label: "Profil" },
} as const;

function TopView() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="12" y="18" width="176" height="74" rx="30" />
      <path d="M58 22 L58 88 M142 22 L142 88" />
      <path d="M58 30 Q44 55 58 80 M142 30 Q156 55 142 80" />
      <path d="M100 22 L100 88" opacity=".6" />
      <rect x="20" y="8" width="26" height="10" rx="4" />
      <rect x="154" y="8" width="26" height="10" rx="4" />
      <rect x="20" y="92" width="26" height="10" rx="4" />
      <rect x="154" y="92" width="26" height="10" rx="4" />
    </g>
  );
}
function FrontView() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M14 70 L14 46 Q16 36 28 34 L36 18 Q38 12 46 12 L74 12 Q82 12 84 18 L92 34 Q104 36 106 46 L106 70 Z" />
      <path d="M40 20 L80 20 L86 34 L34 34 Z" />
      <circle cx="30" cy="80" r="9" />
      <circle cx="90" cy="80" r="9" />
      <path d="M14 70 L106 70" />
    </g>
  );
}
function SideView() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M14 70 L14 54 Q16 46 30 44 L70 40 Q92 18 120 16 L160 16 Q180 18 196 38 L218 44 Q228 48 228 58 L228 70 L200 70 A16 16 0 0 0 168 70 L74 70 A16 16 0 0 0 42 70 Z" />
      <path d="M78 40 Q98 24 122 22 L156 22 Q172 24 186 40 Z" />
      <path d="M134 22 L134 40" />
      <circle cx="58" cy="72" r="13" />
      <circle cx="184" cy="72" r="13" />
    </g>
  );
}

const TYPE_STYLE = DAMAGE_COLORS;

export function DamageView({
  view,
  damages,
  onAdd,
  onRemove,
  previous = [],
  className = "",
  compact = false,
}: {
  view: keyof typeof VIEWS;
  damages: Damage[];
  previous?: Damage[];
  onAdd?: (x: number, y: number) => void;
  onRemove?: (id: string) => void;
  className?: string;
  compact?: boolean;
}) {
  const v = VIEWS[view];
  const mine = damages.filter((d) => d.view === view);
  const prev = previous.filter((d) => d.view === view);
  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${v.w} ${v.h}`}
        className={`w-full ${onAdd ? "cursor-crosshair" : ""}`}
        onClick={(e) => {
          if (!onAdd) return;
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          onAdd((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        }}
      >
        {view === "top" ? <TopView /> : view === "front" ? <FrontView /> : <SideView />}
        {prev.map((d) => (
          <g key={`p${d.id}`} transform={`translate(${d.x * v.w} ${d.y * v.h})`} opacity="0.45">
            <circle r="7" fill="#8a877f" />
            <text y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="white">{d.type}</text>
          </g>
        ))}
        {mine.map((d, i) => (
          <g
            key={d.id}
            transform={`translate(${d.x * v.w} ${d.y * v.h})`}
            onClick={(e) => {
              if (!onRemove) return;
              e.stopPropagation();
              onRemove(d.id);
            }}
            className={onRemove ? "cursor-pointer" : ""}
          >
            <circle r={compact ? 6 : 8} fill={TYPE_STYLE[d.type]} stroke="white" strokeWidth="1.5" />
            <text y={compact ? 3 : 3.5} textAnchor="middle" fontSize={compact ? 7 : 9} fontWeight="700" fill="white">
              {d.type}
            </text>
            {!compact && (
              <text x="11" y="-7" fontSize="7" fill="currentColor" opacity=".7">
                {i + 1}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DamageSheet({ damages, previous, compact = true }: { damages: Damage[]; previous?: Damage[]; compact?: boolean }) {
  return (
    <div className="grid grid-cols-[1.6fr_1fr] items-center gap-x-3 gap-y-1">
      <DamageView view="top" damages={damages} previous={previous} compact={compact} />
      <DamageView view="front" damages={damages} previous={previous} compact={compact} />
      <DamageView view="side" damages={damages} previous={previous} compact={compact} className="col-span-2 mx-auto w-[75%]" />
    </div>
  );
}
