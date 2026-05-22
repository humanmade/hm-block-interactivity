/**
 * Block Interactivity — Editor Controls
 *
 * Registers trigger controls on designated trigger blocks and
 * visibility/animation controls on all blocks inside an interactivity context.
 */

import { addFilter, applyFilters } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { useSelect } from '@wordpress/data';
import { InspectorControls } from '@wordpress/block-editor';
import {
	BaseControl,
	CheckboxControl,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Blocks that show the Interaction Trigger panel.
 * Extend via `hm-block-interactivity.triggerBlocks` filter.
 * `cloudcatch/splide-carousel-item` is included as opt-in: registering
 * attributes on a non-existent block type is harmless.
 */
const TRIGGER_BLOCKS = applyFilters( 'hm-block-interactivity.triggerBlocks', [
	'core/group',
	'core/columns',
	'core/column',
	'core/media-text',
	'core/cover',
	'cloudcatch/splide-carousel-item',
] );

const TRIGGER_OPTIONS = [
	{ label: __( '— None —', 'hm-block-interactivity' ), value: '' },
	{ label: __( 'Click', 'hm-block-interactivity' ), value: 'click' },
	{ label: __( 'Hover', 'hm-block-interactivity' ), value: 'hover' },
	{
		label: __( 'CSS Class Present', 'hm-block-interactivity' ),
		value: 'css-class',
	},
	{ label: __( 'Hidden', 'hm-block-interactivity' ), value: 'aria-hidden' },
];

const VISIBILITY_OPTIONS = [
	{ label: __( 'Always', 'hm-block-interactivity' ), value: 'always' },
	{
		label: __( 'Show on interaction', 'hm-block-interactivity' ),
		value: 'show',
	},
	{
		label: __( 'Hide on interaction', 'hm-block-interactivity' ),
		value: 'hide',
	},
];

const ANIMATION_OPTIONS = [
	{ label: __( 'Fade + height', 'hm-block-interactivity' ), value: 'both' },
	{ label: __( 'Fade only', 'hm-block-interactivity' ), value: 'fade' },
	{ label: __( 'Height only', 'hm-block-interactivity' ), value: 'height' },
];

// ── Attribute registration ────────────────────────────────────────────────────

addFilter(
	'blocks.registerBlockType',
	'hm-block-interactivity/trigger-attributes',
	( settings, name ) => {
		if ( ! TRIGGER_BLOCKS.includes( name ) ) {
			return settings;
		}
		return {
			...settings,
			attributes: {
				...settings.attributes,
				interactivityTrigger: { type: 'string', default: '' },
				interactivityTriggerClass: { type: 'string', default: '' },
				...( name === 'core/column' && {
					interactivityColumnWidth: { type: 'string', default: '' },
				} ),
			},
		};
	}
);

addFilter(
	'blocks.registerBlockType',
	'hm-block-interactivity/visibility-attributes',
	( settings ) => ( {
		...settings,
		attributes: {
			...settings.attributes,
			interactivityVisibility: { type: 'string', default: 'always' },
			interactivityAnimation: { type: 'string', default: 'both' },
			interactivityTriggerClassFilter: { type: 'string', default: '' },
		},
	} )
);

// ── Editor controls HOC ───────────────────────────────────────────────────────

const withInteractivityControls = createHigherOrderComponent( ( BlockEdit ) => {
	return ( props ) => {
		const { name, attributes, setAttributes, clientId } = props;

		const parentContext = useSelect( ( select ) => {
			const { getBlockParents, getBlockAttributes } =
				select( 'core/block-editor' );
			const parents = getBlockParents( clientId, true );
			for ( const parentId of [ ...parents ].reverse() ) {
				const parentAttrs = getBlockAttributes( parentId );
				if ( parentAttrs?.interactivityTrigger ) {
					return {
						trigger: parentAttrs.interactivityTrigger,
						triggerClass:
							parentAttrs.interactivityTriggerClass || '',
					};
				}
			}
			return null;
		} );

		const isTriggerBlock = TRIGGER_BLOCKS.includes( name );
		const isInsideContext = !! parentContext;
		const isInsideCssClassContext = parentContext?.trigger === 'css-class';

		const classFilterOptions = isInsideCssClassContext
			? ( parentContext.triggerClass || '' )
					.split( /[\s,]+/ )
					.filter( Boolean )
					.map( ( cls ) => ( { label: cls, value: cls } ) )
			: [];

		const selectedFilterClasses = (
			attributes.interactivityTriggerClassFilter || ''
		)
			.split( /[\s,]+/ )
			.filter( Boolean );

		if ( ! isTriggerBlock && ! isInsideContext ) {
			return <BlockEdit { ...props } />;
		}

		return (
			<>
				<BlockEdit { ...props } />
				{ isTriggerBlock && (
					<InspectorControls>
						<PanelBody
							title={ __(
								'Interaction Trigger',
								'hm-block-interactivity'
							) }
							initialOpen={ false }
						>
							<SelectControl
								label={ __(
									'Trigger',
									'hm-block-interactivity'
								) }
								value={ attributes.interactivityTrigger || '' }
								options={ TRIGGER_OPTIONS }
								onChange={ ( value ) =>
									setAttributes( {
										interactivityTrigger: value,
									} )
								}
								help={ __(
									'Make this block an interactivity context. Child blocks can then show or hide when triggered.',
									'hm-block-interactivity'
								) }
							/>
							{ attributes.interactivityTrigger ===
								'css-class' && (
								<TextControl
									label={ __(
										'Class name to watch',
										'hm-block-interactivity'
									) }
									value={
										attributes.interactivityTriggerClass ||
										''
									}
									onChange={ ( value ) =>
										setAttributes( {
											interactivityTriggerClass: value,
										} )
									}
									help={ __(
										'Activate when any of these CSS classes is present. Separate multiple class names with spaces or commas.',
										'hm-block-interactivity'
									) }
								/>
							) }
						</PanelBody>
					</InspectorControls>
				) }
				{ name === 'core/column' &&
					!! attributes.interactivityTrigger && (
						<InspectorControls>
							<PanelBody
								title={ __(
									'Column Width on Interaction',
									'hm-block-interactivity'
								) }
								initialOpen={ false }
							>
								<TextControl
									label={ __(
										'Active width',
										'hm-block-interactivity'
									) }
									value={
										attributes.interactivityColumnWidth ||
										''
									}
									onChange={ ( value ) =>
										setAttributes( {
											interactivityColumnWidth: value,
										} )
									}
									help={ __(
										'flex-basis when the parent trigger is active. E.g. 50%, 0%, 300px. Leave empty for no change.',
										'hm-block-interactivity'
									) }
								/>
							</PanelBody>
						</InspectorControls>
					) }
				{ isInsideContext && (
					<InspectorControls>
						<PanelBody
							title={ __(
								'Visibility on Interaction',
								'hm-block-interactivity'
							) }
							initialOpen={ false }
						>
							<SelectControl
								label={ __(
									'Visibility',
									'hm-block-interactivity'
								) }
								value={
									attributes.interactivityVisibility ||
									'always'
								}
								options={ VISIBILITY_OPTIONS }
								onChange={ ( value ) =>
									setAttributes( {
										interactivityVisibility: value,
									} )
								}
								help={ __(
									'Show or hide this block when the parent trigger activates.',
									'hm-block-interactivity'
								) }
							/>
							{ ( attributes.interactivityVisibility === 'show' ||
								attributes.interactivityVisibility ===
									'hide' ) && (
								<SelectControl
									label={ __(
										'Animation',
										'hm-block-interactivity'
									) }
									value={
										attributes.interactivityAnimation ||
										'both'
									}
									options={ ANIMATION_OPTIONS }
									onChange={ ( value ) =>
										setAttributes( {
											interactivityAnimation: value,
										} )
									}
								/>
							) }
							{ isInsideCssClassContext &&
								classFilterOptions.length > 0 && (
									<BaseControl
										id="hm-block-interactivity-class-filters"
										label={ __(
											'Respond to class',
											'hm-block-interactivity'
										) }
										help={ __(
											'Which classes activate this block. Leave all unchecked to respond to any.',
											'hm-block-interactivity'
										) }
									>
										{ classFilterOptions.map(
											( { label, value } ) => (
												<CheckboxControl
													key={ value }
													label={ label }
													checked={ selectedFilterClasses.includes(
														value
													) }
													onChange={ ( checked ) => {
														const next = checked
															? [
																	...selectedFilterClasses,
																	value,
															  ]
															: selectedFilterClasses.filter(
																	( c ) =>
																		c !==
																		value
															  );
														setAttributes( {
															interactivityTriggerClassFilter:
																next.join(
																	' '
																),
														} );
													} }
												/>
											)
										) }
									</BaseControl>
								) }
						</PanelBody>
					</InspectorControls>
				) }
			</>
		);
	};
}, 'withInteractivityControls' );

addFilter(
	'editor.BlockEdit',
	'hm-block-interactivity/controls',
	withInteractivityControls
);
