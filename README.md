# Free Fire Sensi Lab

A free, mobile-first static website built with plain HTML, CSS and JavaScript. No backend or account is required.

## Files
- `index.html` — page structure, metadata, FAQ and structured data
- `style.css` — responsive dark gaming theme and light mode
- `app.js` — generator, formula config, tools, profiles, guides and interactions
- `manifest.json`, `sw.js` — installable PWA support
- `robots.txt`, `sitemap.xml` — basic crawler files
- `assets/icon.svg` — app icon

## Run locally
Open `index.html` in a browser. For service-worker/PWA testing, use a local static server (for example VS Code Live Server) or deploy to HTTPS.

## Deploy free with GitHub Pages
1. Create a GitHub repository, for example `freefire-sensi-lab`.
2. Upload all files and the `assets` folder to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. Wait for the published URL shown in Pages settings.
7. Update the placeholder URL in `robots.txt` and `sitemap.xml` to your actual GitHub Pages URL.
8. Open the URL on your phone and use the browser menu's **Add to Home screen** option.

## Edit the sensitivity formula
Open `app.js` and edit the `CONFIG` object near the top. `base` contains the six starting values. `refreshBonus`, `fingerBonus`, `ramBonus`, `style` and `drag` define additive adjustments. Values are rounded and capped from 0 to 200.

## Important notes
- Generator outputs are illustrative starting points, not guaranteed best settings.
- The model list is a curated starter list, not a live device database. Users can type any model.
- Diamond calculator uses an illustrative 1:1 rate only; it is not an official price quote.
- Feedback buttons use a `mailto:` placeholder. Replace `feedback@example.com` with your own address or a Formspree endpoint.
- The 10 included guides are original concise practical guides. Expand/edit them in `guideBodies` in `app.js` if you need longer editorial articles.
- This independent project is not affiliated with Garena or Free Fire.

## Sensi Lab 2.0 additions
- HUD layout studio with finger-layout preview, adjustable button size and copyable setup notes.
- FPS stability helper that gives guidance based on the frame-rate option the player selects; it does not read live FPS.
- Android smallest-width / DPI explainer with safety reminders; it does not change Android settings or calculate physical screen PPI.
- Profile sharing now opens the Android/browser native share sheet when supported, with copy-to-clipboard fallback.

The HUD preview is illustrative only and cannot import/export an actual in-game HUD. Device model names are labels; the generator uses the selected RAM, refresh rate, finger count, play style and drag preference rather than claiming to detect a phone's hardware or exact touch response.

## Version 3
- English only. Platform (Android/iPhone) now affects the formula; picking a known model fills the typical refresh rate; share links (`#p=...`) reopen the profile; 10 distinct guides live in `guides.js`; PNG icons added.
- Before deploying replace `YOUR-USERNAME/YOUR-REPO` in `index.html` (canonical, og tags), `robots.txt`, `sitemap.xml`, and `feedback@example.com`.
