// Copies the screenshot reader's files from node_modules into public/ocr so they are served
// from our own site. Nothing is ever fetched from a CDN. Runs before dev and build.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'ocr');
const core = join(root, 'node_modules', 'tesseract.js-core');
const lang = join(root, 'node_modules', '@tesseract.js-data', 'eng', '4.0.0_best_int');

const files = [
  [join(root, 'node_modules', 'tesseract.js', 'dist', 'worker.min.js'), 'worker.min.js'],
  // The three LSTM-only core builds the worker can pick by CPU feature (wasm is inside the .js).
  ...['tesseract-core-relaxedsimd-lstm', 'tesseract-core-simd-lstm', 'tesseract-core-lstm'].map(
    (n) => [join(core, `${n}.wasm.js`), `${n}.wasm.js`],
  ),
  // Smaller integer-quantised "best" model.
  [join(lang, 'eng.traineddata.gz'), 'eng.traineddata.gz'],
];

for (const [src] of files) {
  if (!existsSync(src)) {
    console.error(`copy-ocr-assets: missing ${src}. Run npm install.`);
    process.exit(1);
  }
}
// Licence texts that ship with the build, taken only from files in node_modules.
const licenseOut = join(root, 'public', 'licenses');
const nm = join(root, 'node_modules');
const licenses = [
  [join(nm, 'tesseract.js', 'dist', 'worker.min.js.LICENSE.txt'), 'worker.min.js.LICENSE.txt'],
  [join(nm, 'tesseract.js', 'LICENSE.md'), 'tesseract.js-LICENSE.md'],
  [join(nm, 'tesseract.js-core', 'LICENSE'), 'tesseract.js-core-LICENSE.txt'],
  [join(nm, '@fontsource-variable', 'atkinson-hyperlegible-next', 'LICENSE'), 'atkinson-hyperlegible-next-OFL.txt'],
  [join(nm, 'uqr', 'LICENSE'), 'uqr-LICENSE.txt'],
];
for (const [src] of licenses) {
  if (!existsSync(src)) {
    console.error(`copy-ocr-assets: missing licence ${src}. Run npm install.`);
    process.exit(1);
  }
}
rmSync(licenseOut, { recursive: true, force: true });
mkdirSync(licenseOut, { recursive: true });
for (const [src, name] of licenses) copyFileSync(src, join(licenseOut, name));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [src, name] of files) copyFileSync(src, join(out, name));
for (const f of readdirSync(out)) {
  console.log(`copy-ocr-assets: ${f} ${(statSync(join(out, f)).size / 1e6).toFixed(2)} MB`);
}
