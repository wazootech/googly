import { expect, test } from "bun:test";
import { checkFit, eyePoints } from "../../src/art/fit.ts";
import type { Rgb } from "../../src/art/raster.ts";
import { type EyeConfig, REST } from "../../src/eyes/draw.ts";
import { paint } from "./pictures.ts";

const config: EyeConfig = {
  x: 100,
  y: 50,
  width: 10,
  height: 30,
  gap: 40,
  corner: 0,
  tilt: 0,
  lean: 0,
  color: "#ffffff",
  travelX: 0,
  travelY: 0,
  turn: 0,
  reach: 30,
  blink: true,
};

/** Returns the left, top, right and bottom of one eye, in whole units. */
function edges(change: Partial<EyeConfig>, side: -1 | 1, gaze = REST) {
  const points = eyePoints({ ...config, ...change }, side, gaze);
  const x = points.map((point) => point.x);
  const y = points.map((point) => point.y);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map(
    Math.round,
  );
}

test("eyePoints covers each eye, wherever the gaze takes it", () => {
  expect(edges({}, -1)).toEqual([75, 35, 85, 65]);
  expect(edges({}, 1)).toEqual([115, 35, 125, 65]);
  expect(edges({}, 1, { x: 7, y: -4, turn: 0 })).toEqual([122, 31, 132, 61]);
});

test("eyePoints turns each eye, or the whole pair", () => {
  expect(edges({ tilt: 90 }, -1)).toEqual([65, 45, 95, 55]);
  // Leaning the pair a quarter turn puts the left eye on top.
  expect(edges({ lean: 90 }, -1)).toEqual([85, 25, 115, 35]);
  expect(edges({}, 1, { x: 0, y: 0, turn: 90 })).toEqual([85, 65, 115, 75]);
});

test("a positive tilt leans the tops inward", () => {
  const top = (side: -1 | 1) =>
    eyePoints({ ...config, width: 0.01, tilt: 20 }, side, REST).reduce(
      (highest, point) => (point.y < highest.y ? point : highest),
    ).x;
  expect(top(-1)).toBeGreaterThan(80 + 4);
  expect(top(1)).toBeLessThan(120 - 4);
});

test("round corners are not part of the eye", () => {
  const has = (corner: number, x: number, y: number) =>
    eyePoints({ ...config, corner }, 1, REST).some(
      (point) => Math.hypot(point.x - x, point.y - y) < 0.1,
    );
  expect([has(0, 115, 35), has(0, 125, 65)]).toEqual([true, true]);
  expect([has(5, 115, 35), has(5, 125, 65)]).toEqual([false, false]);
  expect([has(5, 120, 35), has(5, 115, 50)]).toEqual([true, true]);
});

test("checkFit allows for artwork that doesn't start at zero", () => {
  const [orange, blue]: Rgb[] = [
    [255, 152, 0],
    [20, 40, 200],
  ];
  // The eyes only fit in the lower right quarter.
  const raster = paint(200, 100, (x, y) =>
    x >= 100 && y >= 50 ? (orange ?? null) : (blue ?? null),
  );
  const box = { x: -100, y: 30, width: 200, height: 100 };
  expect(checkFit(raster, box, { ...config, x: 50, y: 105 })).toBe("fits");
  expect(checkFit(raster, box, { ...config, x: 50, y: 80 })).toBe("crosses");
  expect(checkFit(raster, box, { ...config, x: 0, y: 105 })).toBe("fits");
  expect(checkFit(raster, box, { ...config, x: -20, y: 105 })).toBe("crosses");
});
