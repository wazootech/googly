import type { Box } from "../geometry.ts";
import { drawRaster, inkBounds, type Raster } from "./raster.ts";
import { cleanSvg } from "./sanitize.ts";

/** Artwork is an SVG that is ready to get eyes. */
export interface Artwork {
  name: string;
  /** The cleaned SVG. Copy it before you change it. */
  svg: SVGSVGElement;
  box: Box;
  raster: Raster;
  /** Center line of the visible shapes, as a percentage like `EyeSettings.x`. */
  center: number;
  /** Whether unsafe parts were left out. */
  changed: boolean;
}

/** Larger files make every step slow. */
const MAX_BYTES = 5_000_000;

/** Reads a length in plain or px units. Other units give null. */
function pixels(value: string | null): number | null {
  const match = /^\s*(\d*\.?\d+)(px)?\s*$/.exec(value ?? "");
  return match ? Number(match[1]) : null;
}

/** Finds the drawing area, measuring the shapes if the file doesn't say. */
function findBox(svg: SVGSVGElement): Box {
  const [x, y, width, height] = (svg.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (width && height && width > 0 && height > 0) {
    return { x: x || 0, y: y || 0, width, height };
  }
  const size = [
    pixels(svg.getAttribute("width")),
    pixels(svg.getAttribute("height")),
  ];
  if (size[0] && size[1])
    return { x: 0, y: 0, width: size[0], height: size[1] };
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;visibility:hidden";
  host.attachShadow({ mode: "open" }).append(svg);
  document.body.append(host);
  const bounds = svg.getBBox();
  svg.remove();
  host.remove();
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
  };
}

/** openArtwork reads SVG text. Its errors are written for the person to read. */
export async function openArtwork(
  text: string,
  name: string,
): Promise<Artwork> {
  if (text.length > MAX_BYTES) throw new Error("That file is over 5 MB.");
  const clean = cleanSvg(text);
  if (!clean)
    throw new Error("That isn't an SVG. Choose a file ending in .svg.");
  const { svg, changed } = clean;
  // A file that was exported here gets new eyes, not a second pair.
  svg.querySelector("g[data-googly]")?.remove();
  const box = findBox(svg);
  if (!box.width || !box.height) throw new Error("That SVG looks empty.");
  svg.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
  const raster = await drawRaster(svg, box).catch(() => {
    throw new Error("This browser can't draw that SVG.");
  });
  const ink = inkBounds(raster);
  const unit = Math.max(raster.width, raster.height) / 100;
  const center = (ink.x + ink.width / 2) / unit;
  return { name, svg, box, raster, center, changed };
}
