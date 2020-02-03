/* jshint esversion: 6 */

const path = require('path');
const yaml = require('yaml');
const uuid = require('uuid/v4');

function textTransformationVega (text, options, cb) {
	var spec = yaml.parse(text);
	var vegaOptions = options.vega || {};
	var renderer = vegaOptions.renderer || 'canvas';
	var hover = vegaOptions.hover === undefined ? true : vegaOptions.hover;
	var eId = uuid();
	var result = `<div id="${eId}">Loading Vega Visualization...</div>
<script>
(function () {
	var spec = ${JSON.stringify(spec)};
	var view = new vega.View(spec, {
		container: "#${eId}",
		renderer: "${renderer}",
		hover: ${hover ? "true" : "false"},
	});
	view.run();
})();
</script>`;
	cb(null, {
		text: result,
		requires: ['vega'],
	});
}

module.exports = {
	id: 'vega',
	textTransformations: {
		'vega': textTransformationVega,
	},
	clientResourceGroups: {
		'vega': [
			{
				type: 'application/javascript',
				path: path.join(__dirname, 'vendor', 'vega.min.js'),
			},
		],
	},
};
