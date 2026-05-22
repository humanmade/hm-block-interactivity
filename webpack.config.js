/* eslint-disable-next-line import/no-extraneous-dependencies */
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );
/* eslint-disable-next-line import/no-extraneous-dependencies */
const MiniCSSExtractPlugin = require( 'mini-css-extract-plugin' );
/* eslint-disable-next-line import/no-extraneous-dependencies */
const { DefinePlugin } = require( 'webpack' );

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Editor extension — regular script.
 */
const editorConfig = {
	...defaultConfig,
	entry: { index: './src/index.js' },
};

/**
 * Frontend view — ES module (required for the WP Interactivity API).
 * Uses a separate plugin list with a fresh DependencyExtractionWebpackPlugin
 * instance so it generates a module-compatible asset.php.
 */
const viewConfig = {
	...defaultConfig,
	entry: { view: './src/view.js' },
	experiments: {
		...( defaultConfig.experiments || {} ),
		outputModule: true,
	},
	output: {
		...defaultConfig.output,
		module: true,
		chunkFormat: 'module',
		environment: {
			...( defaultConfig.output.environment || {} ),
			module: true,
		},
		library: {
			...( defaultConfig.output.library || {} ),
			type: 'module',
		},
	},
	plugins: [
		new DefinePlugin( { SCRIPT_DEBUG: ! isProduction } ),
		new MiniCSSExtractPlugin( { filename: '[name].css' } ),
		new DependencyExtractionWebpackPlugin(),
	],
};

module.exports = [ editorConfig, viewConfig ];
