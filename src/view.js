/**
 * Block Interactivity — View Script (ES Module)
 *
 * Registers the `hm-block-interactivity` store for the WP Interactivity API.
 * PHP render filters add data-wp-interactive / data-wp-context / data-wp-on /
 * data-wp-class directives to the block HTML; this store provides the handlers.
 */

import { store, getContext, getElement } from '@wordpress/interactivity';

import './view.scss';

store( 'hm-block-interactivity', {
	actions: {
		/** Toggle active state (used for click triggers). */
		toggle() {
			const context = getContext();
			context.isActive = ! context.isActive;
		},

		/** Set active state (used for hover mouseenter). */
		activate() {
			const context = getContext();
			context.isActive = true;
		},

		/** Clear active state (used for hover mouseleave). */
		deactivate() {
			const context = getContext();
			context.isActive = false;
		},

		/**
		 * Set up a MutationObserver for css-class and aria-hidden triggers.
		 * Called via data-wp-init on the context root element.
		 */
		initObserver() {
			const context = getContext();
			const { ref } = getElement();

			if ( context.triggerType === 'css-class' && context.triggerClass ) {
				const classes = context.triggerClass
					.split( /[\s,]+/ )
					.filter( Boolean );
				const update = () => {
					const activeClasses = classes.filter( ( cls ) =>
						ref.classList.contains( cls )
					);
					context.activeClasses = activeClasses;
					context.isActive = activeClasses.length > 0;
				};
				new window.MutationObserver( update ).observe( ref, {
					attributes: true,
					attributeFilter: [ 'class' ],
				} );
				update();
			} else if ( context.triggerType === 'aria-hidden' ) {
				const update = () => {
					context.isActive =
						ref.getAttribute( 'aria-hidden' ) === 'true';
				};
				new window.MutationObserver( update ).observe( ref, {
					attributes: true,
					attributeFilter: [ 'aria-hidden' ],
				} );
				update();
			}
		},
	},

	callbacks: {
		/**
		 * Used by children with a class filter.
		 * Returns true when any of the element's filter classes are active.
		 * Falls back to plain isActive when no filter is set.
		 */
		isActiveForFilter() {
			const context = getContext();
			const { ref } = getElement();
			const filter = ref?.getAttribute( 'data-ol-class-filter' );
			if ( ! filter ) {
				return context.isActive;
			}
			const filterClasses = filter.split( /[\s,]+/ ).filter( Boolean );
			return (
				context.isActive &&
				filterClasses.some( ( cls ) =>
					( context.activeClasses ?? [] ).includes( cls )
				)
			);
		},

		/**
		 * Returns the flex-basis for a column based on the active state.
		 * Used by core/column blocks with interactivityColumnWidth set.
		 */
		columnFlexBasis() {
			const context = getContext();
			const target = context.isActive
				? context.columnActiveBasis
				: context.columnOriginalBasis;
			return target || null;
		},
	},
} );
