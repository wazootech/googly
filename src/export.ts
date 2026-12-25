import { drawEyes, type EyeConfig, findEyes } from "./eyes/draw.ts";

/** escapeHtml makes text safe inside HTML and quoted attributes. */
export function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

/** withEyes returns a copy of the artwork with its eyes at rest. */
export function withEyes(svg: SVGSVGElement, config: EyeConfig): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  drawEyes(findEyes(copy), config);
  return copy;
}

/** stillFile returns an SVG file. Its eyes don't move. */
export function stillFile(svg: SVGSVGElement): string {
  return `${new XMLSerializer().serializeToString(svg)}\n`;
}

/** snippet returns HTML to paste into a site. `runtime` is /embed.js. */
export function snippet(
  markup: string,
  config: EyeConfig,
  runtime: string,
): string {
  return `<div class="googly">
${markup}
<script data-eyes="${escapeHtml(JSON.stringify(config))}">
${runtime.trim()}
</script>
</div>
`;
}

/** page returns a whole HTML file that shows only the artwork. */
export function page(name: string, background: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(name)}</title>
<style>
html, body { height: 100%; margin: 0; }
body { display: grid; place-items: center; overflow: hidden; background: ${escapeHtml(background)}; touch-action: none; }
.googly > svg { display: block; width: min(76vw, 640px) !important; height: min(66vh, 640px) !important; }
</style>
</head>
<body>
${body}</body>
</html>
`;
}
