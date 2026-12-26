# NOËL

[Explore the Christmas sky](https://sehaparkk.github.io/noel/)

[![A Christmas tree of glowing glyphs above a lake](public/preview.jpg)](https://sehaparkk.github.io/noel/)

Drag the tree sideways to unfold a winter city. Follow the little train around the clock tower. Double-click or double-tap a light to dive into another tree. Press **Space** to collapse the scene into a singularity and again to bring the tree back.

Choose **Make a wish** to turn your words into a snowflake. Its shape and surrounding stars depend on what you write. Select a snowflake to read or remove its wish. Messages stay in local storage on the current browser profile. Anyone using that profile can read them. Clearing site data removes them.

| Control | Action |
| --- | --- |
| Drag | Unfold the tree or orbit the city |
| Scroll, pinch, + or − | Zoom |
| ← and → | Change scene |
| W | Make a wish |
| M | Toggle the original instrumental by OpenAI Sound |
| H or F | Hide controls or toggle fullscreen |
| ? | Show instructions |
| NOËL logo | Return home or replay the tree assembly |

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Run `npm test` for geometry checks. Run `npm run build` followed by `npm run preview` to try the production files. GitHub Pages serves the `docs/` folder on `main`. Commit the updated `docs/` alongside the source changes after each build, then push to publish.

## How it works

- `src/art.js` draws a character atlas and places particles on layered branches and helical garlands.
- `src/city.js` builds the rooftops, walls, windows, railway and clock face. The renderer pairs tree points with town lights by height. A vertex shader moves them between shapes as the camera turns.
- `src/shaders.js` animates the disk and falling snow, then combines the night sky, lights and lake reflections. The singularity is a stylized visual effect.
- `src/wishes.js` uses the text as a seed for a sixfold crystal and its constellation.
- `src/simple.js` draws a lighter Canvas 2D version without WebGL2. Reduced motion skips automatic camera movement and continuous particle animation.

Three.js, Cormorant Garamond and DM Sans are bundled locally. See [third-party licenses](public/licenses.txt).
