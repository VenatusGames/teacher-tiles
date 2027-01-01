# Tile files

Each tile has a directory under `tiles/`. Keep its setup code, data, assets, styles, tests and documentation together. A tile may use `setup.js` for a board initializer, `index.js` for its standalone implementation, or both. For example, `lesson-planner/setup.js` hosts the board tile and `lesson-planner/index.js` runs the planner panel.

- Keep the menu entry and template in `index.html`. The menu supplies the catalog and access metadata.
- Connect a new tile in `shared/setup.js`, or use an existing family initializer. Choose the initialization phase according to when the tile builds its controls.
- Keep reusable behavior in `shared/`. Board creation, gestures, camera movement and persistence live in `../boards/`.
- Load each script once in `index.html`. Load board dependencies before `app.js`. Update references when moving files.

Run `node scripts/tile-refactor.test.cjs` and `node scripts/board-motion.test.cjs` from the project root with Playwright and Edge available. The motion test uses 4× CPU throttling by default. Set `MOTION_CPU=1` for an unthrottled run.

By default, hide secondary controls on pointer leave and board inactivity, and smoothly expand the content into the space they occupied. Reveal controls on hover or keyboard focus, keep them available on touch screens, and respect reduced motion. Keep essential setup and editing controls visible. For board tools, put the secondary `.board-tool-actions` row directly inside `.board-tool-stage` to use this behavior. Check minimum size and fullscreen for overlap with corner controls.

Image Search uses the Wikimedia Commons API, without an API key. Search results and image source credits are saved with the board. Images remain remotely hosted and require a connection to load.
