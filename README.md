# Sensi Lab

A free, mobile-first, browser-only Free Fire MAX sensitivity starting-point generator. No checkout, account, backend, or device scan is required.

## What it does
- Accepts Android/iOS, phone label, RAM (2–16 GB), screen refresh rate, stable in-game FPS, optional screen size, finger layout, play style, touch feel, and optional current Android DPI.
- Generates six sensitivity values on the game's 0–200 scale, with a transparent, deliberately modest heuristic.
- Distinguishes screen refresh rate from in-game FPS, and does not treat RAM as an aim-performance multiplier.
- Shows safety notes for Android DPI. iOS DPI is not applicable.
- Copy and save a profile locally; local feedback is not sent to a server or presented as a verified public review.
- Responsive, accessible static site with basic offline caching.

## Run and deploy
Open `index.html` directly for the generator. To test offline caching, serve the repository over localhost or HTTPS. GitHub Pages works without a build step: select **Settings → Pages → Deploy from a branch**, then choose the branch and repository root.

## Accuracy and device coverage
This project does **not** claim a verified database of every old/new Android and iPhone model. Android manufacturers publish many regional variants, RAM configurations, display modes, and OS-dependent density values; inventing missing specifications would be misleading. The device name is a label, while the user-entered specs are used by the calculator. For example, a realme P4x 5G owner can enter the supplied 8 GB RAM and 144 Hz display and select the FPS actually sustained in-game. The tool does not silently assume that a 144 Hz display means 144 FPS.

The formula is a practical starting heuristic, not a scientifically validated device benchmark. It cannot promise perfect sensitivity, headshots, zero recoil, or wins. Personal touch response, HUD, screen protector, heat, network, game updates, and practice all matter. Use Training Grounds and tune one value at a time.

### DPI safety
Android DPI/density and “smallest width” are device/OS dependent and changing them can affect the entire interface. This tool does not make up a supposedly exact model-specific DPI or change phone settings. Use the manufacturer default unless you understand how to restore it. iOS has no equivalent user-facing DPI control, so no iPhone DPI recommendation is shown.

## Privacy
All calculation and local profile/feedback storage happens in the browser using `localStorage`. Nothing is uploaded. Clearing site data removes saved profiles and votes. No third-party analytics or advertising scripts are included. Google Fonts is an optional stylesheet import; system fonts are fallback.

## Trademark note
Independent community tool; not affiliated with or endorsed by Garena. Free Fire and Free Fire MAX are trademarks of their respective owner. Recommendations are unofficial and illustrative.
