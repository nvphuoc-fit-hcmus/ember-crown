// Gom game vào www/ để chạy hoàn toàn không cần mạng: Phaser + phông chữ đóng gói sẵn, bỏ mọi liên kết CDN.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const M = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), R = path.join(M, '..'), W = path.join(M, 'www'), nm = path.join(M, 'node_modules');
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(path.join(W, 'vendor'), { recursive: true });
for (const d of ['src', 'assets']) fs.cpSync(path.join(R, d), path.join(W, d), { recursive: true, filter: f => !/bg_world\.webp$/.test(f) });
fs.copyFileSync(path.join(R, 'data.js'), path.join(W, 'data.js')); fs.copyFileSync(path.join(nm, 'phaser/dist/phaser.min.js'), path.join(W, 'vendor/phaser.min.js'));
const faces = [['be-vietnam-pro', 'Be Vietnam Pro', ['vietnamese', 'latin'], [500, 700]], ['playfair-display-sc', 'Playfair Display SC', ['vietnamese', 'latin'], [700]]];
const range = { vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB', latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' };
let css = ''; for (const [pkg, fam, subs, ws] of faces) for (const s of subs) for (const w of ws) { const f = `${pkg}-${s}-${w}-normal.woff2`; fs.copyFileSync(path.join(nm, '@fontsource', pkg, 'files', f), path.join(W, 'vendor', f)); css += `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(${f}) format("woff2");unicode-range:${range[s]}}\n`; }
fs.writeFileSync(path.join(W, 'vendor/fonts.css'), css);
await build({ entryPoints: [path.join(M, 'native/entry.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: path.join(W, 'native.js') });
let h = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
h = h.replace(/<link rel="stylesheet" href="https:\/\/cdn[^>]*>\s*/g, '').replace('</title>', '</title>\n<link rel="stylesheet" href="vendor/fonts.css">');
const js = [...h.matchAll(/<script src="([^"]+)"><\/script>\s*/g)].map(m => m[1].startsWith('http') ? 'vendor/phaser.min.js' : m[1]);
h = h.replace(/<script src="[^"]+"><\/script>\s*/g, '');
// khôi phục bản lưu xong mới nạp game
h = h.replace('</body>', `<script src="native.js"></script>\n<script>EC_NATIVE.ready.then(function(){${JSON.stringify(js)}.forEach(function(u){var s=document.createElement('script');s.src=u;s.async=false;document.body.appendChild(s);});});</script>\n</body>`);
// WebView Android cũ trả env(safe-area-*) = 0: ưu tiên biến do Capacitor chèn, không có thì dùng env
const safe = t => t.replace(/env\(safe-area-inset-(top|right|bottom|left)\)/g, 'var(--safe-area-inset-$1, env(safe-area-inset-$1, 0px))'); h = safe(h);
for (const f of fs.readdirSync(path.join(W, 'src'))) { const q = path.join(W, 'src', f); fs.writeFileSync(q, safe(fs.readFileSync(q, 'utf8'))); }
if (/https?:\/\/(cdn|unpkg|fonts)/.test(h)) throw new Error('Còn liên kết CDN trong index.html');
fs.writeFileSync(path.join(W, 'index.html'), h);
const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log('www/', (size(W) / 1048576).toFixed(1), 'MB,', js.length, 'script');
