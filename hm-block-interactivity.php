<?php
/**
 * Plugin Name: HM Block Interactivity
 * Plugin URI:  https://github.com/humanmade/hm-block-interactivity
 * Description: Click, hover, and CSS-class-driven show/hide/toggle for WordPress blocks via the WP Interactivity API.
 * Version:     __VERSION__
 * Author:      Human Made
 * Author URI:  https://humanmade.com
 * License:     GPL-2.0+
 * Text Domain: hm-block-interactivity
 * Requires at least: 6.5
 */

namespace HM\Block\Interactivity;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'HM_BLOCK_INTERACTIVITY_VERSION', '__VERSION__' );
define( 'HM_BLOCK_INTERACTIVITY_PATH', plugin_dir_path( __FILE__ ) );
define( 'HM_BLOCK_INTERACTIVITY_URL', plugin_dir_url( __FILE__ ) );

require_once HM_BLOCK_INTERACTIVITY_PATH . 'inc/render.php';

/**
 * Initialise the plugin.
 */
function init() : void {
	add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_editor_assets' );
	add_action( 'enqueue_block_assets', __NAMESPACE__ . '\\enqueue_block_assets' );
	add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\\enqueue_view_module' );

	add_filter( 'render_block', __NAMESPACE__ . '\\render_interactivity_trigger', 15, 2 );
	add_filter( 'render_block', __NAMESPACE__ . '\\render_interactivity_visibility', 20, 2 );
	add_filter( 'render_block', __NAMESPACE__ . '\\render_interactivity_column_width', 22, 2 );
	add_filter( 'render_block_data', __NAMESPACE__ . '\\push_columns_count', 5, 1 );
	add_filter( 'render_block_core/columns', __NAMESPACE__ . '\\pop_columns_count', 5, 1 );

	add_filter( 'block_type_metadata', __NAMESPACE__ . '\\filter_block_type_metadata' );
}

add_action( 'init', __NAMESPACE__ . '\\init' );

/**
 * Enqueue the editor extension script.
 */
function enqueue_editor_assets() : void {
	$asset = require HM_BLOCK_INTERACTIVITY_PATH . 'build/index.asset.php';

	wp_enqueue_script(
		'hm-block-interactivity-editor',
		HM_BLOCK_INTERACTIVITY_URL . 'build/index.js',
		$asset['dependencies'],
		$asset['version'],
		[ 'in_footer' => false ]
	);
}

/**
 * Enqueue the transition CSS on both frontend and editor canvas.
 */
function enqueue_block_assets() : void {
	// The view.css is extracted from the module build by MiniCSSExtractPlugin.
	$asset = file_exists( HM_BLOCK_INTERACTIVITY_PATH . 'build/view.asset.php' )
		? require HM_BLOCK_INTERACTIVITY_PATH . 'build/view.asset.php'
		: [ 'version' => HM_BLOCK_INTERACTIVITY_VERSION ];

	wp_enqueue_style(
		'hm-block-interactivity',
		HM_BLOCK_INTERACTIVITY_URL . 'build/view.css',
		[],
		$asset['version']
	);
}

/**
 * Register and enqueue the view script module (WP 6.5+).
 */
function enqueue_view_module() : void {
	if ( ! function_exists( 'wp_register_script_module' ) ) {
		return;
	}

	$asset = require HM_BLOCK_INTERACTIVITY_PATH . 'build/view.asset.php';

	wp_register_script_module(
		'hm-block-interactivity/view',
		HM_BLOCK_INTERACTIVITY_URL . 'build/view.js',
		$asset['dependencies'],
		$asset['version']
	);

	wp_enqueue_script_module( 'hm-block-interactivity/view' );
}
