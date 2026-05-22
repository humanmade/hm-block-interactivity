<?php
/**
 * Server-side render filters for block interactivity.
 */

namespace HM\Block\Interactivity;

use WP_HTML_Tag_Processor;

/** Store namespace used in data-wp-interactive and the JS store() call. */
const STORE_NAMESPACE = 'hm-block-interactivity';

/**
 * Add WP Interactivity API directives to trigger blocks.
 *
 * @param string $block_content The block HTML.
 * @param array  $parsed_block  The parsed block data.
 * @return string
 */
function render_interactivity_trigger( string $block_content, array $parsed_block ) : string {
	$trigger = $parsed_block['attrs']['interactivityTrigger'] ?? '';
	if ( ! $trigger ) {
		return $block_content;
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$tags->set_attribute( 'data-wp-interactive', STORE_NAMESPACE );

	if ( $trigger === 'click' ) {
		$tags->set_attribute( 'data-wp-context', wp_json_encode( [ 'isActive' => false ] ) );
		$tags->set_attribute( 'data-wp-on--click', 'actions.toggle' );
	} elseif ( $trigger === 'hover' ) {
		$tags->set_attribute( 'data-wp-context', wp_json_encode( [ 'isActive' => false ] ) );
		$tags->set_attribute( 'data-wp-on--mouseenter', 'actions.activate' );
		$tags->set_attribute( 'data-wp-on--mouseleave', 'actions.deactivate' );
	} elseif ( $trigger === 'css-class' ) {
		$trigger_class = $parsed_block['attrs']['interactivityTriggerClass'] ?? '';
		$tags->set_attribute( 'data-wp-context', wp_json_encode( [
			'isActive'      => false,
			'activeClasses' => [],
			'triggerType'   => 'css-class',
			'triggerClass'  => $trigger_class,
		] ) );
		$tags->set_attribute( 'data-wp-init', 'actions.initObserver' );
	} elseif ( $trigger === 'aria-hidden' ) {
		$tags->set_attribute( 'data-wp-context', wp_json_encode( [
			'isActive'    => false,
			'triggerType' => 'aria-hidden',
		] ) );
		$tags->set_attribute( 'data-wp-init', 'actions.initObserver' );
	}

	return (string) $tags;
}

/**
 * Add show/hide directives to blocks inside an interactivity context.
 *
 * @param string $block_content The block HTML.
 * @param array  $parsed_block  The parsed block data.
 * @return string
 */
function render_interactivity_visibility( string $block_content, array $parsed_block ) : string {
	$visibility = $parsed_block['attrs']['interactivityVisibility'] ?? 'always';
	if ( $visibility === 'always' ) {
		return $block_content;
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$class_filter = $parsed_block['attrs']['interactivityTriggerClassFilter'] ?? '';
	$active_expr  = $class_filter ? 'callbacks.isActiveForFilter' : 'context.isActive';
	$animation    = $parsed_block['attrs']['interactivityAnimation'] ?? 'both';

	if ( $visibility === 'show' ) {
		$tags->add_class( 'ol-shows-on-interaction' );
		if ( $animation === 'fade' ) {
			$tags->add_class( 'ol-anim-fade' );
		} elseif ( $animation === 'height' ) {
			$tags->add_class( 'ol-anim-height' );
		}
		if ( $class_filter ) {
			$tags->set_attribute( 'data-ol-class-filter', esc_attr( $class_filter ) );
		}
		$tags->set_attribute( 'data-wp-class--ol-is-visible', $active_expr );
	} elseif ( $visibility === 'hide' ) {
		$tags->add_class( 'ol-hides-on-interaction' );
		if ( $animation === 'fade' ) {
			$tags->add_class( 'ol-anim-fade' );
		} elseif ( $animation === 'height' ) {
			$tags->add_class( 'ol-anim-height' );
		}
		if ( $class_filter ) {
			$tags->set_attribute( 'data-ol-class-filter', esc_attr( $class_filter ) );
		}
		$tags->set_attribute( 'data-wp-class--ol-is-hidden', $active_expr );
	}

	return (string) $tags;
}

/**
 * Add flex-basis interactivity to core/column blocks with interactivityColumnWidth set.
 *
 * @param string $block_content The block HTML.
 * @param array  $parsed_block  The parsed block data.
 * @return string
 */
function render_interactivity_column_width( string $block_content, array $parsed_block ) : string {
	if ( ( $parsed_block['blockName'] ?? '' ) !== 'core/column' ) {
		return $block_content;
	}

	$active_width = $parsed_block['attrs']['interactivityColumnWidth'] ?? '';
	if ( ! $active_width ) {
		return $block_content;
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$original_basis = $parsed_block['attrs']['width'] ?? '';
	if ( ! $original_basis ) {
		$count          = columns_count_stack( 'peek' );
		$original_basis = $count > 0 ? round( 100 / $count, 4 ) . '%' : '';
	}

	if ( $original_basis ) {
		$style = $tags->get_attribute( 'style' ) ?? '';
		if ( preg_match( '/flex-basis\s*:[^;]*/i', $style ) ) {
			$style = preg_replace( '/flex-basis\s*:[^;]*/i', 'flex-basis:' . $original_basis, $style );
		} else {
			$style = ltrim( $style . ';flex-basis:' . $original_basis, ';' );
		}
		if ( ! preg_match( '/flex-grow\s*:/i', $style ) ) {
			$style .= ';flex-grow:1';
		}
		$tags->set_attribute( 'style', $style );
	}

	$existing_context_json = $tags->get_attribute( 'data-wp-context' );
	$context = $existing_context_json ? json_decode( $existing_context_json, true ) : [];
	$context['columnActiveBasis']   = sanitize_text_field( $active_width );
	$context['columnOriginalBasis'] = sanitize_text_field( $original_basis );

	$tags->set_attribute( 'data-wp-context', wp_json_encode( $context ) );
	$tags->set_attribute( 'data-wp-style--flex-basis', 'callbacks.columnFlexBasis' );

	return (string) $tags;
}

/**
 * Push the inner-block column count onto the stack before core/columns renders.
 * Allows render_interactivity_column_width to calculate a default flex-basis.
 *
 * @param array $parsed_block The block data.
 * @return array Unchanged block data.
 */
function push_columns_count( array $parsed_block ) : array {
	if ( ( $parsed_block['blockName'] ?? '' ) === 'core/columns' ) {
		columns_count_stack( 'push', count( $parsed_block['innerBlocks'] ) );
	}
	return $parsed_block;
}

/**
 * Pop the column count after core/columns finishes rendering.
 *
 * @param string $block_content The rendered block HTML.
 * @return string Unchanged block content.
 */
function pop_columns_count( string $block_content ) : string {
	columns_count_stack( 'pop' );
	return $block_content;
}

/**
 * Maintain a stack of column counts during nested rendering.
 *
 * @param string $action 'push', 'pop', or 'peek'.
 * @param int    $value  Value to push (only used for 'push').
 * @return int Current top of stack, or 0 if empty.
 */
function columns_count_stack( string $action, int $value = 0 ) : int {
	static $stack = [];
	if ( $action === 'push' ) {
		$stack[] = $value;
	} elseif ( $action === 'pop' ) {
		array_pop( $stack );
	}
	return empty( $stack ) ? 0 : end( $stack );
}

/**
 * Enable interactivity support on core/group and core/column.
 * Required for the WP Interactivity API directives to run on these blocks.
 *
 * @param array $metadata Block type metadata.
 * @return array
 */
function filter_block_type_metadata( array $metadata ) : array {
	if ( $metadata['name'] === 'core/group' ) {
		$metadata['supports']['interactivity'] = true;
	}

	if ( $metadata['name'] === 'core/column' ) {
		$metadata['supports']['interactivity'] = true;
	}

	return $metadata;
}
