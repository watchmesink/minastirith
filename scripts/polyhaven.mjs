// Offline, integrity-checked source cache. Not part of the web viewer.
import { mkdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const root = fileURLToPath(new URL('../', import.meta.url));
export const cache = path.join(root, 'node_modules/.cache/minas-scans');
export const target = path.join(root, 'public/textures');
await mkdir(cache, { recursive: true });
await mkdir(target, { recursive: true });
const run = promisify(execFile);
async function fetchFile(url, name, checksum) {
  const file = path.join(cache, name);
  let data = await readFile(file).catch(() => undefined);
  const valid = () => data && (!checksum || createHash('md5').update(data).digest('hex') === checksum);
  if (!valid()) {
    await run('curl', ['-fsSL', '--max-time', '480', '--retry', '3', '-A', 'MinasTirithScene/1.0 (asset preparation)', url, '-o', file]);
    data = await readFile(file);
    if (!valid()) throw Error('Corrupt download ' + name);
  }
  return data;
}
export const readMap = ({url, md5}) => fetchFile(url, path.basename(url), md5);
export const metadata = async id => JSON.parse(await fetchFile('https://api.polyhaven.com/files/' + id, id + '.json'));
