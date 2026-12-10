import type { LabeledOption } from "@/components/ui/LabeledDropdownField";

/** Carbonatgehalt codes (c0–c6). */
export const CARBONAT_OPTIONS: LabeledOption[] = [
  { code: "c0", label: "karbonatfrei" },
  { code: "c1", label: "sehr karbonatarm" },
  { code: "c2", label: "karbonatarm" },
  { code: "c3", label: "karbonathaltig" },
  { code: "c4", label: "karbonatreich" },
  { code: "c5", label: "karbonatreich" },
  { code: "c6", label: "extrem karbonatreich" },
  { code: "nb", label: "nicht bestimmt" },
];

/** Packungsdichte classes (Pd1–Pd5). */
export const PACKUNGSDICHTE_OPTIONS: LabeledOption[] = [
  { code: "Pd1", label: "sehr gering" },
  { code: "Pd2", label: "gering" },
  { code: "Pd3", label: "mittel" },
  { code: "Pd4", label: "hoch" },
  { code: "Pd5", label: "sehr hoch" },
  { code: "nb", label: "nicht bestimmt" },
];

/** Feinwurzelintensität codes (Wf0–Wf6). */
export const FEINWURZELN_OPTIONS: LabeledOption[] = [
  { code: "Wf0", label: "keine Wurzeln" },
  { code: "Wf1", label: "sehr schwach" },
  { code: "Wf2", label: "schwach" },
  { code: "Wf3", label: "mittel" },
  { code: "Wf4", label: "stark" },
  { code: "Wf5", label: "sehr stark" },
  { code: "Wf6", label: "extrem stark bis Wurzelfilz" },
  { code: "nb", label: "nicht bestimmt" },
];
