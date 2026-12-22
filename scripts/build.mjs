import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// Copy only active site files into public/ (never Vidi/ or server files)
fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(outDir, 'index.html'));

for (const dirName of ['js', 'frames', 'Media']) {
  const src = path.join(rootDir, dirName);
  const dest = path.join(outDir, dirName);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true });
  }
}

console.log('Built static output into public/ (excluding unlinked assets).');
