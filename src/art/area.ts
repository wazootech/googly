import { colorAt, colorDistance, type Raster, type Rgb } from "./raster.ts";

/** Colors closer than this count as the same area. */
const SAME = 48;

/** Area counts the pixels of one color in any rectangle, with four lookups. */
export class Area {
  #sums: Uint32Array;

  /** Marks every pixel of the picture that is close to `color`. */
  constructor(
    private raster: Raster,
    color: Rgb,
  ) {
    const stride = raster.width + 1;
    this.#sums = new Uint32Array(stride * (raster.height + 1));
    for (let y = 0; y < raster.height; y++) {
      let row = 0;
      for (let x = 0; x < raster.width; x++) {
        const pixel = colorAt(raster, x, y);
        if (pixel && colorDistance(pixel, color) < SAME) row++;
        this.#sums[(y + 1) * stride + x + 1] =
          (this.#sums[y * stride + x + 1] ?? 0) + row;
      }
    }
  }

  /** Whether nearly all of a rectangle has this area's color. */
  holds(x: number, y: number, halfWidth: number, halfHeight: number): boolean {
    const left = Math.round(x - halfWidth);
    const right = Math.round(x + halfWidth);
    const top = Math.round(y - halfHeight);
    const bottom = Math.round(y + halfHeight);
    if (left < 0 || top < 0) return false;
    if (right > this.raster.width || bottom > this.raster.height) return false;
    const at = (column: number, row: number) =>
      this.#sums[row * (this.raster.width + 1) + column] ?? 0;
    const count =
      at(right, bottom) - at(left, bottom) - at(right, top) + at(left, top);
    return count >= 0.97 * (right - left) * (bottom - top);
  }
}
