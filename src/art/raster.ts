import type { Box } from "../geometry.ts";

/** Raster is a small picture of the artwork: four bytes (RGBA) per pixel. */
export interface Raster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Rgb is a color with channels from 0 to 255. */
export type Rgb = readonly [number, number, number];

/** Pixels along the longer side. Enough to judge a fit, and quick to scan. */
const LONG_SIDE = 256;

/** drawRaster paints an SVG into a small picture. */
export async function drawRaster(
  svg: SVGSVGElement,
  box: Box,
): Promise<Raster> {
  const scale = LONG_SIDE / Math.max(box.width, box.height);
  const width = Math.max(1, Math.round(box.width * scale));
  const height = Math.max(1, Math.round(box.height * scale));
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  copy.setAttribute("preserveAspectRatio", "none");
  const source = new XMLSerializer().serializeToString(copy);
  const url = URL.createObjectURL(
    new Blob([source], { type: "image/svg+xml" }),
  );
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("This browser can't draw the picture.");
    context.drawImage(image, 0, 0, width, height);
    return {
      width,
      height,
      data: context.getImageData(0, 0, width, height).data,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** colorAt returns a pixel's color, or null outside or where it is clear. */
export function colorAt(raster: Raster, x: number, y: number): Rgb | null {
  const column = Math.floor(x);
  const row = Math.floor(y);
  if (column < 0 || row < 0) return null;
  if (column >= raster.width || row >= raster.height) return null;
  const start = (row * raster.width + column) * 4;
  const [red = 0, green = 0, blue = 0, alpha = 0] = raster.data.subarray(
    start,
    start + 4,
  );
  return alpha < 128 ? null : [red, green, blue];
}

/** colorDistance returns how far apart two colors are, from 0 to about 441. */
export function colorDistance(a: Rgb, b: Rgb): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** mainColors groups similar colors and returns them, most common first. */
export function mainColors(
  colors: Iterable<Rgb>,
): { color: Rgb; count: number }[] {
  const groups = new Map<number, [number, number, number, number]>();
  for (const [red, green, blue] of colors) {
    const key = ((red >> 5) << 6) | ((green >> 5) << 3) | (blue >> 5);
    const sum = groups.get(key) ?? [0, 0, 0, 0];
    groups.set(key, [sum[0] + red, sum[1] + green, sum[2] + blue, sum[3] + 1]);
  }
  return [...groups.values()]
    .map(([red, green, blue, count]) => ({
      color: [red / count, green / count, blue / count] as const,
      count,
    }))
    .sort((a, b) => b.count - a.count);
}

/** inkBounds returns the box around everything visible, in pixels. */
export function inkBounds(raster: Raster): Box {
  let [left, top, right, bottom] = [raster.width, raster.height, 0, 0];
  for (let y = 0; y < raster.height; y++) {
    for (let x = 0; x < raster.width; x++) {
      if (!colorAt(raster, x, y)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (right === 0)
    return { x: 0, y: 0, width: raster.width, height: raster.height };
  return { x: left, y: top, width: right - left, height: bottom - top };
}
