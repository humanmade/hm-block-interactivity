# HM Block Interactivity

Click, hover, and CSS-class-driven show/hide/toggle for WordPress blocks via the WP Interactivity API.

## Commands

```bash
npm run build              # production build → build/
npm run start              # watch mode
npm run lint:js            # lint JavaScript
npm run lint:css           # lint CSS
npm run playground:start   # start WordPress Playground at http://127.0.0.1:9400
npm run test:e2e           # run Playwright tests
npm run plugin-zip         # create release ZIP
```

## Key files

- `hm-block-interactivity.php` — bootstrap; enqueues assets and registers render filters
- `inc/render.php` — PHP render filters for trigger/visibility/column-width directives + column stack helpers + block_type_metadata
- `src/index.js` — editor extension (attribute registration + inspector panels)
- `src/view.js` — WP Interactivity API store (`hm-block-interactivity` namespace)
- `src/view.scss` — transition CSS for `.ol-shows-on-interaction` / `.ol-hides-on-interaction`
- `webpack.config.js` — two-config array: editor (regular) + view (ES module for Interactivity API)

## Architecture notes

- **Store namespace**: `hm-block-interactivity` — used in both JS `store()` call and PHP `data-wp-interactive` attribute.
- **Module build**: `src/view.js` compiles as an ES module (`output.module: true`). The generated `build/view.asset.php` lists `@wordpress/interactivity` as a module dependency. PHP uses `wp_register_script_module()` (WP 6.5+).
- **CSS**: extracted separately as `build/view.css` by MiniCSSExtractPlugin from the module build. Enqueued via `enqueue_block_assets` (loads on both frontend and editor canvas).
- **Column count stack**: `push_columns_count` (`render_block_data` p5) / `pop_columns_count` (`render_block_core/columns` p5) maintain a stack so `render_interactivity_column_width` can calculate a default `flex-basis` for columns without an explicit width.
- **Attribute stability**: `interactivityTrigger`, `interactivityVisibility`, etc. attribute names are kept identical to the original ol-theme implementation for content backwards compatibility.
- The `__VERSION__` placeholder in the main plugin file is replaced at release time by `release.yml`.
