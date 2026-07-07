import baseline from "./baseline.v1.json";

/**
 * Versioned prompt-block module. The committed baseline JSON is the source
 * of truth; bump the version by committing a new baseline file and updating
 * the import. Every job records the version used via BuiltPrompt.version.
 */

export type PresetId = "full_orbit" | "front_180_sweep" | "rear_to_front_reveal";
export type DurationS = 15 | 30;

export const PRESETS: { id: PresetId; label: string; description: string }[] = [
  {
    id: "full_orbit",
    label: "Full orbit",
    description: "One smooth 360 lap of the whole car.",
  },
  {
    id: "front_180_sweep",
    label: "Front 180 sweep",
    description: "Arc across the nose, three quarter to three quarter.",
  },
  {
    id: "rear_to_front_reveal",
    label: "Rear to front reveal",
    description: "Trail down the side and land on the hero front shot.",
  },
];

export const DURATIONS: DurationS[] = [15, 30];

export function isPresetId(value: string): value is PresetId {
  return value in baseline.presets;
}

export function isDuration(value: number): value is DurationS {
  return value === 15 || value === 30;
}

export interface BuiltPrompt {
  version: string;
  prompt: string;
  negativePrompt: string;
}

export function buildPrompt(preset: PresetId, durationS: DurationS): BuiltPrompt {
  const b = baseline.blocks;
  const movement = baseline.presets[preset].movement;
  const pace = baseline.durations[String(durationS) as "15" | "30"];

  const prompt = [
    movement,
    b.camera_motion,
    b.subject_lock,
    b.scene_lock,
    b.reflection_safety,
    b.plate_safety,
    pace,
    b.quality,
  ].join(" ");

  return {
    version: baseline.version,
    prompt,
    negativePrompt: baseline.negative,
  };
}
