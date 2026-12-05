export const EDITOR_STEPS = [1, 2, 3, 4, 5] as const;
export type EditorStep = (typeof EDITOR_STEPS)[number];

export interface StepMeta {
  step: EditorStep;
  label: string;
  /** one-line hint shown in the panel header */
  hint: string;
}

export const STEP_META: Record<EditorStep, StepMeta> = {
  1: { step: 1, label: "Upload", hint: "Start with a straight-on photo of the front facade." },
  2: { step: 2, label: "Regions", hint: "Mark walls, openings and details you want to redesign." },
  3: { step: 3, label: "Scale", hint: "Straighten the facade and set one real-world measurement." },
  4: { step: 4, label: "Design", hint: "Try materials on each region and compare designs." },
  5: { step: 5, label: "Estimate", hint: "Quantities, rates and a transparent cost breakdown." },
};

export function isEditorStep(value: number): value is EditorStep {
  return (EDITOR_STEPS as readonly number[]).includes(value);
}
