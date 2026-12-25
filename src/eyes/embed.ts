// The script inside every exported page and snippet. The build bundles it into
// /embed.js. It brings the SVG beside it to life, and touches nothing else.
import { animateEyes } from "./animate.ts";

const script = document.currentScript;
const svg = script?.parentElement?.querySelector("svg");
if (script && svg) {
  const eyes = animateEyes(
    svg,
    JSON.parse(script.getAttribute("data-eyes") ?? "{}"),
  );
  const follow = (event: PointerEvent) =>
    eyes.look({ x: event.clientX, y: event.clientY });
  const rest = () => eyes.look("around");
  window.addEventListener("pointermove", follow);
  window.addEventListener("pointerdown", follow);
  window.addEventListener("pointercancel", rest);
  window.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") rest();
  });
  document.documentElement.addEventListener("pointerleave", rest);
  window.addEventListener("blur", rest);
}
