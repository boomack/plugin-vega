/* jshint esversion: 6 */

const path = require('path');
const fs = require('fs');

const srcFile = path.join(__dirname, 'node_modules', 'vega', 'build', 'vega.min.js');
const trgFile = path.join(__dirname, 'vendor', 'vega.min.js');

fs.mkdirSync(path.dirname(trgFile), { recursive: true });
fs.copyFileSync(srcFile, trgFile);
