/* jshint esversion: 6 */

const path = require('path');
const yaml = require('yaml');
const { v4: uuid } = require('uuid');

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

function buildRunCode(eId, fit, fitZoom) {
	const fitWidth =
		fit === true || fit === 'both' ||
		fit === 'width' || fit === 'horizontal' || fit === 'horizontally';
	const fitHeight =
		fit === true ||	fit === 'both' ||
		fit === 'height' ||	fit === 'vertical' || fit === 'vertically';
	const widthExpr = 's.width - 8';
	const heightExpr = 's.height - 12';
	let code = '';
	if (fitWidth || fitHeight) {
		if (fitWidth) code += '\t\tvar lastWidth = 0;\n';
		if (fitHeight) code += '\t\tvar lastHeight = 0;\n';
		code += `\t\tboomack.registerSlotResizeHandler('#vega-view-${eId}', function (size, zoomedSize) {\n`;
		if (fitZoom) {
			code += '\t\t\tvar s = size;\n';
		} else {
			code += '\t\t\tvar s = zoomedSize;\n';
		}
		code += '\t\t\tif (';
		if (fitWidth) code += 'lastWidth != size.width';
		if (fitWidth && fitHeight) code += ' || ';
		if (fitHeight) code += 'lastHeight != size.height';
		code += ') {\n';
		code += '\t\t\t\tview.runAsync().then(function () {\n';
		if (fitWidth) code += `\t\t\t\t\tview.width(${widthExpr});\n`;
		if (fitHeight) code += `\t\t\t\t\tview.height(${heightExpr});\n`;
		code += '\t\t\t\t\tview.run();\n';
		code += '\t\t\t\t});\n';
		code += '\t\t\t} else {\n';
		if (fitWidth) code += `\t\t\tview.width(${widthExpr});\n`;
		if (fitHeight) code += `\t\t\tview.height(${heightExpr});\n`;
		code += '\t\t\t\tview.run();\n';
		code += '\t\t\t}\n';
		if (fitWidth) code += '\t\t\tlastWidth = size.width;\n';
		if (fitHeight) code += '\t\t\tlastHeight = size.height;\n';
		code += '\t\t}, true);\n';
	} else {
		code += '\t\tview.run();\n';
	}
	return code;
}

function buildVegaNoZoomFitCode(eId) {
	let code = '';
	code += `var vegaViewBox = document.getElementById('vega-view-${eId}');`;
	code += `var contentWrapper = vegaViewBox.closest('.slot-content-wrapper');`;
	code += `contentWrapper.style.overflow = 'auto';`;
	return code;
}

function textTransformationVega (text, {options}) {
	const eId = uuid();
	const spec = yaml.parse(text);
	const vegaOptions = options.vega || {};
	const padding = vegaOptions.padding;
	const paddingProp = typeof padding === 'number' || typeof padding === 'object'
		? ' padding: ' + JSON.stringify(padding) + ','
		: ''
	if (typeof vegaOptions.width === 'number') spec.width = vegaOptions.width;
	if (typeof vegaOptions.height === 'number') spec.height = vegaOptions.height;
	const zoomFitCode = buildVegaNoZoomFitCode(eId);
	const renderer = vegaOptions.renderer || 'svg';
	const hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	const result = `<div id="vega-view-${eId}" class="vega-view">
	Loading Vega Visualization...
</div><script>boomack.run(function () {
	var spec = ${JSON.stringify(spec)};
	spec = boomack.replaceThemeProperties(spec);
	var vegaView = document.getElementById('vega-view-${eId}');
	var wrapper = $(vegaView.closest('.slot-content-wrapper'));
	if (!spec.width) spec.width = wrapper.innerWidth() -
		parseFloat(wrapper.css('padding-left')) -
		parseFloat(wrapper.css('padding-right'));
	if (!spec.height) spec.height = wrapper.innerHeight() -
		parseFloat(wrapper.css('padding-top')) -
		parseFloat(wrapper.css('padding-bottom')) - 8;
	try {
		vegaEmbed('#vega-view-${eId}', spec, {
			config: boomack.vegaConfig,
			renderer: '${renderer}',${paddingProp}
			actions: false, hover: ${hover},
		}).then(function ({view, spec, vgSpec, finalize}) {
			${zoomFitCode}
		});
	} catch (err) {
		$('#vega-view-${eId}').replaceWith('<div class="ui error message"><div class="header">Error in Vega specification</div><div class="content">' + err.message + '</div></div>');
	}
});</script>`;
	return {
		text: result,
		requires: ['vega', 'vega-embed'],
	};
}


