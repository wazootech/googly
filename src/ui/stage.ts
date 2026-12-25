import type { Artwork } from "../art/artwork.ts";
import { animateEyes, type LiveEyes } from "../eyes/animate.ts";
import type { EyeConfig } from "../eyes/draw.ts";
import { unitOf } from "../geometry.ts";

/** Percent of the artwork within which the pair snaps to the center line. */
const SNAP = 1.5;

/** Stage shows the artwork and lets the person drag its eyes. */
export class Stage {
  #host = document.createElement("div");
  #root = this.#host.attachShadow({ mode: "open" });
  #guide = document.createElement("div");
  #art: Artwork | null = null;
  #svg: SVGSVGElement | null = null;
  #eyes: LiveEyes | null = null;
  #config: EyeConfig | null = null;
  /** Where the pair was picked up, relative to its middle. */
  #grab: { x: number; y: number } | null = null;

  /**
   * Fills `element`. `onMove` gets new percentages while dragging, and `onDrop`
   * is called at the end of a drag.
   */
  constructor(
    private element: HTMLElement,
    private onMove: (x: number, y: number) => void,
    private onDrop: () => void,
  ) {
    this.#host.className = "art";
    this.#guide.className = "guide";
    this.#guide.hidden = true;
    element.append(this.#host, this.#guide);
    element.addEventListener("pointerdown", (event) => this.#press(event));
    element.addEventListener("pointermove", (event) => this.#follow(event));
    element.addEventListener("pointerup", (event) => this.#release(event));
    element.addEventListener("pointercancel", (event) => this.#release(event));
    element.addEventListener("pointerleave", () => {
      if (!this.#grab) this.#eyes?.look("around");
    });
  }

  /** Replaces the artwork. */
  show(art: Artwork, config: EyeConfig): void {
    this.#eyes?.stop();
    const style = document.createElement("style");
    // Sizes the artwork whatever its own width, height or style say.
    style.textContent =
      "div > svg { display: block !important; width: 100% !important; height: 100% !important; }";
    this.#svg = art.svg.cloneNode(true) as SVGSVGElement;
    const frame = document.createElement("div");
    frame.style.cssText = "width:100%;height:100%;pointer-events:none";
    frame.append(this.#svg);
    this.#root.replaceChildren(frame, style);
    this.#art = art;
    this.#config = config;
    this.#eyes = animateEyes(this.#svg, config);
  }

  /** Redraws the eyes with new settings. */
  update(config: EyeConfig): void {
    this.#config = config;
    this.#eyes?.update(config);
  }

  /** Holds the eyes still, so that they can be measured by eye. */
  hold(still: boolean): void {
    this.#eyes?.look(still ? "ahead" : "around");
  }

  /** Turns a screen position into the artwork's units. */
  #locate(event: PointerEvent): DOMPoint | null {
    const matrix = this.#svg?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
  }

  /** Returns the pointer's offset from the pair, or null if it isn't on it. */
  #touching(event: PointerEvent): { x: number; y: number } | null {
    const point = this.#locate(event);
    const [config, art] = [this.#config, this.#art];
    if (!point || !config || !art) return null;
    const room = unitOf(art.box) * 3;
    const x = point.x - config.x;
    const y = point.y - config.y;
    const near =
      Math.abs(x) < (config.gap + config.width) / 2 + room &&
      Math.abs(y) < config.height / 2 + room;
    return near ? { x, y } : null;
  }

  #press(event: PointerEvent): void {
    this.#grab = event.button === 0 ? this.#touching(event) : null;
    if (!this.#grab) return this.#follow(event);
    this.element.setPointerCapture(event.pointerId);
    this.element.dataset.cursor = "grabbing";
    this.#eyes?.look("ahead");
  }

  #follow(event: PointerEvent): void {
    if (!this.#grab) {
      this.element.dataset.cursor = this.#touching(event) ? "grab" : "";
      this.#eyes?.look({ x: event.clientX, y: event.clientY });
      return;
    }
    const point = this.#locate(event);
    const art = this.#art;
    if (!point || !art) return;
    const unit = unitOf(art.box);
    let x = (point.x - this.#grab.x - art.box.x) / unit;
    const y = (point.y - this.#grab.y - art.box.y) / unit;
    const snapped = !event.altKey && Math.abs(x - art.center) < SNAP;
    if (snapped) x = art.center;
    this.#showGuide(snapped);
    this.onMove(x, y);
  }

  #release(event: PointerEvent): void {
    const dragged = this.#grab !== null;
    this.#grab = null;
    this.element.dataset.cursor = "";
    this.#showGuide(false);
    const leaves = event.pointerType !== "mouse";
    this.#eyes?.look(
      leaves ? "around" : { x: event.clientX, y: event.clientY },
    );
    if (dragged) this.onDrop();
  }

  #showGuide(visible: boolean): void {
    this.#guide.hidden = !visible;
    const matrix = this.#svg?.getScreenCTM();
    if (!visible || !matrix || !this.#art) return;
    const { box, center } = this.#art;
    const x = new DOMPoint(box.x + center * unitOf(box), 0).matrixTransform(
      matrix,
    ).x;
    this.#guide.style.left = `${x - this.element.getBoundingClientRect().left}px`;
  }
}
