// Copies the dependency-free reference modules into site/lib so the landing page runs the REAL scoring code in the browser.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('site/lib', { recursive: true });
for (const f of ['algorithm.js', 'algorithm.config.js', 'tables.js', 'synth.js', 'canonical.js']) copyFileSync('src/' + f, 'site/lib/' + f);
console.log('site/lib updated');