function buildVegaLiteZoomFitCode(eId) {
	return `boomack.registerSlotResizeHandler('#vega-view-${eId}', function (size, zoomedSize) {
		var vegaViewBox = document.getElementById('vega-view-${eId}');
		var contentBox = vegaViewBox.closest('.slot-content');
		var contentWrapper = contentBox.closest('.slot-content-wrapper');
		contentBox.style.overflow = 'hidden';
		contentWrapper.style.overflow = 'hidden';
		vegaViewBox.style.width = Math.floor(zoomedSize.width) + 'px';
		vegaViewBox.style.height = Math.floor(zoomedSize.height) + 'px';
		// trigger resizing of Vega-Lite
		window.dispatchEvent(new Event('resize'));
	}, true);`;
}

function buildVegaLiteNoZoomFitCode(eId, scale, align) {
	let code = '';
	code += `var vegaViewBox = document.getElementById('vega-view-${eId}');`;
	code += `var contentBox = vegaViewBox.closest('.slot-content');`;
	code += `var contentWrapper = contentBox.closest('.slot-content-wrapper');`;
	if (!scale) {
		code += `contentBox.style.width = '100%';`;
		code += `contentBox.style.height = '100%';`;
	}
	code += `contentWrapper.style.overflow = 'auto';`;
	// trigger resizing of Vega-Lite
	code += `window.dispatchEvent(new Event('resize'));`;
	return code;
}

function textTransformationVegaLite (text, {options}) {
	const eId = uuid();
	const spec = yaml.parse(text);
	if (typeof spec.width === 'undefined') spec.width = 'container';
	if (typeof spec.height === 'undefined') spec.height = 'container';
	const vegaOptions = options.vega || {};
	const padding = vegaOptions.padding;
	const paddingProp = typeof padding === 'number' || typeof padding === 'object'
		? ' padding: ' + JSON.stringify(padding) + ','
		: ''
	if (typeof vegaOptions.width === 'number') spec.width = vegaOptions.width;
	if (typeof vegaOptions.height === 'number') spec.height = vegaOptions.height;
	const zoomFit = (!options.scale || options.scale === 'none')
		&& vegaOptions.zoomFit !== false
		&& (spec.width === 'container' || spec.height === 'container');
	const zoomFitCode = zoomFit
		? buildVegaLiteZoomFitCode(eId)
		: buildVegaLiteNoZoomFitCode(eId, options.scale, options.align);
	const renderer = vegaOptions.renderer || 'svg';
	const hover = vegaOptions.hover === undefined ? true : !!vegaOptions.hover;
	const result = `<div id="vega-view-${eId}" class="vega-view">
	Loading Vega Lite Visualization...
</div><script>boomack.run(function () {
	var liteSpec = ${JSON.stringify(spec)};
	liteSpec = boomack.replaceThemeProperties(liteSpec);
	try {
		vegaEmbed('#vega-view-${eId}', liteSpec, {
			config: boomack.vegaConfig,
			renderer: '${renderer}',${paddingProp}
			actions: false, hover: ${hover},
		}).then(function ({view, spec, vgSpec, finalize}) {
			${zoomFitCode}
		});
	} catch (err) {
		$('#vega-view-${eId}').replaceWith('<div class="ui error message"><div class="header">Error in Vega-Lite specification</div><div class="content">' + err.message + '</div></div>');
	}
});</script>`;
return {
		text: result,
		requires: ['vega', 'vega-lite', 'vega-embed'],
	};
}

module.exports = {
	id: 'vega',
	textTransformations: {
		'vega': textTransformationVega,
		'vega-lite': textTransformationVegaLite,
	},
	scripts: {
		'vega': [
			path.join(__dirname, 'vendor', 'vega.min.js'),
			path.join(__dirname, 'vega-config.js'),
		],
		'vega-lite': [
			path.join(__dirname, 'vendor', 'vega-lite.min.js'),
		],
		'vega-embed': [
			path.join(__dirname, 'vendor', 'vega-embed.min.js'),
		],
	},
	styles: {
		'vega': [
			path.join(__dirname, 'vega-overrides.css'),
		],
	},
};
