/* jshint esversion: 6 */

const path = require('path');
const yaml = require('yaml');
const uuid = require('uuid/v4');

function buildViewCode(eId, renderer, hover) {
	return `
		view = new vega.View(runtime, {
			logLevel: vega.Warn,
			container: "#vega-view-${eId}",
			renderer: "${renderer}",
			hover: ${hover ? "true" : "false"},
		});
`;
}

function buildRunCode(eId, fit, reasureSize) {
	const fitWidth =
		fit === true || fit === 'both' ||
		fit === 'width' || fit === 'horizontal' || fit === 'horizontally';
	const fitHeight =
		fit === true ||	fit === 'both' ||
		fit === 'height' ||	fit === 'vertical' || fit === 'vertically';
	const widthExpr = 'size.width';
	const heightExpr = 'size.height - 10';
	let code = '';
	if (fitWidth || fitHeight) {
		if (reasureSize) {
			if (fitWidth) code += 'var lastWidth = 0;';
			if (fitHeight) code += 'var lastHeight = 0;';
		}
		code += `boomack.registerSlotResizeHandler('#vega-view-${eId}', function (size, zoomedSize) {`;
		code += `console.log('RESIZE', size, zoomedSize);`
		if (fitWidth) {
			// code += `console.log('FIT WIDTH', size.width);`
			code += `view.width(${widthExpr});`;
		}
		if (fitHeight) {
			// code += `console.log('FIT HEIGHT', size.height - 8);`
			code += `view.height(${heightExpr});`;
		}
		// code += 'view.resize();';
		if (reasureSize) {
			code += 'if (';
			if (fitWidth) code += 'lastWidth != size.width';
			if (fitWidth && fitHeight) code += ' && ';
			if (fitHeight) code += 'lastHeight != size.height';
			code += ') {';
			code +=
				'view.runAsync().then(function () {';
			if (fitWidth) code +=
					`view.width(${widthExpr});`;
			if (fitHeight) code +=
					`view.height(${heightExpr});`;
			code +=
					'view.run();' +
				'});';
			code +=
				'} else {' +
					'view.run();' +
				'}';
			if (fitWidth) code += 'lastWidth = size.width;';
			if (fitHeight) code += 'lastHeight = size.height;';
		} else {
			code += 'view.run();';
		}
		code += '});';
	} else {
		code += 'view.run();';
	}
	return code;
}

function textTransformationVega (text, options) {
	const spec = yaml.parse(text);
	const vegaOptions = options.vega || {};
	const fit = vegaOptions.fit;
	const renderer = vegaOptions.renderer || 'svg';
	const hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	const eId = uuid();
	const viewCode = buildViewCode(eId, renderer, hover);
	const runCode = buildRunCode(eId, fit, true);
	const result = `<div id="vega-view-${eId}">Loading Vega Visualization...</div>
<script>boomack.run(function () {
	var spec = ${JSON.stringify(spec)};
	spec = boomack.replaceThemeProperties(spec);
	var runtime, view;
	try {
		runtime = vega.parse(spec, boomack.vegaConfig);
		${viewCode}
		${runCode}
	} catch (err) {
		$('#vega-view-${eId}').replaceWith('<div class="ui error message">Loading Vega Visualization...<div class="header">Error in Vega specification</div><div class="content">' + err.message + '</div></div>');
	}
});</script>`;
	return {
		text: result,
		requires: ['vega'],
	};
}

function textTransformationVegaLite (text, options) {
	var liteSpec = yaml.parse(text);
	var vegaOptions = options.vega || {};
	var fit = vegaOptions.fit;
	var renderer = vegaOptions.renderer || 'svg';
	var hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	var eId = uuid();
	const viewCode = buildViewCode(eId, renderer, hover);
	const runCode = buildRunCode(eId, fit, true);
	var result = `<div id="vega-view-${eId}">Loading Vega Lite Visualization...</div>
<script>boomack.run(function () {
	var liteSpec = ${JSON.stringify(liteSpec)};
	var spec, runtime, view;
	try {
		spec = vegaLite.compile(boomack.replaceThemeProperties(liteSpec), { config: boomack.vegaConfig }).spec;
		runtime = vega.parse(spec);
		${viewCode}
		${runCode}
	} catch (err) {
		viewDiv.replaceWith('<div class="ui error message">Loading Vega Visualization...<div class="header">Error in Vega specification</div><div class="content">' + err.message + '</div></div>');
	}
});</script>`;
	return {
		text: result,
		requires: ['vega', 'vega-lite'],
	};
}

module.exports = {
	id: 'vega',
	textTransformations: {
		'vega': textTransformationVega,
		'vega-lite': textTransformationVegaLite,
	},
	clientResourceGroups: {
		'vega': [
			{
				type: 'application/javascript',
				path: path.join(__dirname, 'vendor', 'vega.min.js'),
			},
			{
				type: 'application/javascript',
				path: path.join(__dirname, 'vega-config.js'),
			}
		],
		'vega-lite': [
			{
				type: 'application/javascript',
				path: path.join(__dirname, 'vendor', 'vega-lite.min.js'),
			}
		],
	},
};
