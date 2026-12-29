// Finds a project's own icon: its favicon, or what comes closest (an app icon, an extension's icon, a
// logo). Works on paths only, so it can be tested without VS Code.

const ENDINGS = ['svg', 'png', 'ico', 'webp', 'jpg', 'jpeg'];
const GLOB = `**/{favicon,Favicon,icon,Icon,apple-touch-icon,apple-icon,app-icon,logo,Logo}*.{${ENDINGS.join(',')}}`;
// Built files and other people's code.
const SKIP = '**/{node_modules,.git,dist,build,out,target,vendor,coverage,.next,.nuxt,.output,.vercel,.netlify,.svelte-kit,.astro,.cache,.data,.venv,venv,__pycache__,bin,obj}/**';

// The better the name says "this is the site's icon", the lower.
const NAMES = [
  /^favicon$/, /^favicon[-_.]?\d+(x\d+)?$/, /^icon$/, /^app-?icon$/, /^apple-(touch-)?icon/, /^icon[-_@]?\d+(x\d+)?$/, /^logo$/, /^(favicon|icon|logo)[-_.]/,
];
// Where projects keep it.
const PLACES = /^(public|static|app|src\/app|src|assets|public\/(icons|images|brand|assets)|src\/assets|icons|images|img|media|resources|www|web|site)$/;
const ASIDE = /(^|\/)(tests?|__tests__|fixtures|examples?|demo|docs|backups?|old|tmp|temp|templates?|samples?)(\/|$)/i;

function score(path) {
  const parts = path.split('/');
  const file = parts.pop();
  const folder = parts.join('/');
  const dot = file.lastIndexOf('.');
  const [name, ending] = [file.slice(0, dot).toLowerCase(), file.slice(dot + 1).toLowerCase()];
  const named = NAMES.findIndex((pattern) => pattern.test(name));
  if (named < 0 || !ENDINGS.includes(ending)) return null;
  const pixels = Number(name.match(/\d+/)?.[0]) || 0;
  return (
    named * 10 +
    (folder === '' || PLACES.test(folder) ? 0 : 25 + parts.length * 5) +
    (ASIDE.test(folder) ? 60 : 0) +
    ENDINGS.indexOf(ending) + // sharp at any size first, and .ico files after pictures
    (ending === 'ico' ? 10 : 0) + // so a favicon-192.png beats a favicon.ico
    (pixels ? (pixels < 48 ? 8 : 1 - Math.min(pixels, 512) / 1000) : 0)
  );
}

// The paths (with "/", from the project's folder) that look like its icon, best first. `declared` are
// ones that the project's own files name as its icon: those win.
function rank(paths, declared = []) {
  const scored = paths.map((path) => [path, declared.includes(path) ? -1 : score(path)]).filter(([, s]) => s !== null);
  return scored.sort((a, b) => a[1] - b[1] || a[0].length - b[0].length).map(([path]) => path);
}

// The icon in a package.json (a VS Code extension) or a manifest.json (a browser extension).
function declaredIn(json) {
  const clean = (path) => (typeof path === 'string' && !path.includes(':') ? path.replace(/^\.?\//, '') : null);
  if (json?.manifest_version && json.icons) return clean(Object.entries(json.icons).sort((a, b) => b[0] - a[0])[0]?.[1]);
  return clean(json?.icon);
}

module.exports = { GLOB, SKIP, ENDINGS, rank, declaredIn };
