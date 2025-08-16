/* eslint-env node */
// Generates placeholder PNGs for Expo asset fields referenced in app.json
// These are minimal 1x1 transparent PNGs; replace with branded images later.
const fs = require('fs');
const path = require('path');
const { Buffer } = require('buffer');

// Use project root as base to avoid __dirname lints
const outDir = path.join(process.cwd(), 'assets', 'images');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// 1x1 transparent PNG (base64)
const tinyPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=';
const files = [
  { name: 'icon.png', data: tinyPngB64 },
  { name: 'adaptive-icon.png', data: tinyPngB64 },
  { name: 'splash-icon.png', data: tinyPngB64 },
];

for (const f of files) {
  const p = path.join(outDir, f.name);
  fs.writeFileSync(p, Buffer.from(f.data, 'base64'));
  console.log('Wrote', p);
}

console.log('Placeholder assets generated. Replace with real images when ready.');
