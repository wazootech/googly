import { toConfig } from "../geometry.ts";
import type { EyeSettings } from "../settings.ts";
import { Area } from "./area.ts";
import { checkFit } from "./fit.ts";
import {
  colorAt,
  inkBounds,
  mainColors,
  type Raster,
  type Rgb,
} from "./raster.ts";

const LIGHT_EYES = "#fffaf0";
const DARK_EYES = "#1f1b14";
/** Shape of the suggested eyes, as shares of their height. */
const WIDTH = 0.56;
const GAP = 1.22;
const TRAVEL = 0.38;

/** Relative luminance, as WCAG defines it. */
function luminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** eyeColorOn picks light eyes, or dark ones where light ones would vanish. */
export function eyeColorOn(color: Rgb): string {
  return 1.01 / (luminance(color) + 0.05) >= 1.7 ? LIGHT_EYES : DARK_EYES;
}

/** Finds the spot nearest the middle where eyes of one size have room to move. */
function findSpot(
  area: Area,
  height: number,
  middle: { x: number; y: number },
) {
  const halfWidth = height * (WIDTH / 2 + TRAVEL);
  const halfHeight = height * (0.5 + TRAVEL * 0.35);
  let best: { x: number; y: number; cost: number } | null = null;
  // Even steps outward from the center line, which wins unless far better.
  for (let step = -10; step <= 10; step++) {
    const x = middle.x + step * height * 0.25;
    for (let y = halfHeight; y < middle.y * 2; y++) {
      const cost = Math.abs(x - middle.x) * 3 + Math.abs(y - middle.y);
      if (best && best.cost <= cost) continue;
      const half = (height * GAP) / 2;
      if (!area.holds(x - half, y, halfWidth, halfHeight)) continue;
      if (area.holds(x + half, y, halfWidth, halfHeight)) best = { x, y, cost };
    }
  }
  return best;
}

/** Lowers the movement until the eyes stay on one color. */
function calm(raster: Raster, settings: EyeSettings): EyeSettings {
  const box = { x: 0, y: 0, width: raster.width, height: raster.height };
  let { travel } = settings;
  for (let tries = 0; tries < 8; tries++) {
    const config = toConfig({ ...settings, travel }, box);
    if (checkFit(raster, box, config) !== "crosses when moving") break;
    travel *= 0.75;
  }
  return { ...settings, travel };
}

/**
 * suggestEyes finds the largest eyes that fit on one color of the artwork, near
 * its middle. If nothing fits, it puts eyes in the middle.
 */
export function suggestEyes(raster: Raster): EyeSettings {
  const ink = inkBounds(raster);
  const middle = { x: ink.x + ink.width / 2, y: ink.y + ink.height / 2 };
  const pixels: Rgb[] = [];
  for (let y = 0; y < raster.height; y++) {
    for (let x = 0; x < raster.width; x++) {
      const color = colorAt(raster, x, y);
      if (color) pixels.push(color);
    }
  }
  const colors = mainColors(pixels)
    .slice(0, 6)
    .filter(({ count }) => count > pixels.length * 0.03);
  const areas = colors.map(({ color }) => ({
    color,
    area: new Area(raster, color),
  }));
  const unit = Math.max(raster.width, raster.height) / 100;
  const settings = (x: number, y: number, height: number, color: Rgb) => ({
    x: x / unit,
    y: y / unit,
    width: height * WIDTH,
    height,
    gap: height * GAP,
    round: 100,
    tilt: 0,
    lean: 0,
    color: eyeColorOn(color),
    travel: height * TRAVEL,
    blink: true,
  });
  for (let height = 22; height >= 5; height--) {
    const spots = areas
      .map(({ color, area }) => ({
        color,
        spot: findSpot(area, height * unit, middle),
      }))
      .sort((a, b) => (a.spot?.cost ?? Infinity) - (b.spot?.cost ?? Infinity));
    const [best] = spots;
    if (best?.spot) {
      const { color, spot } = best;
      return calm(raster, settings(spot.x, spot.y, height, color));
    }
  }
  const under = colorAt(raster, middle.x, middle.y) ?? [0, 0, 0];
  return settings(middle.x, middle.y, 14, under);
}
