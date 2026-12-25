import { drawEyes } from "../eyes/draw.ts";
import { toConfig } from "../geometry.ts";
import {
  type EyeSettings,
  type Shape,
  SHAPES,
  withShape,
} from "../settings.ts";

const NS = "http://www.w3.org/2000/svg";
const BOX = { x: 0, y: 0, width: 100, height: 60 };

/** Draws a small picture of one kind of eyes. */
function icon(settings: EyeSettings, shape: Shape): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 60");
  svg.setAttribute("aria-hidden", "true");
  const eyes = document.createElementNS(NS, "g");
  eyes.append(
    document.createElementNS(NS, "rect"),
    document.createElementNS(NS, "rect"),
  );
  const sample = { ...settings, x: 50, y: 30, width: 20, height: 28 };
  const config = toConfig(withShape(sample, shape), BOX);
  drawEyes(eyes, { ...config, color: "currentColor" });
  svg.append(eyes);
  return svg;
}

/** shapeButtons returns a button for each kind of eyes. */
export function shapeButtons(
  settings: EyeSettings,
  onPick: (shape: Shape) => void,
): HTMLButtonElement[] {
  return Object.entries(SHAPES).map(([name, shape]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.append(icon(settings, shape), name);
    button.addEventListener("click", () => onPick(shape));
    return button;
  });
}
