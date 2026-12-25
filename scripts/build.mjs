// site/ -> dist/: plain files, no bundler. Adds three.js and stamps the 3D files with a version,
// so browsers can keep them for a year and still get new ones after a change.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
cpSync(join(root, 'site'), dist, { recursive: true });
mkdirSync(join(dist, 'vendor'), { recursive: true });
cpSync(join(root, 'node_modules/three/build/three.min.js'), join(dist, 'vendor/three.min.js'));

const h = createHash('sha256');
for (const dir of ['m', 't']) for (const f of readdirSync(join(dist, dir)).sort()) h.update(f).update(readFileSync(join(dist, dir, f)));
const v = h.digest('hex').slice(0, 10), index = join(dist, 'm/index.js');
writeFileSync(index, `${readFileSync(index, 'utf8')}\n;window.KIT.v=${JSON.stringify(v)};\n`);
console.log(`✓ site copied, 3D files version ${v}`);
