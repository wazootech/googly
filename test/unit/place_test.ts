import { expect, test } from "bun:test";
import { checkFit } from "../../src/art/fit.ts";
import { eyeColorOn, suggestEyes } from "../../src/art/place.ts";
import type { Rgb } from "../../src/art/raster.ts";
import { toConfig } from "../../src/geometry.ts";
import { paint } from "./pictures.ts";

const ORANGE: Rgb = [255, 152, 0];
const BLUE: Rgb = [20, 40, 200];
const box = { x: 0, y: 0, width: 200, height: 200 };

test("suggested eyes sit on one color, on the center line, with room to move", () => {
  // A blue top half and an orange bottom half, inside a clear margin.
  const raster = paint(200, 200, (x, y) =>
    x < 20 || x >= 180 || y < 10 || y >= 190 ? null : y < 120 ? BLUE : ORANGE,
  );
  const eyes = suggestEyes(raster);
  expect(eyes.x).toBeCloseTo(50, 0);
  expect(checkFit(raster, box, toConfig(eyes, box))).toBe("fits");
});

test("art with no room still gets eyes in its middle", () => {
  const stripes = paint(100, 100, (x) => (x % 4 < 2 ? BLUE : ORANGE));
  const eyes = suggestEyes(stripes);
  expect([eyes.x, eyes.y]).toEqual([50, 50]);
  const clear = suggestEyes(paint(100, 100, () => null));
  expect([clear.x, clear.y]).toEqual([50, 50]);
});

test("eyes are dark only where light ones would vanish", () => {
  expect(eyeColorOn(ORANGE)).toBe("#fffaf0");
  expect(eyeColorOn([0, 0, 0])).toBe("#fffaf0");
  expect(eyeColorOn([255, 255, 255])).toBe("#1f1b14");
  expect(eyeColorOn([255, 229, 153])).toBe("#1f1b14");
});

test("checkFit tells resting eyes from moving ones", () => {
  const raster = paint(200, 200, (_x, y) => (y < 100 ? BLUE : ORANGE));
  const eyes = {
    ...suggestEyes(raster),
    x: 50,
    height: 20,
    width: 10,
    gap: 24,
  };
  const fit = (y: number, travel: number) =>
    checkFit(raster, box, toConfig({ ...eyes, y, travel }, box));
  expect(fit(75, 0)).toBe("fits");
  expect(fit(62, 0)).toBe("fits");
  expect(fit(62, 15)).toBe("crosses when moving");
  expect(fit(50, 0)).toBe("crosses");
  expect(fit(99, 0)).toBe("crosses");
});

test("in a tight space, suggested eyes move less rather than cross an edge", () => {
  for (let gap = 14; gap <= 40; gap += 3) {
    const raster = paint(256, 64, (_x, y) => (y < gap ? ORANGE : BLUE));
    const strip = { x: 0, y: 0, width: 256, height: 64 };
    const eyes = suggestEyes(raster);
    expect(checkFit(raster, strip, toConfig(eyes, strip))).toBe("fits");
  }
});

test("eyes on a plain square are as large as allowed, in its middle", () => {
  const eyes = suggestEyes(paint(200, 200, () => ORANGE));
  expect(eyes).toMatchObject({ x: 50, height: 22, blink: true });
  expect(eyes.y).toBeCloseTo(50, 0);
  expect(eyes.width / eyes.height).toBeCloseTo(0.56);
  expect(eyes.gap / eyes.height).toBeCloseTo(1.22);
  expect(eyes.travel).toBeCloseTo(22 * 0.38);
});

test("eyes move off the center line when only one side has room", () => {
  const raster = paint(200, 200, (x) =>
    x < 90 && x % 4 < 2 ? BLUE : x < 90 ? [255, 255, 255] : ORANGE,
  );
  const eyes = suggestEyes(raster);
  expect(eyes.x).toBeGreaterThan(60);
  expect(checkFit(raster, box, toConfig(eyes, box))).toBe("fits");
});

test("a thin line beside an eye makes it move less", () => {
  // Too thin to rule out the spot, but an eye that slid over it would show.
  const raster = paint(200, 200, (x) => (x === 98 ? BLUE : ORANGE));
  const eyes = suggestEyes(raster);
  expect(eyes.height).toBe(22);
  expect(eyes.travel).toBeLessThan(22 * 0.38);
  expect(eyes.travel).toBeGreaterThan(1);
  expect(checkFit(raster, box, toConfig(eyes, box))).toBe("fits");
});
