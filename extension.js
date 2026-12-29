// Shows the project's own icon in each VS Code window, so several windows are easy to tell apart: its
// favicon, or a picture, an emoji or a letter that the user picks. VS Code lets an extension put a
// coloured picture in two places that are always in view, and this uses both:
//  - the tab bar: a pinned tab, only as wide as its icon, in front of the others;
//  - the toolbar at the right of the tab bar: a button. Its picture has to be a file named in
//    package.json, so there are a number of buttons there, each window takes one of them for itself, and
//    only that one shows ("slots").
// The title bar and the bar with icons at the side take a change to VS Code itself, for those who want
// it: see titlebar.js.
// What's picked is kept in VS Code's own storage for the project, so nothing is written in the project.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { createHash, randomUUID } = require('crypto');
const { GLOB, SKIP, ENDINGS, rank, declaredIn } = require('./find');
const { fromFile, fromEmoji, fromName, letterOf } = require('./pictures');
const titlebar = require('./titlebar');
const page = require('./page');
const EMOJIS = require('./emojis');

const TAB = 'projectFavicon';
const SLOTS = 60; // as many as package.json has
const LINKS = { donate: 'https://nikma.xyz/donate/', website: 'https://nikma.xyz' };
const LARGEST = 3 * 1024 * 1024; // of a picture, in bytes: it ends up 16 pixels wide

let context;
let project; // { key, name, folder }
let panel = null; // the tab's page, while this copy of the extension has hold of it
let waiting = false; // for something to be opened, to put the tab in front of
let titled = false; // whether this window can show it in the title bar: the line was there when it opened
let sided = false; // and at the side: VS Code has read the style sheet that knows that place

const run = (command, ...args) => vscode.commands.executeCommand(command, ...args);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- which icon ----------

// What the user picked for this project: { kind: 'file' | 'image' | 'emoji' | 'letter' | 'none', … }.
// Nothing means the best one found.
const choice = () => context.workspaceState.get('choice');

async function findIcons() {
  const root = project.folder.uri;
  const inFolder = (glob) => new vscode.RelativePattern(project.folder, glob);
  const files = await vscode.workspace.findFiles(inFolder(GLOB), inFolder(SKIP), 500);
  const paths = files.map((file) => file.path.slice(root.path.replace(/\/$/, '').length + 1));
  const declared = [];
  for (const name of ['package.json', 'manifest.json', 'extension/manifest.json']) {
    try {
      const json = JSON.parse(Buffer.from(await vscode.workspace.fs.readFile(vscode.Uri.joinPath(root, name))).toString());
      const icon = declaredIn(json);
      if (icon) declared.push(path.posix.join(path.posix.dirname(name), icon));
    } catch {
      // there isn't one, or it isn't JSON
    }
  }
  for (const icon of declared) {
    if (paths.includes(icon) || !ENDINGS.includes(icon.split('.').pop().toLowerCase())) continue;
    const there = await vscode.workspace.fs.stat(vscode.Uri.joinPath(root, icon)).then(() => true, () => false);
    if (there) paths.push(icon);
  }
  return rank(paths, declared);
}

async function readPicture(uri) {
  const { size } = await vscode.workspace.fs.stat(uri);
  if (size > LARGEST) throw new Error('That picture is larger than 3 MB. Pick a smaller one.');
  return fromFile(await vscode.workspace.fs.readFile(uri), uri.path.split('.').pop().toLowerCase());
}

// The icon to show, as SVG, or null for none.
async function icon() {
  const picked = choice();
  if (picked?.kind === 'none') return null;
  if (picked?.kind === 'emoji') return fromEmoji(picked.emoji);
  if (picked?.kind === 'letter') return fromName(project.name);
  if (picked?.kind === 'image') return picked.svg;
  const files = picked?.kind === 'file' ? [picked.path] : [];
  try {
    files.push(...(await findIcons()));
  } catch {
    // the folder can't be searched: a letter it is
  }
  for (const file of files) {
    try {
      return await readPicture(vscode.Uri.joinPath(project.folder.uri, file));
    } catch {
      // gone, or too large: the next one
    }
  }
  return fromName(project.name);
}

// ---------- in the toolbar ----------

// Each file in here is a taken slot, with the project that has it. Making the file is what takes it, so
// two windows that open at the same moment can't get the same one.
const claims = () => path.join(context.globalStorageUri.fsPath, 'slots');
const claimOf = (slot) => path.join(claims(), String(slot));
const pictureOf = (slot) => path.join(context.extensionPath, 'slots', `${slot}.svg`);
const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};
const used = new Set(); // slots whose picture this window has drawn: VS Code won't read those again

