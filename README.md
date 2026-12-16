# Sensi Lab — Fix for Device-Tiered Recommendations

This branch replaces the old tiny additive sensitivity formula with meaningful device tiers:

- Low-end / unstable-FPS: much higher drag/general starting values.
- Mid-range: balanced intermediate values.
- High-end / high-FPS: lower, more precise starting values.

RAM, stable FPS, refresh rate, finger count, screen size, play style and drag feel all affect the 0–200 game values. The formula does not claim scientifically verified per-model values or guarantee headshots.

## DPI

Android results include a suggested DPI and small test range based on the device tier, resolution, screen size, RAM and chipset/GPU tiers. If the user enters a current DPI, that value is used as the reference. iPhone/iOS never receives an Android DPI value.

Changing Android DPI can affect the whole interface. The UI must tell users to keep the original value and revert if necessary.

## Deployment

Push this branch to GitHub, open a pull request into `main`, merge, and GitHub Pages will publish from `main`.
