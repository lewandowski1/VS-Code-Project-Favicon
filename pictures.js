// Every icon becomes one small SVG file, whatever it was: a picture inside it, an emoji or a letter.
const TYPES = { svg: 'svg+xml', ico: 'x-icon', jpg: 'jpeg' };
const EMOJI = "'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";

const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${inside}</svg>`;
const safe = (text) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

// `bytes` of a file with this ending (png, svg, ico …).
const fromFile = (bytes, ending) =>
  svg(`<image width="32" height="32" href="data:image/${TYPES[ending] ?? ending};base64,${Buffer.from(bytes).toString('base64')}"/>`);

const fromEmoji = (emoji) =>
  svg(`<text x="16" y="16" font-size="25" text-anchor="middle" dominant-baseline="central" font-family="${EMOJI}">${safe(emoji)}</text>`);

const letterOf = (name) => (name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase();

// The project's first letter on a colour that always belongs to its name.
function fromName(name) {
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.codePointAt(0)) >>> 0;
  return svg(
    `<rect width="32" height="32" rx="7" fill="hsl(${(hash * 137) % 360}, 62%, 44%)"/>` +
      `<text x="16" y="17" font-size="21" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="'Segoe UI', system-ui, sans-serif">${safe(letterOf(name))}</text>`,
  );
}

module.exports = { fromFile, fromEmoji, fromName, letterOf };