function takeSlot(svg) {
  fs.mkdirSync(claims(), { recursive: true });
  const all = Array.from({ length: SLOTS }, (_, i) => i + 1);
  const mine = all.filter((slot) => read(claimOf(slot)) === project.key);
  const same = mine.find((slot) => read(pictureOf(slot)) === svg);
  if (same) {
    const now = new Date();
    fs.utimesSync(claimOf(same), now, now);
    return same;
  }
  const free = all.filter((slot) => !used.has(slot));
  let slot = free.find((candidate) => {
    try {
      fs.writeFileSync(claimOf(candidate), project.key, { flag: 'wx' });
      return true;
    } catch {
      return false;
    }
  });
  if (!slot) {
    // All taken: the one that hasn't been used for the longest time.
    slot = free.map((candidate) => [candidate, fs.statSync(claimOf(candidate)).mtimeMs]).sort((a, b) => a[1] - b[1])[0][0];
    fs.writeFileSync(claimOf(slot), project.key);
  }
  for (const old of mine) if (old !== slot) fs.rmSync(claimOf(old), { force: true });
  fs.mkdirSync(path.dirname(pictureOf(slot)), { recursive: true });
  fs.writeFileSync(pictureOf(slot), svg);
  return slot;
}

// ---------- in the title bar and at the side ----------

const settings = () => vscode.workspace.getConfiguration('projectFavicon');
const inFrame = () => titlebar.PLACES.includes(settings().get('show'));
const atSide = () => titlebar.SIDES.includes(settings().get('show'));
const spot = () => (atSide() ? 'at the side' : 'in the title bar');
// VS Code can also have the icons of the side above or below the files, or hide them.
const sideThere = () => vscode.workspace.getConfiguration('workbench.activityBar').get('location', 'default') === 'default';
const canShow = () => inFrame() && titled && (!atSide() || (sided && sideThere()));
const titleFolder = () => path.join(context.globalStorageUri.fsPath, 'titlebar');
const setPlace = (place) => settings().update('show', place, vscode.ConfigurationTarget.Global); // show() follows

const ADD = 'Add the line';
const EXPLAINED = [
  "An extension can't put a picture there. So this adds one line to VS Code's own files, which Microsoft doesn't support:",
  '',
  ...(process.platform === 'win32' ? ['• Windows may ask for your permission, for “Windows PowerShell”. That’s what puts the line in.'] : []),
  '• VS Code will say that its installation “appears to be corrupt”. It works as before: click the gear on that message and choose Don’t Show Again.',
  '• When VS Code updates, the line is gone. You’ll be asked whether to add it again.',
  '',
  'You can take it out at any time with the command “Project Favicon: Take the Line Out of VS Code”.',
].join('\n');

const reload = async (why) => {
  const now = await vscode.window.showInformationMessage(`${why} Loading a window again stops what runs in it, like a terminal or a chat that is answering.`, 'Reload This Window');
  if (now) await run('workbench.action.reloadWindow');
};

let asking = false;
// Gets the title bar or the side ready, when that's where the icon should be and it isn't there yet. Only one window
// asks: the one the place was picked in (`here`), or else the one in front. After "no", not until VS Code is
// another version, or the user picks a place again. `sure`: the user has said yes already.
async function readyFrame({ picked = false, here = false, sure = false } = {}) {
  if (asking || canShow() || !inFrame() || !(here || vscode.window.state.focused)) return;
  asking = true;
  try {
    if (!titlebar.possible()) {
      vscode.window.showWarningMessage(`Project Favicon can't show the icon ${spot()} here. It's in the toolbar at the right of the tabs instead.`);
      return await setPlace('toolbar');
    }
    if (atSide() && !sideThere()) {
      if (picked) vscode.window.showWarningMessage("VS Code's icons aren't at the side now (setting “Activity Bar: Location”). Until they are, the project's icon is in the toolbar at the right of the tabs.");
      return;
    }
    if (titlebar.added()) {
      if (picked && titled) vscode.window.showInformationMessage(`The icon shows ${spot()} once you've closed all windows of VS Code and opened it again.`);
      else if (picked) reload(`The icon shows ${spot()} once this window is loaded again.`);
      return;
    }
    const again = context.globalState.get('title.added');
    if (!picked && (!again || context.globalState.get('title.no') === vscode.version)) return;
    const yes = sure || (picked
      ? await vscode.window.showWarningMessage(`Show the icon ${spot()}?`, { modal: true, detail: EXPLAINED }, ADD)
      : await vscode.window.showInformationMessage(`VS Code was updated, which took the project icon away. Put it back ${spot()}? Windows may ask for your permission, for “Windows PowerShell”.`, 'Put It Back', 'Use the Toolbar'));
    if (yes === 'Use the Toolbar') return await setPlace('toolbar');
    if (!yes) {
      await context.globalState.update('title.no', vscode.version);
      return;
    }
    await titlebar.add(titleFolder(), SLOTS);
    await context.globalState.update('title.added', true);
    await context.globalState.update('title.no', undefined);
    reload(`Done. Each window shows the icon ${spot()} once that window is loaded again.`);
  } catch (err) {
    if (err.denied) {
      const again = 'Try Again';
      vscode.window.showWarningMessage(`${err.message} So nothing was changed, and the project's icon is in the toolbar at the right of the tabs.`, again).then((now) => now === again && readyFrame({ picked: true, here: true, sure: true }));
    } else {
      vscode.window.showErrorMessage(`Project Favicon: nothing was changed. ${err.message}`);
    }
  } finally {
    asking = false;
    tell();
  }
}

