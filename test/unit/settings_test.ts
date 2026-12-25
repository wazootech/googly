import { expect, test } from "bun:test";
import { gazeToward } from "../../src/eyes/draw.ts";
import { toConfig } from "../../src/geometry.ts";
import {
  clampSetting,
  type EyeSettings,
  RANGES,
  withShape,
  withSize,
} from "../../src/settings.ts";

const settings: EyeSettings = {
  x: 50,
  y: 70,
  width: 8,
  height: 16,
  gap: 20,
  round: 100,
  tilt: 0,
  lean: 0,
  color: "#fffaf0",
  travel: 5,
  blink: true,
};

test("clampSetting keeps values inside the slider's range", () => {
  expect(clampSetting("width", 500)).toBe(RANGES.width[1]);
  expect(clampSetting("tilt", -90)).toBe(-45);
  expect(clampSetting("gap", 19.2)).toBe(19.2);
});

test("toConfig scales to the longer side and keeps the file's origin", () => {
  const config = toConfig(settings, { x: -12, y: 100, width: 24, height: 12 });
  expect(config).toMatchObject({ x: 0, y: 116.8, width: 1.92, height: 3.84 });
  expect(config.corner).toBeCloseTo(config.width / 2);
  expect(config.travelX).toBeCloseTo(1.2);
});

test("withSize keeps the proportions of the pair", () => {
  const bigger = withSize(settings, 24);
  expect(bigger).toMatchObject({ width: 12, height: 24, gap: 30, x: 50 });
});

test("withShape keeps the place and the area", () => {
  const shape = { width: 1, gap: 1.5, round: 50, tilt: 3, lean: 4 };
  const next = withShape(settings, shape);
  expect(next.width * next.height).toBeCloseTo(8 * 16);
  expect(next.gap).toBeCloseTo(next.height * 1.5);
  expect(next).toMatchObject({ x: 50, y: 70, round: 50, tilt: 3, lean: 4 });
});

test("the pair turns to point at the pointer, and is level straight across", () => {
  const config = toConfig(settings, { x: 0, y: 0, width: 100, height: 100 });
  expect(gazeToward(config, 1, 0)).toEqual({ x: 5, y: 0, turn: 0 });
  // Down and to the right: the right eye drops, which is a positive turn.
  expect(gazeToward(config, 0.6, 0.6).turn).toBeGreaterThan(0);
  expect(gazeToward(config, -0.6, 0.6).turn).toBeLessThan(0);
});
