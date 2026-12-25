// Writes a .br and a .gz next to every text file, so the server never compresses on the fly.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
let from = 0, to = 0;
for (const e of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !/\.(html|js|css|json|xml|txt|svg)$/.test(e.name)) continue;
  const f = join(e.parentPath ?? e.path, e.name), b = readFileSync(f);
  const br = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } });
  writeFileSync(`${f}.br`, br); writeFileSync(`${f}.gz`, gzipSync(b, { level: 9 }));
  from += b.length; to += br.length;
}
console.log(`✓ compressed text files: ${(from / 1e6).toFixed(1)} MB -> ${(to / 1e6).toFixed(1)} MB`);
