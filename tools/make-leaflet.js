// Copies the Leaflet map library into src/vendor/leaflet.js, so the map in
// Rally doesn't need to download it from another website. Run: npm run leaflet
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'node_modules', 'leaflet', 'dist');
const js = fs.readFileSync(path.join(dir, 'leaflet.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'leaflet.css'), 'utf8');
const out = `// Leaflet 1.9.4 (BSD-2-Clause, © Volodymyr Agafonkin, CloudMade). Made by tools/make-leaflet.js — don't edit.\nexport const LEAFLET_JS = ${JSON.stringify(js)};\nexport const LEAFLET_CSS = ${JSON.stringify(css)};\n`;
fs.writeFileSync(path.join(__dirname, '..', 'src', 'vendor', 'leaflet.js'), out);
console.log('Made src/vendor/leaflet.js', Math.round(out.length / 1024), 'KB');
