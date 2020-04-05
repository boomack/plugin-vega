/* jshint esversion: 6 */

const path = require('path');
const yaml = require('yaml');
const uuid = require('uuid/v4');

function textTransformationVega (text, options) {
	var spec = yaml.parse(text);
	var vegaOptions = options.vega || {};
	var renderer = vegaOptions.renderer || 'svg';
	var hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	var eId = uuid();
	var result = `<div id="vega-view-${eId}">Loading Vega Visualization...</div>
<script>boomack.run(function () {
	var spec = ${JSON.stringify(spec)};
	var runtime, view;
	try {
		runtime = vega.parse(boomack.replaceThemeProperties(spec), boomack.vegaConfig);
		view = new vega.View(runtime, {
			logLevel: vega.Warn,
			container: "#vega-view-${eId}",
			renderer: "${renderer}",
			hover: ${hover ? "true" : "false"},
		});
		view.run();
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
	var renderer = vegaOptions.renderer || 'svg';
	var hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	var eId = uuid();
	var result = `<div id="vega-view-${eId}">Loading Vega Lite Visualization...</div>
<script>boomack.run(function () {
	var liteSpec = ${JSON.stringify(liteSpec)};
	var spec, runtime, view;
	try {
		spec = vegaLite.compile(boomack.replaceThemeProperties(liteSpec), { config: boomack.vegaConfig }).spec;
		runtime = vega.parse(spec);
		view = new vega.View(runtime, {
			logLevel: vega.Warn,
			container: "#vega-view-${eId}",
			renderer: "${renderer}",
			hover: ${hover ? "true" : "false"},
		});
		view.run();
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
