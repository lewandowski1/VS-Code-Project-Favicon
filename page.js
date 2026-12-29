// The settings page, which is also what's in the small tab: a drawing of each place with the project's own
// icon in it, and how large it is. The page itself keeps nothing. It gets `state` from extension.js, and
// sends back what's clicked as { set, value }.

const STYLE = `
  :root { --line: color-mix(in srgb, var(--vscode-foreground) 16%, transparent); --soft: color-mix(in srgb, var(--vscode-foreground) 5%, transparent); }
  body { max-width: 660px; margin: 0 auto; padding: 36px 24px 48px; font: 13px/1.5 var(--vscode-font-family); color: var(--vscode-foreground); }
  h1 { margin: 0 0 18px; font-size: 20px; font-weight: 600; }
  h2 { margin: 28px 0 8px; font-size: 13px; font-weight: 600; }
  a { color: var(--vscode-textLink-foreground); }
  small { display: block; font-size: 12px; opacity: 0.75; }
  footer { display: flex; gap: 18px; margin-top: 28px; font-size: 12px; }
  .box { border: 1px solid var(--line); border-radius: 10px; background: var(--soft); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 36px; padding: 11px 16px; }
  .row + .row { border-top: 1px solid var(--line); }
  .row b { font-weight: 600; }
  .row.off { opacity: 0.45; }
  .row > :last-child { flex: none; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

const WIDTH = 120;
const HEIGHT = 76;

// A small VS Code window, with the icon at `spots`: [x, y] of its middle.
function drawing(spots, { shift = 0, up = 0, logo = true, explorer = true, name = 0, tabs = 0 } = {}) {
  const block = (x, y, width, height, strength = 0.3, round = 1) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}" fill="currentColor" opacity="${strength}"/>`;
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">
<rect width="${WIDTH}" height="${HEIGHT}" fill="var(--vscode-editor-background)"/>
${block(0, 0, WIDTH, 13, 0.07, 0)}${block(0, 13, 14, HEIGHT - 13, 0.07, 0)}${block(14, 13, 27, HEIGHT - 13, 0.035, 0)}${block(41, 13, WIDTH - 41, 12, 0.07, 0)}
${logo ? '<path d="M10 3 4 8.2M10 10 4 4.8M10.4 3v7" fill="none" stroke="#2489ca" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
${block(logo && !name && shift === 0 && spots[0][0] === 21 ? 32 : 21, 5.5, 5, 2)}${spots[0][0] === 21 ? '' : block(28, 5.5, 5, 2)}
${block(43, 2.5, 42, 8, 0.1, 2)}${block(name ? 60 : 53, 5.5, 22, 2, 0.45)}
${(explorer ? [20, 31, 42] : [33, 44]).map((y) => block(4.5, y - 2.5 + shift, 5, 5)).join('')}${block(4.5, 67.5 - up, 5, 5)}
${[19, 25, 31, 37].map((y, i) => block(18, y, [16, 12, 18, 10][i], 2, 0.2)).join('')}
<rect x="${41 + tabs}" y="13" width="26" height="12" fill="var(--vscode-editor-background)"/>${block(46 + tabs, 18, 16, 2, 0.45)}
${[32, 38, 44, 50, 56].map((y, i) => block(47, y, [38, 52, 30, 46, 24][i], 2, 0.14)).join('')}
${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="var(--vscode-button-background)" opacity="0.4"/><image x="${x - 6}" y="${y - 6}" width="12" height="12"/>`).join('')}
</svg>`;
}

const FRAME = {
  sideTop: ['Side, top', drawing([[7.5, 22]], { shift: 14 })],
  sideBottom: ['Side, bottom', drawing([[7.5, 67]], { up: 13 })],
  explorer: ['Instead of the Explorer icon', drawing([[7.5, 21]], { explorer: false })],
  logo: ['Instead of the VS Code logo', drawing([[8.5, 7.5]], { logo: false })],
  beside: ['Beside the VS Code logo', drawing([[21, 7.5]])],
  name: ["Beside the project's name", drawing([[50, 7.5]], { name: 1 })],
};
const TABS = {
  toolbar: ['Toolbar', drawing([[111, 19]])],
  tab: ['In front of the tabs', drawing([[47, 19]], { tabs: 12 })],
  both: ['Both', drawing([[47, 19], [111, 19]], { tabs: 12 })],
};

const cards = (places) => `<div class="cards">${Object.entries(places).map(([value, [title, picture]]) => `<label class="card"><input type="radio" name="place" value="${value}">${picture}<span>${title}</span></label>`).join('')}</div>`;

const html = (nonce, links, sizes) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<style>${STYLE}
  [hidden] { display: none !important; }
  button { padding: 6px 14px; border: 0; border-radius: 6px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); font: inherit; cursor: pointer; white-space: nowrap; }
  button:hover { background: var(--vscode-button-secondaryHoverBackground); }
  button.main { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  button.link { padding: 0; background: none; color: var(--vscode-textLink-foreground); font-size: 12px; }
  button:focus-visible, .card:has(:focus-visible) { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
  header { display: flex; align-items: center; gap: 18px; }
  header h1 { flex: 1; margin: 0; overflow-wrap: anywhere; }
  header img { width: 56px; height: 56px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 14px; }
  .card { display: block; cursor: pointer; font-size: 12px; text-align: center; border-radius: 9px; }
  .card input { position: absolute; opacity: 0; pointer-events: none; }
  .card svg { display: block; width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: 8px; }
  .card span { display: block; padding: 6px 2px 2px; }
  .card:hover svg { border-color: color-mix(in srgb, var(--vscode-foreground) 45%, transparent); }
  .card:has(:checked) svg { border-color: var(--vscode-button-background); box-shadow: 0 0 0 1.5px var(--vscode-button-background); }
  .card:has(:checked) span { font-weight: 600; }
  .about { margin: -4px 0 10px; }
  #waiting { margin-top: 20px; border-color: var(--vscode-button-background); }
  #size { width: 180px; accent-color: var(--vscode-button-background); }
  .sizes { display: flex; align-items: center; gap: 12px; }
  .sizes output { width: 38px; font-variant-numeric: tabular-nums; }
  .sizes span { display: grid; place-items: center; width: ${sizes.most}px; height: ${sizes.most}px; }
</style></head><body>
<header><img alt="" class="icon"><h1></h1><button class="main" data-do="change">Change icon…</button></header>
<div class="box" id="waiting" hidden><div class="row"><div><b></b><small></small></div><button class="main" data-do="finish">Finish</button></div></div>
<h2>By the tabs</h2>
<small class="about">Works right away.</small>
${cards(TABS)}
<h2>At the side or in the title bar</h2>
<small class="about">Adds one line to a file of VS Code. You're asked first, and Windows may ask for your permission.</small>
${cards(FRAME)}
<h2>Size</h2>
<div class="box"><div class="row" id="sizes"><div><b>Size of the icon</b><small></small></div><div class="sizes"><span><img alt="" class="icon" id="sample"></span><input type="range" id="size" min="${sizes.least}" max="${sizes.most}" step="1" aria-label="Size of the icon in pixels"><output for="size"></output></div></div></div>
<small style="margin-top: 12px">The place and the size go for all your projects. The icon is for this one.</small>
<footer><a href="${links.donate}">♥ Support the creator</a><a href="${links.website}">Visit creator website</a><button class="link" data-do="takeOut" hidden>Take the line out of VS Code</button></footer>
<script nonce="${nonce}">
const code = acquireVsCodeApi();
const $ = (what) => document.querySelector(what);
const send = (set, value) => code.postMessage({ set, value });
const size = $('#size');
let svg = null;
let url = '';
let held = false; // the slider is being moved

function sample(pixels) {
  $('#sample').style.width = $('#sample').style.height = pixels + 'px';
  $('output').textContent = pixels + ' px';
}
size.oninput = () => { held = true; sample(size.value); send('preview', +size.value); };
size.onchange = () => { held = false; send('size', +size.value); };
for (const radio of document.querySelectorAll('[name=place]')) radio.onclick = () => send('place', radio.value); // also the one that's picked already: it may still need the line
for (const button of document.querySelectorAll('[data-do]')) button.onclick = () => send(button.dataset.do);

addEventListener('message', ({ data: state }) => {
  if (state.svg !== svg) {
    svg = state.svg;
    if (url) URL.revokeObjectURL(url);
    url = svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : '';
    for (const e of document.querySelectorAll('.icon')) { e.hidden = !svg; if (svg) e.src = url; }
    for (const e of document.querySelectorAll('image')) e.setAttribute('href', url);
  }
  $('h1').textContent = state.name;
  $('[name=place][value="' + state.place + '"]').checked = true;
  if (!held) { size.value = state.size; sample(state.size); }
  size.disabled = !state.frame;
  $('#sizes').classList.toggle('off', !state.frame);
  $('#sizes small').textContent = state.frame ? (state.place === 'name' ? "Beside the project's name it's 22 at most." : 'You see it change as you move this.') : 'By the tabs, VS Code sets the size.';
  $('#waiting').hidden = !state.waiting;
  if (state.waiting) { $('#waiting b').textContent = state.waiting[0]; $('#waiting small').textContent = state.waiting[1]; $('#waiting button').textContent = state.waiting[2]; $('#waiting button').hidden = !state.waiting[2]; }
  $('[data-do=takeOut]').hidden = !state.added;
});
code.postMessage({ set: 'ready' });
</script></body></html>`;

module.exports = { html, PLACES: [...Object.keys(TABS), ...Object.keys(FRAME)] };
