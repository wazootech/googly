import {
  drawEyes,
  type EyeConfig,
  findEyes,
  type Gaze,
  gazeToward,
  REST,
} from "./draw.ts";

/** Target is a point on the screen, "around" to idle, or "ahead" to hold still. */
export type Target = { x: number; y: number } | "around" | "ahead";

/** LiveEyes controls eyes that are moving. */
export interface LiveEyes {
  /** Changes where and how the eyes are drawn. */
  update(config: EyeConfig): void;
  /** Sets what the eyes look at. */
  look(target: Target): void;
  /** Ends the animation. */
  stop(): void;
}

/** Seconds of easing while following, and while returning to rest. */
const FOLLOW = 0.13;
const SETTLE = 0.32;
const BLINK_SECONDS = 0.17;

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

/** animateEyes brings the eyes in an SVG to life. */
export function animateEyes(svg: SVGSVGElement, start: EyeConfig): LiveEyes {
  const layer = findEyes(svg);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gaze: Gaze = { ...REST };
  let config = start;
  let target: Target = "around";
  let glance: Gaze | null = null;
  let now = 0;
  let glanceAt = between(3, 6.5);
  let blinkAt = between(2.8, 6.5);
  let last = performance.now();

  /** Where the pair wants to be. */
  const wanted = (): Gaze => {
    if (reduced.matches || target === "ahead") return REST;
    if (target === "around") return glance ?? REST;
    const matrix = svg.getScreenCTM();
    if (!matrix) return REST;
    const point = new DOMPoint(target.x, target.y).matrixTransform(
      matrix.inverse(),
    );
    const dx = point.x - config.x;
    const dy = point.y - config.y;
    const distance = Math.hypot(dx, dy) || 1;
    const amount = (1 - Math.exp(-distance / config.reach)) / distance;
    return gazeToward(config, dx * amount, dy * amount);
  };

  /** Looks somewhere for a moment now and then, while nobody is pointing. */
  const wander = () => {
    if (target !== "around") {
      glance = null;
      glanceAt = now + between(3, 6.5);
    } else if (now >= glanceAt) {
      const side = Math.random() < 0.5 ? -1 : 1;
      glance = glance
        ? null
        : gazeToward(config, side * between(0.5, 0.9), between(-0.45, 0.35));
      glanceAt = now + (glance ? between(0.7, 1.5) : between(3, 6.5));
    }
  };

  /** How open the eyes are, dipping to a thin line during a blink. */
  const openness = (): number => {
    if (reduced.matches || !config.blink || now < blinkAt) return 1;
    const progress = (now - blinkAt) / BLINK_SECONDS;
    if (progress < 1) return 1 - 0.92 * Math.sin(Math.PI * progress);
    blinkAt = now + between(2.8, 6.5);
    return 1;
  };

  const frame = (time: number) => {
    const elapsed = Math.min(Math.max(time - last, 0) / 1000, 0.05);
    last = time;
    now += elapsed;
    wander();
    const goal = wanted();
    // The same easing at any refresh rate.
    const seconds = goal === REST ? SETTLE : FOLLOW;
    const step = reduced.matches ? 1 : 1 - Math.exp(-elapsed / seconds);
    gaze.x += (goal.x - gaze.x) * step;
    gaze.y += (goal.y - gaze.y) * step;
    gaze.turn += (goal.turn - gaze.turn) * step;
    drawEyes(layer, config, gaze, openness());
    request = requestAnimationFrame(frame);
  };
  drawEyes(layer, config);
  let request = requestAnimationFrame(frame);

  return {
    update: (next) => void (config = next),
    look: (next) => void (target = next),
    stop: () => cancelAnimationFrame(request),
  };
}
