# GreenNest — poultry farm website

A static, single-page site for GreenNest Poultry Farm. It needs no build step: serve the folder and open `index.html`.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What's inside

- **Hero.** Real photographs tell the life cycle in a 22-second loop. A hen arrives, an egg is laid in the nest, 21 days pass, the shell cracks from a small pip and bursts into light, and the hen appears with her chicks. A life-cycle bar and caption follow each stage.
- **Life cycle section.** A live three.js scene of the same story: the hen walks in, lays, the egg hatches and the chicks run out.
- **Egg section.** A 3D egg that cracks open as you scroll.
- **Navbar.** A magnetic pill with a live farm read-out, a mega menu, a ⌘K / Ctrl K search palette and a basket drawer.
- **Other sections.** Services with a one-tap cart, a farm dashboard, pricing with a one-off / subscribe (−10%) switch, a drifting gallery with lightbox, testimonials, FAQ, a quote form and a film modal.
- **Film.** `assets/video/greennest-film.mp4` is the 9:16 brand trailer, played from the "Watch Video" button.
- Palette "Yolk & Emerald Night": ink `#06110D`, yolk `#FFB81C`, ember `#FF6A1F`, shell `#F6EFE0`.

`index.html?capture` turns off the cursor and pointer parallax and exposes `window.GN` for deterministic screen recording.

## Before going live

These are placeholders. Replace them with the farm's real details:

- Phone `+234 803 123 4567` and email `info@greennestfarm.com` (top bar, CTA and footer).
- The testimonials, the stats (50K+ birds, 1M+ eggs and so on), prices and the dashboard numbers.
- The `og:image` and canonical URLs, once the domain is known.

## Credits

Photographs are by real photographers on Unsplash and Wikimedia Commons; see `credits.html`. The licence and author of `assets/img/svc-chicks.jpg` (Wikimedia Commons, "1 day old chick hatchling 2.jpg") still need to be checked before launch. Fonts are self-hosted under the SIL OFL. three.js, GSAP and Lenis are vendored in `vendor/`.
