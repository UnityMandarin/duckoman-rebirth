/**
 * Duckoman • approved player dimensions in world units (640 × 400 view).
 *
 * Future edits must keep the neutral sprite at 59.4 × 52.2. Apply the
 * approved scale once to the 66 × 58 animation rig. Keep the bottom anchor
 * on the floor. Breathing, landing, and other poses may deform temporarily.
 * Use camera zoom for close-ups. Keep afterimages and reflections proportional.
 *
 * Standing collision is 46 × 40. Crouching keeps the width and feet fixed,
 * reducing the height to 28. The dash attack is a separate radius-44 circle.
 * Never derive collision dimensions from art, pose, zoom, or screen size.
 * Reuse these values for future rooms. Ask Haibo before changing them.
 */
const DUCKOMAN_SIZE = Object.freeze({
  rigWidth: 66,
  rigHeight: 58,
  scale: 0.90,
  get width() { return this.rigWidth * this.scale },
  get height() { return this.rigHeight * this.scale },
  bodyWidth: 46,
  bodyHeight: 40,
  crouchHeight: 28,
  dashHitboxRadius: 44
})
