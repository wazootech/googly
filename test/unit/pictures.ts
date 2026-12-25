import type { Raster, Rgb } from "../../src/art/raster.ts";

/** paint makes a picture by asking for the color of every pixel. */
export function paint(
  width: number,
  height: number,
  color: (x: number, y: number) => Rgb | null,
): Raster {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = color(x, y);
      if (pixel) data.set([...pixel, 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}
