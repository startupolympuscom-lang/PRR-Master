import type { Damage } from "./types";

export const DAMAGE_COLORS: Record<Damage["type"], string> = { R: "#c43c2c", B: "#d97706", C: "#7c3aed" };

export const DAMAGE_TYPES: { key: Damage["type"]; fr: string; ar: string; color: string }[] = [
  { key: "R", fr: "Rayures", ar: "خدوش", color: DAMAGE_COLORS.R },
  { key: "B", fr: "Bosses", ar: "انتفاخ", color: DAMAGE_COLORS.B },
  { key: "C", fr: "Cassures", ar: "كسور", color: DAMAGE_COLORS.C },
];
