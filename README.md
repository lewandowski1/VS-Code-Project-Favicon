# Project Favicon

Shows each project's own icon in its VS Code window, so with several windows open you see at a glance which is which.

It finds the project's favicon by itself. Without one, you get the project's first letter on a colour of its own. And in every project, favicon or not, you can pick something else: **any image** or **any emoji**.

## Use

The icon is in front of the tabs, as a small pinned tab, and in the toolbar at the right of the tabs. Click the one in the toolbar to change it (or run **Project Favicon: Change Icon…** from the command palette):

- **Found in this project**: the icons it found, the best one first. That's the one it uses until you pick another.
- **An image…**: a PNG, SVG, ICO, JPG or WebP from anywhere on your computer, up to 3 MB. It keeps a copy, so the original can go.
- **An emoji…**: search the list, or type or paste any emoji.
- **The letter**: the project's first letter.
- **Where to show it…**: in front of the tabs, in the toolbar, or both. This goes for all projects.
- **No icon in this project**.

Your choice is kept in VS Code itself, so nothing is written in your project.

## Good to know

- VS Code doesn't let an extension change the icon in the title bar, on the taskbar or in Alt+Tab.
- Closing the small tab closes it until the window is opened again. To be rid of it, pick **In the toolbar** under **Where to show it…**.
- Pinned tabs are only as wide as their icon with this extension. To have them wide again, set `workbench.editor.pinnedTabSizing` to `normal` in your settings.

## How it works

| File | What it does |
| --- | --- |
| `extension.js` | Shows the icon, and the menus for picking another. |
| `find.js` | Which file in a project is its icon: by its name and where it is, or because `package.json` or `manifest.json` says so. |
| `pictures.js` | Makes one small SVG of whatever the icon is. |
| `emojis.js` | The emojis in the list. |

The toolbar can only show pictures that `package.json` names, so there are 60 buttons there (`projectFavicon.slot1` to `slot60`), each with a file of its own in `slots/`. Every window takes one and only shows that one.

To build it: `npx @vscode/vsce package`. To install the result: `code --install-extension project-favicon-1.0.0.vsix`.

## License

MIT
