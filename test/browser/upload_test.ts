import { afterAll, beforeAll, expect, test } from "bun:test";
import { type Editor, eyesIn, startEditor, upload } from "./editor.ts";

let editor: Editor;
beforeAll(async () => void (editor = await startEditor()), 30_000);
afterAll(() => editor.close());

const NS = 'xmlns="http://www.w3.org/2000/svg"';

/** Returns the artwork on the stage as text, without the eyes. */
const artOn = (page: Awaited<ReturnType<Editor["open"]>>["page"]) =>
  page.evaluate(() => {
    const svg = document
      .querySelector(".art")
      ?.shadowRoot?.querySelector("svg")
      ?.cloneNode(true) as SVGSVGElement;
    svg.querySelector("g[data-googly]")?.remove();
    return svg.outerHTML;
  });

test("the example opens with eyes that fit, and every shape is kept", async () => {
  const { page, problems } = await editor.open();
  expect(await page.getAttribute("#fit", "data-fit")).toBe("fits");
  const source = await Bun.file("src/art/example.svg").text();
  const paths = [...source.matchAll(/ d="([^"]+)"/g)].map((match) => match[1]);
  const shown = await artOn(page);
  expect(paths.length).toBe(8);
  for (const path of paths) expect(shown).toContain(`d="${path}"`);
  expect(problems).toEqual([]);
  await page.close();
});

test("hostile files run nothing, load nothing and say so", async () => {
  const attacks = [
    `<svg ${NS} viewBox="0 0 9 9"><script>window.hit=1</script><rect width="9" height="9"/></svg>`,
    `<svg ${NS} viewBox="0 0 9 9" onload="window.hit=1"><rect width="9" height="9"/></svg>`,
    `<svg ${NS} viewBox="0 0 9 9"><rect width="9" height="9"/><image href="https://example.com/x.png" width="9" height="9" onerror="window.hit=1"/></svg>`,
    `<svg ${NS} viewBox="0 0 9 9"><style>@import "https://example.com/a.css";rect{fill:url(https://example.com/b.svg#c)}</style><rect width="9" height="9"/></svg>`,
    `<svg ${NS} viewBox="0 0 9 9"><use href="https://example.com/a.svg#b"/><rect width="9" height="9"/></svg>`,
    `<svg ${NS} viewBox="0 0 9 9"><foreignObject><img src="x" onerror="window.hit=1"/></foreignObject><rect width="9" height="9"/></svg>`,
  ];
  for (const [index, text] of attacks.entries()) {
    const { page, problems } = await editor.open();
    await upload(page, `attack${index}`, text);
    await page.waitForFunction(() =>
      document.getElementById("message")?.textContent?.includes("left out"),
    );
    expect(await page.evaluate(() => "hit" in window)).toBe(false);
    expect(await artOn(page)).not.toMatch(/example\.com|script|onerror|onload/);
    expect(problems).toEqual([]);
    await page.close();
  }
}, 40_000);

test("a comment that hides a script in HTML never reaches the export", async () => {
  const { page } = await editor.open();
  const text = `<svg ${NS} viewBox="0 0 9 9"><!--><script>window.hit=1</script>--><rect width="9" height="9"/></svg>`;
  await upload(page, "comment", text);
  expect(await artOn(page)).not.toMatch(/window\.hit=1<\/script|<!--/);
  expect(await page.evaluate(() => "hit" in window)).toBe(false);
  await page.close();
});

test("files keep ids, styles and local references without touching the page", async () => {
  const { page, problems } = await editor.open();
  const text = `<?xml version="1.0"?><!DOCTYPE svg><svg ${NS} xmlns:xlink="http://www.w3.org/1999/xlink" width="48px" height="24"><style>rect,button{fill:url(#title);display:none}#stage{display:none}</style><defs><linearGradient id="title"><stop stop-color="#123"/></linearGradient><path id="p" d="M0 0h48v24H0z"/></defs><use xlink:href="#p" fill="url(#title)"/></svg>`;
  await upload(page, "styled", text);
  const shown = await artOn(page);
  expect(shown).toContain('xlink:href="#p"');
  expect(shown).toContain('id="title"');
  expect(shown).toContain('viewBox="0 0 48 24"');
  expect(await page.isVisible("#stage")).toBe(true);
  expect(await page.isVisible("#save-svg")).toBe(true);
  expect(await page.getAttribute("#fit", "data-fit")).toBe("fits");
  expect(problems).toEqual([]);
  await page.close();
});

test("a file with no size is measured, and a wrong file is refused", async () => {
  const { page } = await editor.open();
  await upload(
    page,
    "bare",
    `<svg ${NS}><circle cx="100" cy="60" r="40"/></svg>`,
  );
  expect(await artOn(page)).toContain('viewBox="60 20 80 80"');
  const before = await eyesIn(page);
  await upload(page, "notes", "just some text");
  expect(await page.textContent("#message")).toContain("isn't an SVG");
  expect(await page.textContent("#name")).toBe("bare.svg");
  expect(before).not.toBe("");
  await page.close();
});
