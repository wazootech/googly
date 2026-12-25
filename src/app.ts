import { type Artwork, openArtwork } from "./art/artwork.ts";
import example from "./art/example.svg" with { type: "text" };
import { checkFit, type Fit } from "./art/fit.ts";
import { suggestEyes } from "./art/place.ts";
import { page, snippet, stillFile, withEyes } from "./export.ts";
import { toConfig } from "./geometry.ts";
import { History } from "./history.ts";
import { clampSetting, type EyeSettings } from "./settings.ts";
import { Controls } from "./ui/controls.ts";
import { acceptFiles, saveFile } from "./ui/files.ts";
import { Stage } from "./ui/stage.ts";

const FIT_TEXT: Record<Fit, string> = {
  fits: "Fits: the eyes stay on one color.",
  "crosses when moving":
    "Fits at rest, but crosses an edge while looking around. Lower Movement to fix it.",
  crosses: "The eyes cross an edge of the artwork.",
};

/** Finds an element that index.html always has. */
function get<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
}

/** Runs the editor on the first artwork. */
function start(first: Artwork): void {
  let art = first;
  let settings = suggestEyes(art.raster);
  let history = new History(settings);
  const stageElement = get("stage");
  const background = get<HTMLInputElement>("background");
  const undo = get<HTMLButtonElement>("undo");
  const redo = get<HTMLButtonElement>("redo");
  const say = (text: string) => void (get("message").textContent = text);
  const config = () => toConfig(settings, art.box);

  const apply = (next: EyeSettings, done: boolean) => {
    settings = next;
    if (done) history.record(next);
    stage.update(config());
    controls.show(next);
    const fit = checkFit(art.raster, art.box, config());
    get("fit").textContent = FIT_TEXT[fit];
    get("fit").dataset.fit = fit;
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
  };
  const stage = new Stage(
    stageElement,
    (x, y) =>
      apply(
        { ...settings, x: clampSetting("x", x), y: clampSetting("y", y) },
        false,
      ),
    () => apply(settings, true),
  );
  const controls = new Controls(settings, apply);

  const show = (next: Artwork) => {
    art = next;
    settings = suggestEyes(art.raster);
    history = new History(settings);
    stage.show(art, config());
    get("name").textContent = `${art.name}.svg`;
    apply(settings, true);
  };
  const open = async (text: string, name: string) => {
    try {
      show(await openArtwork(text, name));
      say(
        art.changed
          ? "Opened. Scripts, outside links or embedded HTML in the file were left out."
          : "",
      );
    } catch (error) {
      say(error instanceof Error ? error.message : "That file didn't open.");
    }
  };

  const exportHtml = async () => {
    const response = await fetch("/embed.js");
    if (!response.ok) throw new Error("The export didn't load. Try again.");
    const markup = withEyes(art.svg, config()).outerHTML;
    return snippet(markup, config(), await response.text());
  };
  /** Runs a button's action and shows what went right or wrong. */
  const onClick = (id: string, done: string, action: () => unknown) =>
    get(id).addEventListener("click", async () => {
      try {
        await action();
        say(done);
      } catch (error) {
        say(error instanceof Error ? error.message : "That didn't work.");
      }
    });

  acceptFiles(
    get<HTMLInputElement>("file"),
    (text, name) => void open(text, name),
  );
  onClick("save-page", "Page downloaded.", async () =>
    saveFile(
      `${art.name}-eyes.html`,
      "text/html",
      page(art.name, background.value, await exportHtml()),
    ),
  );
  onClick("copy", "Snippet copied. Paste it into your site's HTML.", async () =>
    navigator.clipboard.writeText(await exportHtml()),
  );
  onClick("save-svg", "SVG downloaded.", () =>
    saveFile(
      `${art.name}-eyes.svg`,
      "image/svg+xml",
      stillFile(withEyes(art.svg, config())),
    ),
  );
  onClick("suggest", "", () => apply(suggestEyes(art.raster), true));
  onClick("center", "", () => apply({ ...settings, x: art.center }, true));
  undo.addEventListener("click", () => apply(history.undo(), false));
  redo.addEventListener("click", () => apply(history.redo(), false));
  window.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z")
      return;
    event.preventDefault();
    apply(event.shiftKey ? history.redo() : history.undo(), false);
  });
  const paint = () => void (stageElement.style.background = background.value);
  background.addEventListener("input", paint);
  paint();
  // Eyes that look around are hard to line up, so they wait while you adjust.
  get("panel").addEventListener("pointerenter", () => stage.hold(true));
  get("panel").addEventListener("pointerleave", () => stage.hold(false));
  get("panel").addEventListener("focusin", () => stage.hold(true));
  show(first);
}

start(await openArtwork(example, "wazoo"));
