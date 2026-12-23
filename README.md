# Sensi Lab

Free Fire sensitivity estimate and in-game calibration helper. The profile is not measured on each device and cannot guarantee headshots, eliminate weapon recoil, or fix network/hit-registration problems.

## What the generator does

- Produces a rough 0–200 sensitivity estimate using the entered device and control inputs.
- Keeps Red Dot below General, including after feedback-based adjustments.
- Collects brand/model, hardware tier/specs, refresh/FPS, touch response/sampling, DPI, finger setup, weapon category, aim style, and recoil-control preference.
- Shows a transparent conceptual weighting: hardware 30%, touch 30%, player/weapon 25%, FPS stability 15%. These weights are heuristic, not official or experimentally validated.
- Shows the DEFAULT and HIGH slider sequences supplied by the user as references only; the site does not assert they are current official Garena presets.
- Does not infer chipset, GPU, resolution, or performance from a model name.
- Does not guess Android DPI. Keep the current display density while testing sensitivity; changing it affects the whole interface.
- Provides a feedback-driven next test: adjust General/Red Dot only for consistent overshoot or undershoot, and scope sensitivity only when scoped aim itself over-corrects.
- Explains when the symptom is more likely recoil control, stutter, or hit registration than sensitivity.

Test changes in Training Grounds with the same weapon and distance. Change one value by five points, repeat the same test, and revert if control worsens. Sensitivity alone cannot remove recoil.

## Deployment

GitHub Pages publishes the `main` branch from the repository root.
