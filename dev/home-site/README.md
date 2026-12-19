# TeacherTiles homepage

The reviewed homepage source lives here. Main builds install this page at the site root; dev builds keep the protected developer portal and expose this page at /dev/home.html.

Board links, the Add Tile catalog source, and the shared catalog reader resolve within the current deployment. The tile strip and searchable library refresh from the current board menu, with catalog-fallback.json available if the live source cannot load.

The guided tour uses home-site/tour.js for playback and demo/tour.js for the four scripted examples. The Board chapter plays a silent recording of the actual app, with separate landscape and portrait files in home-site/assets. Refresh both recordings when the board UI changes. The remaining chapters run in the memory-only demo with a sample roster, a sample week of lessons, and simulated ClassConnect responses. It pauses offscreen and starts on a still frame for reduced motion. Run node scripts/home-tour.test.cjs with Playwright and Edge to check the player on desktop and mobile.

The site build creates tile-demo.html from the current board templates and styles. The tour uses this page for Class View, Star Chart and the planner. The deployment build groups compatible demo scripts and styles, keeping scripts that use their original URLs separate. Demo the Tiles prepares this page near the tour and opens it in a homepage dialog with a free-only Add Tile menu and an example presentation. Its board is discarded on exit. The homepage requests the public tile catalog with the shared cache. No account or board persistence is loaded in the demo.

The hands-on Planning and PBIS demonstrations load together near Features and reset after 20 seconds away from that section. Planning uses the current tile-demo build for all three steps. Its example picker shows one native tile at a time, keeping edits while switching between tools. Star Chart and Class Meter share one sample board. Effective Practices has independent Classroom Routines and Screen Time tabs. The review-only banner, approval dialog, and local preview launcher are not part of this deployment. Reduced-motion preferences disable decorative motion; highlighted headings sweep into view during normal motion.

Contact: teachertiles@gmail.com. The form submits through the Firebase `contactEmail` endpoint, including school, role, and interest details in the message.
