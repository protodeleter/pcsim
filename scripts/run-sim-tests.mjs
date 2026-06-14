import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const outfile = resolve(rootDir, 'node_modules/.tmp/sim-tests.mjs');

await mkdir(dirname(outfile), { recursive: true });
await build({
  bundle: true,
  entryPoints: [resolve(rootDir, 'tests/sim.test.ts')],
  format: 'esm',
  outfile,
  platform: 'node',
  sourcemap: 'inline',
  target: 'node24',
});

const child = spawn(process.execPath, ['--test', outfile], {
  cwd: rootDir,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});
