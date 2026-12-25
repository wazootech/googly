/**
 * EyeSettings is what the person chooses. Lengths and positions are percentages
 * of the artwork's longer side, so the same settings suit any size of file.
 */
export interface EyeSettings {
  /** Middle of the pair, from the artwork's left and top edges. */
  x: number;
  y: number;
  /** Size of one eye. */
  width: number;
  height: number;
  /** Distance between the centers of the two eyes. */
  gap: number;
  /** Corner roundness, from 0 (square) to 100 (fully round). */
  round: number;
  /** Mirrored angle of each eye in degrees. Positive leans the tops inward. */
  tilt: number;
  /** Angle of both eyes together, in degrees. */
  lean: number;
  /** Color of the eyes, as #rrggbb. */
  color: string;
  /** Furthest the pair slides while looking around. 0 keeps it still. */
  travel: number;
  /** Whether the eyes blink. */
  blink: boolean;
}

/** NumberSetting names a setting that has a slider. */
export type NumberSetting = Exclude<keyof EyeSettings, "color" | "blink">;

/** RANGES holds the lowest value, highest value and step of each slider. */
export const RANGES: Record<NumberSetting, readonly [number, number, number]> =
  {
    x: [0, 100, 0.1],
    y: [0, 100, 0.1],
    width: [1, 40, 0.1],
    height: [1, 50, 0.1],
    gap: [1, 90, 0.1],
    round: [0, 100, 1],
    tilt: [-45, 45, 1],
    lean: [-45, 45, 1],
    travel: [0, 15, 0.1],
  };

/** clampSetting keeps a value inside its slider's range. */
export function clampSetting(name: NumberSetting, value: number): number {
  const [low, high] = RANGES[name];
  return Math.min(high, Math.max(low, value));
}
