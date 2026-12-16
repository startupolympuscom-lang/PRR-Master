"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="border-t border-ink/12">
      {items.map(([q, a], i) => (
        <div key={q} className="border-b border-ink/12">
          <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left">
            <span className="display-soft text-lg">{q}</span>
            <Plus className={`shrink-0 transition duration-300 ${open === i ? "rotate-45 text-sun-2" : ""}`} size={20} />
          </button>
          <div className={`grid transition-all duration-500 ${open === i ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"}`}>
            <p className="overflow-hidden leading-relaxed text-ink/65">{a}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
