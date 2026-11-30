import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist', 'ui');
const outFile = path.join(outDir, 'app.html');

fs.mkdirSync(outDir, { recursive: true });

const result = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'ui', 'app.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  platform: 'browser',
});

const js = result.outputFiles[0]?.text ?? '';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GitHub Workspace</title>
</head>
<body>
  <div id="root"></div>
  <script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(outFile, html, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
console.log(`Built ${outFile} (${(bytes / 1024).toFixed(1)} KiB)`);
