import DOMPurify from "dompurify";

/** CleanSvg is an uploaded SVG that is safe to show and export. */
export interface CleanSvg {
  svg: SVGSVGElement;
  /** Whether scripts, outside links or embedded HTML were left out. */
  changed: boolean;
}

/** Matches url(...) unless it points inside the file or holds its own data. */
const OUTSIDE_URL = /url\(\s*["']?\s*(?!["'#\s]|data:)[^)]*\)?/gi;
const SAFE_LINK = /^\s*(#|data:image\/(png|jpe?g|gif|webp)[;,])/i;
const IMPORT = /@import[^;]*;?/gi;

const isLink = (name: string) => name === "href" || name === "xlink:href";

/**
 * cleanSvg parses text and drops everything that could run code or load
 * something from elsewhere. It returns null if the text holds no SVG.
 *
 * Always use its result, never the original text: a browser can read the same
 * text in two ways, and only this result has been checked.
 */
export function cleanSvg(text: string): CleanSvg | null {
  let changed = false;
  const purify = DOMPurify(window);
  purify.addHook("uponSanitizeAttribute", (_node, data) => {
    const outside = isLink(data.attrName)
      ? !SAFE_LINK.test(data.attrValue)
      : data.attrValue.search(OUTSIDE_URL) >= 0;
    if (outside) data.keepAttr = false;
    if (outside || data.attrName.startsWith("on")) changed = true;
  });
  purify.addHook("uponSanitizeElement", (_node, data) => {
    if (["script", "foreignobject", "iframe"].includes(data.tagName)) {
      changed = true;
    }
  });
  const clean = purify.sanitize(text, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ["use"],
    ADD_ATTR: ["href"],
    // Links would navigate away from the editor.
    FORBID_TAGS: ["a"],
    // Artwork is shown in a shadow root, so its ids can't clash with the page.
    SANITIZE_DOM: false,
    RETURN_DOM_FRAGMENT: true,
  });
  const svg = clean?.querySelector("svg");
  if (!svg) return null;
  for (const style of svg.querySelectorAll("style")) {
    const before = style.textContent ?? "";
    const after = before.replace(IMPORT, "").replace(OUTSIDE_URL, "none");
    if (after === before) continue;
    style.textContent = after;
    changed = true;
  }
  return { svg: document.importNode(svg, true), changed };
}
