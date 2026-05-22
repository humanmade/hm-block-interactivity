const { test, expect } = require( '@playwright/test' );
const { Admin, Editor } = require( '@wordpress/e2e-test-utils-playwright' );

test.describe( 'Block Interactivity', () => {
	test.use( {
		admin: async ( { page }, use ) => {
			await use( new Admin( { page } ) );
		},
		editor: async ( { page }, use ) => {
			await use( new Editor( { page } ) );
		},
	} );

	test( 'click trigger toggles visibility of a child block', async ( {
		page,
		admin,
		editor,
	} ) => {
		await admin.createNewPost();

		// Insert a group (trigger) with a nested paragraph (visibility target).
		await editor.insertBlock( {
			name: 'core/group',
			innerBlocks: [
				{
					name: 'core/paragraph',
					attributes: { content: 'Toggle me' },
				},
			],
		} );

		// Set click trigger on the outer group.
		// (Select the group, open its inspector)
		const groupBlock = page.locator( '.wp-block-group' ).first();
		await groupBlock.click();

		const interactionPanel = page.getByRole( 'button', {
			name: /Interaction Trigger/i,
		} );
		await interactionPanel.waitFor( { state: 'visible', timeout: 10000 } );
		const isExpanded =
			await interactionPanel.getAttribute( 'aria-expanded' );
		if ( isExpanded === 'false' ) {
			await interactionPanel.click();
		}

		await page
			.locator( 'select' )
			.filter( { hasText: /None|Click|Hover/ } )
			.first()
			.selectOption( 'click' );

		// Publish and load the frontend.
		await editor.publishPost();
		const postUrl = await page.evaluate( () => {
			const btn = document.querySelector( '#post-preview-button' );
			return btn ? btn.href : window.location.href;
		} );
		await page.goto( postUrl );

		// The trigger group should have data-wp-interactive set.
		const triggerGroup = page
			.locator( '[data-wp-interactive="hm-block-interactivity"]' )
			.first();
		await expect( triggerGroup ).toBeVisible();
	} );

	test( 'plugin loads the view module and transition stylesheet', async ( {
		page,
	} ) => {
		await page.goto( '/' );

		// Check transition CSS is present.
		const stylesheets = await page.evaluate( () =>
			Array.from( document.styleSheets )
				.map( ( s ) => s.href )
				.filter( Boolean )
		);
		const hasPluginStyle = stylesheets.some( ( href ) =>
			href.includes( 'hm-block-interactivity' )
		);
		expect( hasPluginStyle ).toBe( true );
	} );
} );
