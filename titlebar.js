// The icon in the title bar: in place of the VS Code logo, beside it, or beside the project's name. An
// extension can't put a picture there, so this adds one line to the page VS Code draws its window with
// (workbench.html): it loads the style sheet written here. That happens only after the user says yes, and an
// update of VS Code takes the line out again.
//
// The style sheet is the same for every window. What a window shows is told by status bar items that have
// nothing in them, only a name the style sheet knows: icon3, logo and size18, say. So another icon, place
// or size shows at once, without loading the window again.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PLACES = ['logo', 'beside', 'name'];
const SIZES = { least: 12, most: 32, usual: 18 };
const LINE = /[ \t]*<!-- Project Favicon -->.*?<!-- \/Project Favicon -->\r?\n?/gs;

const page = () => path.join(vscode.env.appRoot, 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html');
const possible = () => process.platform !== 'darwin' && vscode.env.uiKind === vscode.UIKind.Desktop && fs.existsSync(page());

// A file's address the way VS Code's own page has them.
const address = (file) => `vscode-file://vscode-app${encodeURI(vscode.Uri.file(file).path).replace(/[?#']/g, encodeURIComponent)}`;

const added = () => {
  try {
    return fs.readFileSync(page(), 'utf8').match(LINE)?.[0] ?? '';
  } catch {
    return '';
  }
};

// ---------- the style sheet ----------

function sheet(folder, slots) {
  const item = (name) => `#nikma\\.project-favicon\\.${name}`;
  const when = (name) => `.monaco-workbench:has(${item(name)})`;
  const logo = '.part.titlebar .titlebar-left > .window-appicon:not(.codicon)';
  const names = ['.part.titlebar .command-center .search-label', '.part.titlebar .window-title:not(:has(.command-center))'];
  const picture = 'var(--project-favicon) center / contain no-repeat';
  const rules = [
    `.part.statusbar [id^="nikma.project-favicon."] { display: none !important; }`,
    ...Array.from({ length: slots }, (_, i) => `${when(`icon${i + 1}`)} { --project-favicon: url("${address(path.join(folder, `${i + 1}.svg`))}"); }`),
    ...Array.from({ length: SIZES.most - SIZES.least + 1 }, (_, i) => `${when(`size${SIZES.least + i}`)} { --project-favicon-size: ${SIZES.least + i}px; }`),
    `${when('logo')} ${logo} { width: calc(var(--project-favicon-size) + 19px) !important; background-image: var(--project-favicon) !important; background-size: var(--project-favicon-size) !important; }`,
    `${when('beside')} ${logo} { width: calc(var(--project-favicon-size) + 39px) !important; background-position: 9px center !important; }`,
    `${when('beside')} ${logo}::after { content: ""; position: absolute; top: 0; bottom: 0; left: 33px; width: var(--project-favicon-size); background: ${picture}; }`,
    // The box around the name is 22 pixels high.
    `${names.map((name) => `${when('name')} ${name}::before`).join(', ')} { content: ""; display: inline-block; width: min(var(--project-favicon-size), 22px); height: min(var(--project-favicon-size), 22px); margin: -3px 6px 0 0; vertical-align: middle; background: ${picture}; }`,
  ];
  return `/* Written by the Project Favicon extension. */\n${rules.join('\n')}\n`;
}

function writeSheet(folder, slots) {
  const file = path.join(folder, 'titlebar.css');
  const text = sheet(folder, slots);
  fs.mkdirSync(folder, { recursive: true });
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  return file;
}

// ---------- VS Code's page ----------

// Puts a new text in VS Code's page. Where only administrators may (VS Code in Program Files), Windows asks
// the user, and then copies it.
async function replacePage(text, folder) {
  try {
    fs.writeFileSync(page(), text);
    return;
  } catch (err) {
    if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(err.code)) throw err;
  }
  const ready = path.join(folder, 'workbench.html');
  fs.writeFileSync(ready, text);
  const quoted = (s) => `'${s.replace(/'/g, "''")}'`;
  const encoded = (command) => Buffer.from(command, 'utf16le').toString('base64');
  const copy = `Copy-Item -LiteralPath ${quoted(ready)} -Destination ${quoted(page())} -Force`;
  const asAdmin = `Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-EncodedCommand','${encoded(copy)}'`;
  await new Promise((resolve) => execFile('powershell', ['-NoProfile', '-EncodedCommand', encoded(asAdmin)], { windowsHide: true }, resolve));
  fs.rmSync(ready, { force: true });
  if (fs.readFileSync(page(), 'utf8') !== text) throw new Error("Windows didn't allow the change.");
}

async function add(folder, slots) {
  const file = writeSheet(folder, slots);
  const text = fs.readFileSync(page(), 'utf8').replace(LINE, '');
  const line = `\t\t<!-- Project Favicon --><link rel="stylesheet" href="${address(file)}"><!-- /Project Favicon -->\n`;
  if (!/^[ \t]*<\/head>/m.test(text)) throw new Error("This version of VS Code is built differently, so the icon can't go in its title bar.");
  await replacePage(text.replace(/^[ \t]*<\/head>/m, (end) => line + end), folder);
}

const remove = (folder) => replacePage(fs.readFileSync(page(), 'utf8').replace(LINE, ''), folder);

// ---------- what this window shows ----------

let items = [];
let shown = '';

function show(folder, slot, svg, place, size) {
  const names = slot ? [`icon${slot}`, place, `size${Math.round(Math.min(SIZES.most, Math.max(SIZES.least, Number(size) || SIZES.usual)))}`] : [];
  if (slot) fs.writeFileSync(path.join(folder, `${slot}.svg`), svg);
  if (names.join() === shown) return;
  shown = names.join();
  const old = items;
  items = names.map((name) => {
    const item = vscode.window.createStatusBarItem(name, vscode.StatusBarAlignment.Right, -10000);
    item.name = 'Project Favicon in the title bar';
    item.text = '';
    item.show();
    return item;
  });
  for (const item of old) item.dispose();
}

module.exports = { PLACES, SIZES, possible, added, add, remove, writeSheet, show };
