import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tells the offline copy which files this build is made of. The name changes with them.
function offlineFiles() {
  let out;
  return {
    name: 'offline-files',
    apply: 'build',
    configResolved(c) {
      out = join(c.root, c.build.outDir);
    },
    async closeBundle() {
      const all = (await readdir(out, { recursive: true, withFileTypes: true }))
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).slice(out.length + 1));
      const files = all.filter((f) => f !== 'sw.js' && f !== 'index.html').sort(),
        hash = createHash('sha256');
      for (const f of ['index.html', ...files]) hash.update(await readFile(join(out, f)));
      const sw = await readFile(join(out, 'sw.js'), 'utf8');
      await writeFile(
        join(out, 'sw.js'),
        sw
          .replace("'__VERSION__'", `'${hash.digest('hex').slice(0, 10)}'`)
          .replace("['__FILES__']", JSON.stringify(['./', ...files])),
      );
    },
  };
}

const server = { host: '127.0.0.1', port: 8792, strictPort: true };
// Relative addresses, so it also works in a subfolder such as GitHub Pages.
const made = new Date().toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
});
export default defineConfig({
  define: { __MADE__: JSON.stringify(made) },
  base: './',
  plugins: [react(), offlineFiles()],
  server,
  preview: server,
});
