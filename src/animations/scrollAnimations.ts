/**
 * Plain native section navigation (all Lenis/GSAP/parallax animations removed).
 */
export const sceneScrollState = {
  progress: 0,
  velocity: 0,
  mouseX: 0,
  mouseY: 0,
  activeScene: 1,
  selectedClusterSlug: "all" as string,
};

export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64);
  window.scrollTo({ top, behavior: "smooth" });
}
