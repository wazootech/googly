import { type EyeConfig, type Gaze, gazeToward, REST } from "../eyes/draw.ts";
import type { Box } from "../geometry.ts";
import {
  colorAt,
  colorDistance,
  mainColors,
  type Raster,
  type Rgb,
} from "./raster.ts";

/** Fit says whether the eyes stay on one color of the artwork. */
export type Fit = "fits" | "crosses when moving" | "crosses";

/** Share of an eye that may cross an edge before anyone would notice. */
const ALLOWED = 0.02;
const DIFFERENT = 70;
const DIRECTIONS = 16;
const RADIANS = Math.PI / 180;

/** eyePoints samples points inside one eye, in SVG units. */
export function eyePoints(
  config: EyeConfig,
  side: -1 | 1,
  gaze: Gaze,
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const tilt = -side * config.tilt * RADIANS;
  const turn = (config.lean + gaze.turn) * RADIANS;
  const halfWidth = config.width / 2;
  const halfHeight = config.height / 2;
  const steps = 14;
  for (let column = 0; column <= steps; column++) {
    for (let row = 0; row <= steps; row++) {
      const u = (column / steps) * config.width - halfWidth;
      const v = (row / steps) * config.height - halfHeight;
      const cornerX = Math.max(0, Math.abs(u) - (halfWidth - config.corner));
      const cornerY = Math.max(0, Math.abs(v) - (halfHeight - config.corner));
      if (Math.hypot(cornerX, cornerY) > config.corner + 1e-9) continue;
      const x =
        (side * config.gap) / 2 + u * Math.cos(tilt) - v * Math.sin(tilt);
      const y = u * Math.sin(tilt) + v * Math.cos(tilt);
      points.push({
        x: config.x + gaze.x + x * Math.cos(turn) - y * Math.sin(turn),
        y: config.y + gaze.y + x * Math.sin(turn) + y * Math.cos(turn),
      });
    }
  }
  return points;
}

/** checkFit looks at the eyes at rest and glancing in every direction. */
export function checkFit(raster: Raster, box: Box, config: EyeConfig): Fit {
  const colorsUnder = (side: -1 | 1, gaze: Gaze) =>
    eyePoints(config, side, gaze).map((point) =>
      colorAt(
        raster,
        ((point.x - box.x) / box.width) * raster.width,
        ((point.y - box.y) / box.height) * raster.height,
      ),
    );
  let worst = 0;
  for (const side of [-1, 1] as const) {
    const resting = colorsUnder(side, REST);
    const [main] = mainColors(resting.filter((color): color is Rgb => !!color));
    if (!main) return "crosses";
    const outside = (colors: (Rgb | null)[]) =>
      colors.filter(
        (color) => !color || colorDistance(color, main.color) > DIFFERENT,
      ).length / colors.length;
    if (outside(resting) > ALLOWED) return "crosses";
    for (let step = 0; step < DIRECTIONS; step++) {
      const angle = (step / DIRECTIONS) * 2 * Math.PI;
      const gaze = gazeToward(config, Math.cos(angle), Math.sin(angle));
      worst = Math.max(worst, outside(colorsUnder(side, gaze)));
    }
  }
  return worst > ALLOWED ? "crosses when moving" : "fits";
}
