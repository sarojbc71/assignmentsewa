// Pages exported from Webflow, kept as they were. Their <head> and <body> are
// passed through unchanged, so their scripts, styles and Webflow attributes keep working.
export function parseLegacy(html: string) {
  const htmlAttrs = html.match(/<html([^>]*)>/i)?.[1] ?? '';
  const attrs = Object.fromEntries(
    [...htmlAttrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
  );
  const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
  return { attrs, head, body };
}