async function takeOut() {
  try {
    if (!titlebar.added()) return vscode.window.showInformationMessage("Project Favicon hasn't changed anything in VS Code's files.");
    await titlebar.remove(titleFolder());
    await context.globalState.update('title.added', undefined);
    if (inFrame()) await setPlace('toolbar');
    vscode.window.showInformationMessage("The line is out of VS Code's files again.");
  } catch (err) {
    vscode.window.showErrorMessage(`Project Favicon: the line is still there. ${err.message}`);
  }
}

// ---------- the slot ----------

async function showInToolbar(slot) {
  await run('setContext', 'projectFavicon.slot', slot);
}

// ---------- in the tab bar ----------

const findTabs = () =>
  vscode.window.tabGroups.all.flatMap((group) => group.tabs).filter((tab) => tab.input instanceof vscode.TabInputWebview && tab.input.viewType.endsWith(TAB));
const anyTabs = () => vscode.window.tabGroups.all.some((group) => group.tabs.length);

const PAGE = { enableScripts: true, localResourceRoots: [] };

function dress(target, file) {
  panel = target;
  panel.iconPath = vscode.Uri.file(file);
  panel.webview.options = PAGE;
  if (!pages.has(panel.webview)) fill(panel);
  panel.onDidDispose(() => {
    if (panel === target) panel = null;
  });
}

// The picture as a file, for the tab and the list. Each picture gets its own, because VS Code doesn't
// read a file twice.
function iconFile(svg) {
  const folder = context.storageUri.fsPath;
  const file = path.join(folder, `icon-${createHash('sha1').update(svg).digest('hex').slice(0, 12)}.svg`);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, svg);
  }
  return file;
}

async function showInTab(svg) {
  const tabs = findTabs();
  if (!svg) {
    if (tabs.length) await vscode.window.tabGroups.close(tabs, true);
    return;
  }
  const file = iconFile(svg);
  if (panel) {
    dress(panel, file);
  } else if (tabs.length && context.workspaceState.get('tabIcon') === file) {
    // VS Code brought the tab back as it was.
  } else {
    if (tabs.length) await vscode.window.tabGroups.close(tabs, true);
    waiting = !anyTabs(); // not as the only thing in an empty window
    if (waiting) return;
    await openTab(file);
  }
  await context.workspaceState.update('tabIcon', file);
}

// Opens the tab, pins it, and goes back to what was in front: VS Code can only pin the tab in front.
async function openTab(file) {
  const group = vscode.window.tabGroups.activeTabGroup;
  const before = group.activeTab;
  const opened = vscode.window.createWebviewPanel(TAB, project.name, { viewColumn: group.viewColumn, preserveFocus: false }, PAGE);
  dress(opened, file);
  for (let i = 0; i < 40 && !opened.active; i++) await wait(50);
  if (!opened.active) return;
  await run('workbench.action.pinEditor');
  if (before) await run('workbench.action.openPreviousRecentlyUsedEditorInGroup');
}

// ---------- showing it ----------

let last = Promise.resolve();
let preview = () => {}; // shows what's in the title bar or at the side in another size for now
// One at a time, in the order asked.
function show() {
  last = last.then(async () => {
    const svg = await icon();
    shownIcon = svg;
    const where = settings().get('show');
    const slot = svg && where !== 'tab' ? takeSlot(svg) : 0;
    if (slot) used.add(slot);
    // Until the title bar or the side is ready, the toolbar has it.
    const frame = canShow();
    preview = (size) => titlebar.show(titleFolder(), frame ? slot : 0, svg, where, size);
    preview(settings().get('size'));
    await showInToolbar(frame ? 0 : slot);
    await showInTab(where === 'both' || where === 'tab' ? svg : null);
    tell();
  }).catch((err) => console.error('Project Favicon:', err));
  return last;
}

