"use client";

import { useEffect, useRef, useState } from "react";

/** Renders an A4 document (794px wide) scaled down to fit its container. */
export function ScaledDoc({ children, width = 794 }: { children: React.ReactNode; width?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState<number>();
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (!outer.current || !inner.current) return;
      const s = Math.min(1, outer.current.clientWidth / width);
      setScale(s);
      setH(inner.current.scrollHeight * s);
    });
    if (outer.current) ro.observe(outer.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={outer} className="print-reset w-full overflow-hidden" style={{ height: h }}>
      <div ref={inner} className="print-reset" style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}
