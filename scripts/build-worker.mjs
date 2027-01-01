import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';

mkdirSync('dist-worker', { recursive: true });

await build({
  entryPoints: ['worker/index.js'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  outfile: 'dist-worker/worker.js',
  external: ['node:crypto', 'node:zlib', 'node:buffer', 'cloudflare:sockets'],
  logLevel: 'info',
});