async function pick(picked) {
  await context.workspaceState.update('choice', picked);
  await show();
}

// ---------- choosing another ----------

const line = (label) => ({ label, kind: vscode.QuickPickItemKind.Separator });
const visit = (url) => vscode.env.openExternal(vscode.Uri.parse(url));

async function change() {
  const found = (await findIcons().catch(() => [])).slice(0, 8);
  const previews = await Promise.all(found.map((file) => readPicture(vscode.Uri.joinPath(project.folder.uri, file)).then((svg) => vscode.Uri.file(iconFile(svg)), () => undefined)));
  const at = choice();
  const uses = (file, i) => (at?.kind === 'file' ? at.path === file : !at && i === 0);
  const items = [
    ...(found.length ? [line('Found in this project')] : []),
    ...found.map((file, i) => ({
      label: path.posix.basename(file),
      description: [path.posix.dirname(file).replace(/^\.$/, ''), uses(file, i) ? '✓' : ''].filter(Boolean).join('  '),
      iconPath: previews[i], // not the file itself: VS Code doesn't show an .ico here
      run: () => pick(i === 0 ? undefined : { kind: 'file', path: file }),
    })),
    line('Your own'),
    { label: '$(file-media) An image…', description: at?.kind === 'image' ? `${at.name}  ✓` : 'PNG, SVG, ICO, JPG or WebP', run: pickImage },
    { label: '$(smiley) An emoji…', description: at?.kind === 'emoji' ? `${at.emoji}  ✓` : '', run: pickEmoji },
    { label: `$(symbol-text) The letter ${letterOf(project.name)}`, description: at?.kind === 'letter' ? '✓' : 'On a colour of its own', run: () => pick({ kind: 'letter' }) },
    line(''),
    { label: '$(settings-gear) Where to show it, and how large…', run: openSettings },
    { label: '$(circle-slash) No icon in this project', description: at?.kind === 'none' ? '✓' : '', run: () => pick({ kind: 'none' }) },
    line(''),
    { label: '$(heart) Support the creator', run: () => visit(LINKS.donate) },
    { label: '$(globe) Visit creator website', run: () => visit(LINKS.website) },
  ];
  const picked = await vscode.window.showQuickPick(items, { title: `Icon for ${project.name}`, placeHolder: 'Pick an icon for this project', matchOnDescription: true });
  await picked?.run();
}

async function pickImage() {
  const [file] = (await vscode.window.showOpenDialog({ title: `Icon for ${project.name}`, openLabel: 'Use as icon', filters: { Images: ENDINGS } })) ?? [];
  if (!file) return;
  try {
    // A copy, so the original can be moved or deleted.
    await pick({ kind: 'image', name: path.posix.basename(file.path), svg: await readPicture(file) });
  } catch (err) {
    vscode.window.showErrorMessage(`Project Favicon: ${err.message}`);
  }
}

// The first emoji in a text, whole (a flag or a family is several characters).
const emojiIn = (text) => [...new Intl.Segmenter().segment(text)].map((s) => s.segment).find((s) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(s));

function pickEmoji() {
  return new Promise((resolve) => {
    const list = vscode.window.createQuickPick();
    const known = EMOJIS.map(({ emoji, words }) => ({ label: `${emoji}  ${words}`, emoji }));
    list.title = `Emoji for ${project.name}`;
    list.placeholder = 'Search, or type any emoji (Windows key and . opens the emoji panel)';
    list.items = known;
    list.onDidChangeValue((value) => {
      const own = emojiIn(value);
      list.items = own ? [{ label: `${own}  Use this one`, emoji: own, alwaysShow: true }, ...known] : known;
    });
    list.onDidAccept(async () => {
      const [picked] = list.selectedItems;
      list.hide();
      if (picked) await pick({ kind: 'emoji', emoji: picked.emoji });
    });
    list.onDidHide(() => {
      list.dispose();
      resolve();
    });
    list.show();
  });
}

// ---------- the settings page ----------

const pages = new Set(); // the pages that are open: this one, and the small tab
let settingsPanel = null;
let shownIcon = null; // the icon that shows now, as SVG

