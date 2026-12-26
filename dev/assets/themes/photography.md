# Board scene artwork

The ten photorealistic themes in this pass use local WebP backgrounds created with OpenAI ImageGen. The earlier TeacherTiles compositions from `bc24c85` guided the framing. The separate maple leaf sheet supplies the three falling leaves. The app uses no third-party stock photos or remote requests for these scenes.

| Theme | Background relative to this directory | Live details |
| --- | --- | --- |
| Outdoor Christmas Tree | `winter/outdoor-forest.webp`, `winter/outdoor-forest-day.webp` | Branch tips, drifting snow and lights in both exposures |
| Frosted | `winter/frosted.webp` | Static ice, rose and lilac finishes |
| Autumn Forest | `autumn-forest.webp` and `autumn-maples.webp` | Falling leaves |
| Feast | `feast.webp` | Steam over warm dishes |
| Haunted House | `haunted-house.webp` | Mist, bats and lantern light |
| Campfire | `scenes/campfire.webp` | Flames behind the logs, embers, smoke and reflected light |
| Fireflies | `scenes/fireflies.webp` | Moving canopy light and independent flashes |
| Beach | `scenes/beach.webp` | Waves, foam and reflected sunlight |
| Christmas Tree | `scenes/christmas-tree.webp` | Tree lights, hearth flames and snow beyond the window |
| Snowy Forest | `scenes/frosted-window.webp` | Falling snow at different depths |

## Updating the artwork

Keep scene coordinates in the shared 1600 × 900 space. If a composition changes, check the masks, light positions and crops against the replacement. The outdoor tree artwork includes the star. The winter shop banner uses the rendered night scene in `winter/outdoor-christmas-tree.webp`.

Run `node scripts/render-photo-themes.cjs` to check all 13 variants with Playwright and Edge. Add `--write-previews` to regenerate the gallery previews and the banner with Sharp. The script also checks the shoreline with and without WebGL.
