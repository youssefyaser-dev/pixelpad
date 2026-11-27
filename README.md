# Pixelpad

A small pixel art editor for 16 x 16 sprites. Draw with a pen, line, rectangle, filled box, oval or fill, undo and redo, flip, rotate and save a PNG.

![Pixelpad](docs/screenshots/editor.png)

## How it works
`src/canvas.js` holds the sprite as a flat array of palette indexes and every edit returns a new sprite, which is what makes undo simple. Lines use Bresenham, flood fill is iterative so large areas cannot overflow the stack, and the share code is run length encoded (`4a3b` means four of colour a, then three of colour b).

## Tests
Immutability and bounds, line endpoints, rectangles, ellipse symmetry, flood fill against borders, mirror and rotate (four turns return the original), history, and the code round trip with bad input.

## Run
```
npm test
npm start   # http://localhost:8802
```
