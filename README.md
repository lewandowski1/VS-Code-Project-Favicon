# Project Favicon

Shows each project's own icon in its VS Code window, so with several windows open you see at a glance which is which.

It finds the project's favicon by itself. Without one, you get the project's first letter on a colour of its own. And in every project, favicon or not, you can pick something else: **any image** or **any emoji**.

## Use

At first the icon is in front of the tabs, as a small pinned tab, and in the toolbar at the right of the tabs. Click the one in the toolbar to change it. Wherever it shows, **Project Favicon: Change Icon…** in the command palette (F1) does the same:

- **Found in this project**: the icons it found, the best one first. That's the one it uses until you pick another.
- **An image…**: a PNG, SVG, ICO, JPG or WebP from anywhere on your computer, up to 3 MB. It keeps a copy, so the original can go.
- **An emoji…**: search the list, or type or paste any emoji.
- **The letter**: the project's first letter.
- **Where to show it, and how large…**: opens the settings, with a picture of each place. They go for all projects.
- **No icon in this project**.

Your choice is kept in VS Code itself, so nothing is written in your project.

## In the title bar or at the side

In the settings (**Project Favicon: Settings** in the command palette) you can also have it in the title bar:

- **instead of the VS Code logo**,
- **beside the VS Code logo**, or
- **beside the project's name**.

Or with the icons at the side (Explorer, Search and so on), **at the top**, **at the bottom**, or **instead of the Explorer icon**, which still opens the Explorer.

VS Code doesn't let an extension put a picture there. So this adds one line to one of VS Code's own files (`workbench.html`), which Microsoft doesn't support. It asks you first, and then:

- Windows may ask for your permission, for "Windows PowerShell". That's what puts the line in.
- Each window shows it once that window is loaded again.
- VS Code says once that its installation "appears to be corrupt". It works as before: click the gear on that message and choose **Don't Show Again**.
- An update of VS Code takes the line out. You're asked whether to put it back, and until then the icon is in the toolbar.

To undo it, run **Project Favicon: Take the Line Out of VS Code**. Do that before you uninstall the extension, too. This works on Windows and Linux, not on a Mac.

## Good to know

- An extension can't change the icon on the taskbar or in Alt+Tab.
- Closing the small tab closes it until the window is opened again. To be rid of it, pick **Toolbar** in the settings.
- Pinned tabs are only as wide as their icon with this extension. To have them wide again, set `workbench.editor.pinnedTabSizing` to `normal` in your settings.

## How it works

| File | What it does |
| --- | --- |
| `extension.js` | Shows the icon, and the menus for picking another. |
| `find.js` | Which file in a project is its icon: by its name and where it is, or because `package.json` or `manifest.json` says so. |
| `pictures.js` | Makes one small SVG of whatever the icon is. |
| `emojis.js` | The emojis in the list. |
| `page.js` | The settings page. |
| `titlebar.js` | The title bar and the side: the line in VS Code's file, and the style sheet it loads. |

The toolbar can only show pictures that `package.json` names, so there are 60 buttons there (`projectFavicon.slot1` to `slot60`), each with a file of its own in `slots/`. Every window takes one and only shows that one.

To build it: `npx @vscode/vsce package`. To install the result: `code --install-extension project-favicon-1.2.0.vsix`.

## Links

- [Support the creator](https://nikma.xyz/donate/)
- [nikma.xyz](https://nikma.xyz), with my other extensions
- [@xnikma on X](https://x.com/xnikma), for questions and ideas

## License

MIT
