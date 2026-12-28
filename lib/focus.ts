/**
 * Callback ref that moves focus to an element as soon as it appears.
 *
 * Session steps replace each other in place, so the button that was just pressed
 * disappears and focus would fall back to <body>. Putting this on the new step's
 * heading (with tabIndex={-1}) keeps keyboard users in place and lets screen
 * readers announce the new step. It runs once per mount, not on every render.
 */
export function focusOnMount(el: HTMLElement | null): void {
  el?.focus();
}
