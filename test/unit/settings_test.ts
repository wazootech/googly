import { expect, test } from "bun:test";
import { clampSetting, RANGES } from "../../src/settings.ts";

test("clampSetting keeps values inside the slider's range", () => {
  expect(clampSetting("width", 500)).toBe(RANGES.width[1]);
  expect(clampSetting("tilt", -90)).toBe(-45);
  expect(clampSetting("gap", 19.2)).toBe(19.2);
});