function fill(target) {
  const { webview } = target;
  pages.add(webview);
  target.onDidDispose(() => pages.delete(webview));
  webview.onDidReceiveMessage((message) => hear(webview, message));
  webview.html = page.html(randomUUID(), LINKS, titlebar.SIZES);
}

// What's still to be done before it shows where it should: [what, why, the button], or null.
function toDo() {
  if (!inFrame() || canShow() || !shownIcon) return null;
  const now = 'Until then, the icon is in the toolbar at the right of the tabs.';
  if (!titlebar.possible()) return [`The icon can't show ${spot()} here`, 'It is in the toolbar at the right of the tabs instead.', ''];
  if (atSide() && !sideThere()) return ["VS Code's icons aren't at the side now", `That's the setting “Activity Bar: Location”. ${now}`, ''];
  if (!titlebar.added()) return ['One more step', `VS Code needs a line in one of its files to show it ${spot()}. ${now}`, 'Add the Line…'];
  return titled ? ['Restart VS Code', `Close all its windows and open it again. ${now}`, ''] : ['Load this window again', `Then the icon shows ${spot()}. ${now}`, 'Reload This Window'];
}

function tell(webviews = pages) {
  const state = { svg: shownIcon, name: project.name, place: settings().get('show'), size: settings().get('size'), frame: inFrame(), waiting: toDo(), added: titlebar.possible() && !!titlebar.added() };
  for (const webview of webviews) webview.postMessage(state);
}

async function hear(webview, { set, value }) {
  const { least, most } = titlebar.SIZES;
  if (set === 'ready') tell([webview]);
  else if (set === 'change') change();
  else if (set === 'takeOut') takeOut();
  else if (set === 'place' && page.PLACES.includes(value)) await goTo(value);
  else if (set === 'preview' && value >= least && value <= most && canShow()) preview(value);
  else if (set === 'size' && value >= least && value <= most) await settings().update('size', value, vscode.ConfigurationTarget.Global);
  else if (set === 'finish') await (titlebar.added() ? run('workbench.action.reloadWindow') : readyFrame({ picked: true, here: true }));
}

async function goTo(place) {
  if (place !== settings().get('show')) await setPlace(place);
  await readyFrame({ picked: true, here: true });
}

function openSettings() {
  if (settingsPanel) return settingsPanel.reveal();
  settingsPanel = vscode.window.createWebviewPanel('projectFavicon.settings', 'Project Favicon', vscode.window.tabGroups.activeTabGroup.viewColumn, { ...PAGE, retainContextWhenHidden: true });
  settingsPanel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'icon.png');
  settingsPanel.onDidDispose(() => (settingsPanel = null));
  fill(settingsPanel);
}

// ---------- starting ----------

exports.activate = async (extension) => {
  context = extension;
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;
  const file = vscode.workspace.workspaceFile;
  project = {
    key: (file ?? folder.uri).toString(),
    name: file?.scheme === 'file' ? path.basename(file.path).replace(/\.code-workspace$/, '') : folder.name,
    folder,
  };

  titled = titlebar.possible() && !!titlebar.added();
  if (titled) {
    // After an update of this extension the style sheet may be another one. VS Code can keep the one it has
    // read even when a window is loaded again, so what's new in it waits until VS Code has been restarted.
    if (titlebar.writeSheet(titleFolder(), SLOTS)) await context.globalState.update('title.sheet', process.ppid);
    sided = context.globalState.get('title.sheet') !== process.ppid; // VS Code itself: another one after a restart
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('projectFavicon.change', change),
    vscode.commands.registerCommand('projectFavicon.where', openSettings),
    vscode.commands.registerCommand('projectFavicon.takeOut', takeOut),
    ...Array.from({ length: SLOTS }, (_, i) => vscode.commands.registerCommand(`projectFavicon.slot${i + 1}`, change)),
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      const moved = e.affectsConfiguration('workbench.activityBar.location') && atSide();
      if (!moved && !e.affectsConfiguration('projectFavicon')) return;
      await show();
      if (moved || e.affectsConfiguration('projectFavicon.show')) await readyFrame({ picked: true });
    }),
    vscode.window.onDidChangeWindowState((state) => state.focused && readyFrame()),
    vscode.window.tabGroups.onDidChangeTabs((e) => {
      if (!waiting || !e.opened.length) return;
      waiting = false;
      show();
    }),
    vscode.window.registerWebviewPanelSerializer(TAB, {
      deserializeWebviewPanel: async (restored) => {
        panel = restored;
        await show();
      },
    }),
  );
  await show();
  readyFrame();
};
