import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const srcDir = resolve(rootDir, 'node_modules/stockfish/bin');
const destDir = resolve(rootDir, 'public/engine');

const files = [
  'stockfish-19-lite-single.js',
  'stockfish-19-lite-single.wasm',
  'stockfish-19-asm.js',
];

if (existsSync(srcDir)) {
  mkdirSync(destDir, { recursive: true });
  for (const file of files) {
    const from = resolve(srcDir, file);
    const to = resolve(destDir, file);
    if (existsSync(from)) {
      copyFileSync(from, to);
    }
  }
  console.log('[sync-engine] Stockfish 19 WASM/ASM assets ready in public/engine/');
}
