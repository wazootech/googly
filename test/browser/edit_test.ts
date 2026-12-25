import { afterAll, beforeAll, expect, test } from "bun:test";
import type { Page } from "playwright-core";
import { type Editor, eyesIn, startEditor, upload } from "./editor.ts";

let editor: Editor;
beforeAll(async () => void (editor = await startEditor()), 30_000);
afterAll(() => editor.close());

const value = async (page: Page, name: string) =>
  Number(await page.inputValue(`#type-${name}`));

/** Clicks an export button and returns the file it saves. */
async function save(page: Page, button: string): Promise<string> {
  const download = page.waitForEvent("download");
  await page.click(button);
  return Bun.file(await (await download).path()).text();
}

test("dragging moves the eyes, snaps to the center line and can be undone", async () => {
  const { page, problems } = await editor.open();
  const pair = await page.evaluate(() => {
    const eyes = document
      .querySelector(".art")
      ?.shadowRoot?.querySelector("g[data-googly]");
    const { x, y, width, height } =
      eyes?.getBoundingClientRect() ?? new DOMRect();
    return { x: x + width / 2, y: y + height / 2 };
  });
  const start = [await value(page, "x"), await value(page, "y")];
  const drag = async (dx: number, dy: number) => {
    await page.mouse.move(pair.x, pair.y);
    await page.mouse.down();
    await page.mouse.move(pair.x + dx, pair.y + dy, { steps: 4 });
  };
  await drag(3, -60);
  expect(await page.isVisible(".guide")).toBe(true);
  await page.mouse.up();
  expect(await page.isVisible(".guide")).toBe(false);
  expect(await value(page, "x")).toBe(start[0] ?? 0);
  expect(await value(page, "y")).toBeLessThan((start[1] ?? 0) - 5);
  await page.click("#undo");
  expect([await value(page, "x"), await value(page, "y")]).toEqual(start);
  await drag(80, 0);
  await page.mouse.up();
  expect(await value(page, "x")).toBeGreaterThan((start[0] ?? 0) + 5);
  expect(await page.getAttribute("#fit", "data-fit")).not.toBe("fits");
  expect(problems).toEqual([]);
  await page.close();
});

test("sliders, shapes and color change the eyes", async () => {
  const { page } = await editor.open();
  const width = await value(page, "width");
  const height = await value(page, "height");
  await page.fill("#type-size", String(height / 2));
  await page.press("#type-size", "Enter");
  expect(await value(page, "width")).toBeCloseTo(width / 2, 0);
  await page.click("#shapes button:has-text('Round')");
  expect(await value(page, "width")).toBe(await value(page, "height"));
  await page.fill("#type-gap", "9999");
  await page.press("#type-gap", "Enter");
  expect(await value(page, "gap")).toBe(90);
  await page.fill("#color", "#112233");
  expect(await save(page, "#save-svg")).toContain("fill:#112233");
  await page.close();
});

test("the exported page follows the pointer and rests when it leaves", async () => {
  const { page } = await editor.open();
  const html = await save(page, "#save-page");
  const shown = await editor.browser.newPage();
  const problems: string[] = [];
  shown.on("pageerror", (error) => problems.push(error.message));
  await shown.setContent(html);
  const eyes = () =>
    shown.evaluate(() =>
      (
        document.querySelector("g[data-googly]")?.getAttribute("transform") ??
        ""
      )
        .match(/-?[\d.]+(e-?\d+)?/g)
        ?.map(Number),
    );
  await shown.mouse.move(640, 300);
  const [restX = 0] = JSON.parse(
    `[${(await shown.getAttribute(".googly script", "data-eyes"))?.match(/"x":([\d.]+)/)?.[1]}]`,
  ) as number[];
  await shown.mouse.move(1270, 700);
  await shown.waitForTimeout(900);
  const [x = 0, , turn = 0] = (await eyes()) ?? [];
  expect(x).toBeGreaterThan(restX + 10);
  expect(turn).toBeGreaterThan(1);
  await shown.evaluate(() =>
    document.documentElement.dispatchEvent(new PointerEvent("pointerleave")),
  );
  await shown.waitForTimeout(1900);
  expect((await eyes())?.[0]).toBeCloseTo(restX, 0);
  expect(problems).toEqual([]);
  await shown.close();
  await page.close();
}, 15_000);

test("reduced motion keeps the exported eyes still", async () => {
  const { page } = await editor.open();
  const html = await save(page, "#save-page");
  const shown = await editor.browser.newPage({ reducedMotion: "reduce" });
  await shown.setContent(html);
  const eyes = () => shown.getAttribute("g[data-googly]", "transform");
  const before = await eyes();
  await shown.mouse.move(1270, 700);
  await shown.waitForTimeout(300);
  expect((await eyes())?.replace(/\.0+\b/g, "")).toBe(before ?? "");
  await shown.close();
  await page.close();
});

test("an exported SVG is valid XML and opens again with one pair of eyes", async () => {
  const { page } = await editor.open();
  const place = () =>
    Promise.all(["x", "y", "size"].map((n) => value(page, n)));
  const first = await place();
  const svg = await save(page, "#save-svg");
  const parsed = await page.evaluate((text) => {
    const xml = new DOMParser().parseFromString(text, "image/svg+xml");
    return [xml.documentElement.nodeName, xml.querySelectorAll("rect").length];
  }, svg);
  expect(parsed).toEqual(["svg", 2]);
  await upload(page, "again", svg);
  // The old eyes would get in the way of the suggestion if they stayed.
  expect(await place()).toEqual(first);
  expect((await save(page, "#save-svg")).match(/data-googly/g)).toHaveLength(1);
  expect(await eyesIn(page)).toContain("translate");
  await page.close();
});

test("the panel fits a phone without scrolling sideways", async () => {
  const { page } = await editor.open();
  await page.setViewportSize({ width: 360, height: 740 });
  const size = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.scrollHeight,
  ]);
  expect(size).toEqual([360, 740]);
  await page.close();
});
