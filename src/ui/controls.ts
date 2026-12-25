import {
  clampSetting,
  type EyeSettings,
  type NumberSetting,
  RANGES,
  withShape,
  withSize,
} from "../settings.ts";
import { shapeButtons } from "./shapes.ts";

/** Change reports new settings. `done` is false while a slider still moves. */
export type Change = (settings: EyeSettings, done: boolean) => void;

type SliderName = NumberSetting | "size";

const SLIDERS: Record<string, [SliderName, string][]> = {
  place: [
    ["x", "Across"],
    ["y", "Down"],
    ["gap", "Separation"],
  ],
  size: [
    ["size", "Size"],
    ["width", "Width"],
    ["height", "Height"],
    ["round", "Roundness"],
  ],
  angle: [
    ["tilt", "Tilt each"],
    ["lean", "Tilt both"],
  ],
  motion: [["travel", "Movement"]],
};

/** Controls connects the panel's inputs to the settings. */
export class Controls {
  #settings: EyeSettings;
  #refresh: (() => void)[] = [];

  constructor(
    settings: EyeSettings,
    private onChange: Change,
  ) {
    this.#settings = settings;
    for (const [group, sliders] of Object.entries(SLIDERS)) {
      const parent = document.getElementById(`group-${group}`);
      for (const [name, label] of sliders)
        parent?.append(this.#slider(name, label));
    }
    document
      .getElementById("shapes")
      ?.append(
        ...shapeButtons(settings, (shape) =>
          this.#set(withShape(this.#settings, shape), true),
        ),
      );
    this.#color();
    this.#blink();
  }

  /** Shows settings that changed elsewhere. */
  show(settings: EyeSettings): void {
    this.#settings = settings;
    for (const refresh of this.#refresh) refresh();
  }

  #set(settings: EyeSettings, done: boolean): void {
    this.show(settings);
    this.onChange(settings, done);
  }

  #slider(name: SliderName, text: string): HTMLElement {
    const setting = name === "size" ? "height" : name;
    const [low, high, step] = RANGES[setting];
    const row = document.createElement("div");
    row.className = "slider";
    const label = document.createElement("label");
    label.textContent = text;
    label.htmlFor = `slide-${name}`;
    const inputs = (["range", "number"] as const).map((type) => {
      const input = document.createElement("input");
      Object.assign(input, { type, min: low, max: high, step });
      input.id = type === "range" ? `slide-${name}` : `type-${name}`;
      if (type === "number") input.setAttribute("aria-label", `${text}, exact`);
      const apply = (done: boolean) => {
        if (input.value === "") return;
        const value = clampSetting(setting, Number(input.value));
        const next =
          name === "size"
            ? withSize(this.#settings, value)
            : { ...this.#settings, [name]: value };
        this.#set(next, done);
      };
      input.addEventListener("input", () => type === "range" && apply(false));
      input.addEventListener("change", () => apply(true));
      return input;
    });
    this.#refresh.push(() => {
      const value = String(Math.round(this.#settings[setting] * 10) / 10);
      for (const input of inputs) input.value = value;
    });
    row.append(label, ...inputs);
    return row;
  }

  #color(): void {
    const input = document.querySelector<HTMLInputElement>("#color");
    if (!input) return;
    const apply = (done: boolean) =>
      this.#set({ ...this.#settings, color: input.value }, done);
    input.addEventListener("input", () => apply(false));
    input.addEventListener("change", () => apply(true));
    this.#refresh.push(() => void (input.value = this.#settings.color));
  }

  #blink(): void {
    const input = document.querySelector<HTMLInputElement>("#blink");
    if (!input) return;
    input.addEventListener("change", () =>
      this.#set({ ...this.#settings, blink: input.checked }, true),
    );
    this.#refresh.push(() => void (input.checked = this.#settings.blink));
  }
}
