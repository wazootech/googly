import { type Browser, chromium, type Page } from "playwright-core";

const SITE = "_site";

/** Editor is the built site, open in a real browser. */
export interface Editor {
  browser: Browser;
  url: string;
  /** Opens a new editor, and collects its errors and outside requests. */
  open(): Promise<{ page: Page; problems: string[] }>;
  close(): Promise<void>;
}

/** Reads the one block of headers that the site sends. */
async function siteHeaders(): Promise<Record<string, string>> {
  const lines = (await Bun.file(`${SITE}/_headers`).text()).split("\n");
  return Object.fromEntries(
    lines
      .filter((line) => line.startsWith("  "))
      .map((line) => {
        const colon = line.indexOf(":");
        return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
      }),
  );
}

/** startEditor serves _site/ with its real headers, and starts Chrome. */
export async function startEditor(): Promise<Editor> {
  const headers = await siteHeaders();
  const server = Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      const name = pathname === "/" ? "/index.html" : pathname;
      return new Response(Bun.file(SITE + name), { headers });
    },
  });
  const browser = await chromium.launch({ channel: "chrome" });
  const url = String(server.url);
  return {
    browser,
    url,
    async open() {
      const page = await browser.newPage({
        viewport: { width: 1200, height: 800 },
      });
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      page.on("request", (request) => {
        const target = request.url();
        if (!target.startsWith(url) && !/^(blob|data):/.test(target)) {
          problems.push(`outside request: ${target}`);
        }
      });
      await page.goto(url);
      await page.waitForSelector("#fit[data-fit]");
      return { page, problems };
    },
    async close() {
      await browser.close();
      await server.stop(true);
    },
  };
}

/** upload opens SVG text as if the person had picked a file. */
export async function upload(page: Page, name: string, text: string) {
  await page.setInputFiles("#file", {
    name: `${name}.svg`,
    mimeType: "image/svg+xml",
    buffer: Buffer.from(text),
  });
  await page.waitForFunction(
    (wanted) =>
      document.getElementById("name")?.textContent === `${wanted}.svg` ||
      document.getElementById("message")?.textContent !== "",
    name,
  );
}

/** eyesIn returns the position and turn of the eyes on the stage. */
export function eyesIn(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      document
        .querySelector(".art")
        ?.shadowRoot?.querySelector("g[data-googly]")
        ?.getAttribute("transform") ?? "",
  );
}
