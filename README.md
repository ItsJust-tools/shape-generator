# Shape Generator

Generate crisp geometric shapes — circle, square, triangle, pentagon, hexagon, and star — with adjustable size, stroke, and colors. Preview instantly, copy the SVG markup, export as PNG/JPEG/WebP/PDF/JSON, and share via URL. 100% client-side.

**Live:** [shape-generator.itsjust.tools](https://shape-generator.itsjust.tools)

## Features

- 100% client-side generation with an instant live SVG preview on a full-width, responsive canvas
- Six shape types with live size, stroke-width, fill-opacity, fill-color, and stroke-color controls
- Sample presets, randomize, clear/reset, and copy-to-clipboard for the SVG markup
- Shareable URL state (compressed in the query string) plus `.itsjust.json` import/export
- Image/PDF export (PNG, JPEG, WebP, PDF) entirely in the browser
- Real working keyboard shortcuts and 44×44px touch targets
- Undo/redo and autosave

## Keyboard shortcuts

| Key          | Action                      |
| ------------ | --------------------------- |
| `C`          | Generate a circle           |
| `S`          | Generate a square           |
| `T`          | Generate a triangle         |
| `V`          | Generate a pentagon         |
| `X`          | Generate a hexagon          |
| `N`          | Generate a star             |
| `[` / `]`    | Decrease / increase stroke  |
| `,` / `.`    | Decrease / increase opacity |
| `R`          | Randomize shape             |
| `Delete`     | Remove the shape            |
| `Ctrl/Cmd+Z` | Undo                        |
| `Ctrl/Cmd+Y` | Redo                        |

## Development

```bash
npm install
npm run build -w @itsjust/core   # build shared core first
npm run dev
npm test
```

## Deployment

```bash
docker build -t itsjust-shape-generator .
docker run -p 3000:3000 itsjust-shape-generator
```

## License

MIT
