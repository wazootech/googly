/**
 * EyeConfig describes a finished pair of eyes in the units of one SVG. It is
 * saved in exported files, so keep reading old ones when you change it.
 */
export interface EyeConfig {
  /** Middle of the pair. */
  x: number;
  y: number;
  /** Size of one eye. */
  width: number;
  height: number;
  /** Distance between the centers of the two eyes. */
  gap: number;
  /** Corner radius of each eye. */
  corner: number;
  /** Mirrored angle of each eye, in degrees. Positive leans the tops inward. */
  tilt: number;
  /** Angle of the whole pair, in degrees. */
  lean: number;
  /** Color of the eyes. */
  color: string;
  /** Furthest the pair slides sideways, and up or down. */
  travelX: number;
  travelY: number;
  /** Most the pair turns toward the pointer, in degrees. */
  turn: number;
  /** Pointer distance at which the gaze is about two thirds extended. */
  reach: number;
  /** Whether the eyes blink. */
  blink: boolean;
}

/** Gaze is how far the pair has moved and turned from its resting place. */
export interface Gaze {
  x: number;
  y: number;
  turn: number;
}

/** REST is the gaze of eyes that look straight ahead. */
export const REST: Gaze = { x: 0, y: 0, turn: 0 };

const NS = "http://www.w3.org/2000/svg";

/** gazeToward turns a direction of length 0 to 1 into a gaze. */
export function gazeToward(config: EyeConfig, dx: number, dy: number): Gaze {
  return {
    x: dx * config.travelX,
    y: dy * config.travelY,
    // The line through both eyes points at the target, and is level when the
    // target is straight across or straight up.
    turn: 2 * dx * dy * config.turn,
  };
}

/** findEyes returns the eye layer of an SVG, adding it on top if missing. */
export function findEyes(svg: SVGSVGElement): SVGGElement {
  const found = svg.querySelector<SVGGElement>("g[data-googly]");
  if (found) return found;
  const layer = document.createElementNS(NS, "g");
  layer.setAttribute("data-googly", "");
  layer.append(
    document.createElementNS(NS, "rect"),
    document.createElementNS(NS, "rect"),
  );
  svg.append(layer);
  return layer;
}

/** drawEyes places the eyes. `open` is 1 for open eyes and near 0 for shut. */
export function drawEyes(
  layer: SVGGElement,
  config: EyeConfig,
  gaze: Gaze = REST,
  open = 1,
): void {
  layer.setAttribute(
    "transform",
    `translate(${config.x + gaze.x} ${config.y + gaze.y}) rotate(${config.lean + gaze.turn})`,
  );
  const height = config.height * open;
  const corner = Math.min(config.corner, config.width / 2, height / 2);
  [...layer.children].forEach((eye, index) => {
    const side = index === 0 ? -1 : 1;
    const center = (side * config.gap) / 2;
    const attributes = {
      x: center - config.width / 2,
      y: -height / 2,
      width: config.width,
      height,
      rx: corner,
      ry: corner,
      transform: `rotate(${-side * config.tilt} ${center} 0)`,
      // A style beats any rule in the artwork's own stylesheet.
      style: `fill:${config.color};stroke:none`,
    };
    for (const [name, value] of Object.entries(attributes)) {
      eye.setAttribute(name, String(value));
    }
  });
}
