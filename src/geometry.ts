import type { EyeConfig } from "./eyes/draw.ts";
import type { EyeSettings } from "./settings.ts";

/** Box is a rectangle in an SVG's own units. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** unitOf returns how many SVG units one percent of the artwork is. */
export function unitOf(box: Box): number {
  return Math.max(box.width, box.height) / 100;
}

/** Rounds to five significant digits, to keep exported files readable. */
const tidy = (value: number) => Number(value.toPrecision(5));

/** toConfig turns the person's settings into the units of one SVG. */
export function toConfig(settings: EyeSettings, box: Box): EyeConfig {
  const unit = unitOf(box);
  const shorter = Math.min(settings.width, settings.height);
  return {
    x: tidy(box.x + settings.x * unit),
    y: tidy(box.y + settings.y * unit),
    width: tidy(settings.width * unit),
    height: tidy(settings.height * unit),
    gap: tidy(settings.gap * unit),
    corner: tidy((settings.round / 100) * (shorter / 2) * unit),
    tilt: settings.tilt,
    lean: settings.lean,
    color: settings.color,
    travelX: tidy(settings.travel * unit),
    travelY: tidy(settings.travel * 0.35 * unit),
    turn: tidy(Math.min(6, settings.travel)),
    reach: tidy(33 * unit),
    blink: settings.blink,
  };
}
