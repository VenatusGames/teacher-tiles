# TeacherTiles photography

These board themes use photographs from [Pexels](https://www.pexels.com/license/) and [Unsplash](https://unsplash.com/license/). Each photographer's name links to the source. The application loads the WebP assets locally and draws movement on top.

| Scene | Photography | Composition |
| --- | --- | --- |
| Outdoor Christmas Tree | [Alexander Lunyov](https://unsplash.com/photos/a-decorated-christmas-tree-in-the-snow-20u_wtTfnrI) (Unsplash), [Yuliya Duzhaya](https://www.pexels.com/photo/pristine-snow-covered-pine-forest-in-winter-34284793/) (Pexels) | The fir and clearing come from separate photos. Both exposures share the same framing. The gold star comes from the existing Christmas Tree tile. |
| Frosted | [Kumiko SHIMIZU](https://unsplash.com/photos/a-close-up-of-ice-crystals-on-a-window-IrIDuo7U5HU) (Unsplash) | One photograph of window ice supplies the crystals for all three color options. |
| Autumn Forest | [Eloi Motte](https://www.pexels.com/photo/autumn-forest-path-in-montreal-canada-28762056/) (Pexels) | The trail is in Montréal. |
| Autumn Forest leaves | [Alex Souza](https://www.pexels.com/photo/autumn-leaves-scattered-on-white-background-40867508/) (Pexels) | Twelve fallen leaves supply the separate moving pieces. |
| Feast | [Team Picsfast](https://www.pexels.com/photo/foods-on-the-table-8753672/) (Pexels) | The overhead table features a roast and sides. Steam rises from the hot centerpiece. |
| Haunted House | [Octavian Iordache](https://www.pexels.com/photo/grayscale-photo-of-bare-trees-near-a-house-6021512/) (Pexels), [Grigoriy Konsevich](https://www.pexels.com/photo/full-moon-among-clouds-over-forest-at-night-18981016/) (Pexels) | The original black and white mansion sits against a separate moonlit sky. |
| Campfire | [Jessica Moraes](https://www.pexels.com/photo/a-close-up-shot-of-a-bonfire-9495130/) (Pexels), [Cedé Joey](https://www.pexels.com/photo/moody-foggy-path-in-dark-forest-landscape-29546719/) (Pexels), [Troy Olson](https://www.pexels.com/photo/milky-way-clouds-and-forest-27774099/) (Pexels) | The logs, forest floor and starry sky come from three exposures. |
| Fireflies | [İlayda Mutlu](https://www.pexels.com/photo/mystical-misty-forest-with-lush-greenery-32478366/) (Pexels) | A misty forest path is graded for blue hour. |
| Underwater | [Francesco Ungaro](https://unsplash.com/photos/the-sun-shines-through-the-water-over-a-coral-reef-gsMcr6p5x4w) (Unsplash) | Sunlight and bubbles follow the reef in a single photograph. The light and dark options share one scene. |
| Beach | [Micah Camper](https://unsplash.com/photos/a-sandy-beach-with-blue-water-JpCKYMug3ko) (Unsplash) | The water and foam follow the photographed shoreline. |
| Christmas Tree | [Mike Cox](https://unsplash.com/photos/a-decorated-christmas-tree-in-front-of-a-fireplace-3UQybRpwpso) (Unsplash) | The tree, stockings, gifts and hearth share one photograph. |
| Snowy Forest | [Mr Dr3igeteilt](https://www.pexels.com/photo/snow-covered-pine-forest-in-winter-landscape-36586546/) (Pexels) | Snow falls in front of a snowy mountain forest. |

## Integration notes

The Underwater photograph keeps its original 4:3 composition at 2400 × 1800. The other scene backgrounds use a 2400 × 1350 canvas. Motion, light centers and masks use the same 1600 × 900 coordinates as the board renderer. Keep subject positions aligned when updating a photograph. The source for the tree topper is `tiles/christmas-tree/assets/star.png`. Both outdoor exposures include it.

Run `node scripts/render-photo-themes.cjs` with Playwright and Edge to check all 14 variants. Add `--write-previews` with Sharp installed to refresh the gallery previews and holiday shop banner. The check covers the GPU and software paths for Beach and Underwater.

Keep these images integrated into TeacherTiles. The source links above point to the original photographers’ pages for anyone who needs the individual photographs.
