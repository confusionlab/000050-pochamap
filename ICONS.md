# App icons

Artwork supplied by the user on October 1, 2026:
`/Users/kihaahn/Downloads/ChatGPT Image Oct 1, 2026, 10_17_04 PM.png`.

The original is retained at `output/app-icon/source.png` (excluded from deployment).
The artwork is resized proportionally, without redrawing it.

- `public/favicon.ico`: 16, 32, 48, and 64 pixel browser icons.
- `public/icons/icon-16.png`, `icon-32.png`: PNG browser icons.
- `public/icons/icon-192.png`, `icon-512.png`: PWA icons; the 192 pixel export is also used in site logos.
- `public/icons/apple-touch-icon.png`: 180 pixel Apple home-screen icon, with a solid cream background.
- `public/icons/icon-maskable-512.png`: a padded 512 pixel icon on cream for shaped launcher masks.

`index.html` links the browser, Apple, and web manifest icons and supplies square link-preview artwork. `public/manifest.webmanifest` defines the home-screen name, root launch URL, standalone display, and icon variants. This change adds icon and manifest metadata; it does not add offline caching.
