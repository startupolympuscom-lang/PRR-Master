"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Imprimer", className = "btn btn-sun btn-sm" }: { label?: string; className?: string }) {
  return (
    <button onClick={() => window.print()} className={className}>
      <Printer size={14} /> {label}
    </button>
  );
}
