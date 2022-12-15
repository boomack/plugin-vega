/* jshint esversion: 8 */

const path = require('path');
const fs = require('fs');

const nodeModulesDir = path.join(__dirname, 'node_modules');
const trgDir = path.join(__dirname, 'vendor');
const files = [
	{
		src: path.join(nodeModulesDir, 'vega', 'build', 'vega.min.js'),
		trg: 'vega.min.js'
	},
	{
		src: path.join(nodeModulesDir, 'vega-lite', 'build', 'vega-lite.min.js'),
		trg: 'vega-lite.min.js',
	},
	{
		src: path.join(nodeModulesDir, 'vega-embed', 'build', 'vega-embed.min.js'),
		trg: 'vega-embed.min.js',
	}
];

fs.mkdirSync(trgDir, { recursive: true });
files.forEach(({src, trg}) => {
	fs.copyFileSync(src, path.join(trgDir, trg));
});
