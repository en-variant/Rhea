# Screenshot assets

The supplied screenshot set is stored here:

- `full/app_1.jpg`–`app_10.jpg`: full-page captures from the Rhea app.
- `cards/c0.jpg`–`c7.jpg`: portrait screenshot crops. The page-two scene uses
  the welcome and workspace crops (`c0`, `c4`, `c5`, `c7`) so its cards do not
  repeat the page-two headline.
- `tiles/t00.jpg`–`t69.jpg`: real screenshot crops used by the radial tunnel
  atlas and the page-two preview wall.

The tunnel draws these images into one 8×8 atlas; it does not allocate a
texture per tile. The page-two preview wall uses 36 of the same tile images.
If you replace screenshots, keep the page-two card crops from the welcome,
workspace, or other sites rather than crops containing the page-two headings.

Capture three portrait crops per URL (top, middle, and bottom) with:

```sh
node tools/capture-shots.mjs \
  http://localhost:3000 \
  http://localhost:3000/choose \
  http://localhost:3000/workspace \
  https://example.com
```

The capture script writes 560px-wide JPEGs at quality 85 into this directory's
`tiles/` folder. Update the tile count in `components/RadialTunnel.tsx` and
`components/PageTwoBackdrop.tsx` if you add or remove tile files.
