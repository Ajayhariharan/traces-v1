/**
 * Central feature flag for THE LIVING BIFROST visual redesign.
 * Set `livingBifrost: false` to immediately restore the original presentation
 * without changing any functional component or business logic.
 */
export const visualConfig = {
  livingBifrost: true,
  energyStreams: true,
  particleEffects: true,
  atmosphericFog: true,
  interactiveLighting: true,
  pageTransitions: true,
  adaptiveQuality: true,
} as const;

/**
 * Phase 3 feature flags — toggle navigation energy, active indicators,
 * menu animations, ripples, and cinematic Bifrost travel transitions
 * independently without affecting Phase 1 or Phase 2.
 */
export const phase3VisualConfig = {
  cinematicTransitions: true,
  bifrostTunnel: true,
  navigationEnergy: true,
  activeIndicator: true,
  menuAnimations: true,
  interactionRipples: true,
  adaptiveQuality: true,
} as const;

export type VisualConfig = typeof visualConfig;
export type Phase3VisualConfig = typeof phase3VisualConfig;
