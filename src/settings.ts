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

/** Shape is the part of the settings that gives eyes their character. */
export type Shape = Pick<EyeSettings, "round" | "tilt" | "lean"> & {
  /** Width and separation, as a share of the height. */
  width: number;
  gap: number;
};

/** SHAPES are the kinds of eyes to start from. */
export const SHAPES: Record<string, Shape> = {
  Classic: { width: 0.48, gap: 1.1, round: 100, tilt: 0, lean: 0 },
  Wide: { width: 0.56, gap: 1.22, round: 100, tilt: 0, lean: 0 },
  Round: { width: 1, gap: 1.45, round: 100, tilt: 0, lean: 0 },
  Squint: { width: 1.9, gap: 2.8, round: 100, tilt: 0, lean: 0 },
  Tilted: { width: 0.42, gap: 1.05, round: 100, tilt: 0, lean: 9 },
  Stern: { width: 0.5, gap: 1.2, round: 100, tilt: -18, lean: 0 },
};

/** withShape gives the eyes another shape and keeps their place and area. */
export function withShape(settings: EyeSettings, shape: Shape): EyeSettings {
  const { width, gap, ...angles } = shape;
  const height = Math.sqrt((settings.width * settings.height) / width);
  return {
    ...settings,
    ...angles,
    width: clampSetting("width", height * width),
    height: clampSetting("height", height),
    gap: clampSetting("gap", height * gap),
  };
}

/** withSize makes both eyes bigger or smaller, and spreads them to match. */
export function withSize(settings: EyeSettings, height: number): EyeSettings {
  const factor = height / settings.height;
  return {
    ...settings,
    width: clampSetting("width", settings.width * factor),
    height: clampSetting("height", height),
    gap: clampSetting("gap", settings.gap * factor),
  };
}
