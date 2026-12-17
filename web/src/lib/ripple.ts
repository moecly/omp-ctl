import { useCallback, useRef } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const RIPPLABLE = "button, [role='button'], [role='option'], [role='tab']";

function canRipple(host: HTMLElement) {
  if (host.hasAttribute("disabled") || host.getAttribute("aria-disabled") === "true") return false;
  if (window.matchMedia(REDUCED_MOTION).matches) return false;
  return true;
}

/**
 * Material/TG-style ripple: expands from the press point and stays while the
 * pointer is held, then fades out on release. The host's own border-radius
 * clips it via `overflow: hidden`.
 */
function spawnRipple(host: HTMLElement, clientX: number, clientY: number, stamp: number) {
  if (!canRipple(host)) return;
  // React's delegated handler and the global listener can both see a portal
  // press; the event timestamp keeps it to one wave.
  const key = String(stamp);
  if (host.dataset.rippleStamp === key) return;
  host.dataset.rippleStamp = key;
  const rect = host.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const x = clientX - rect.left;
  const y = clientY - rect.top;
  // Cover the farthest corner so the wave is fully gone by the clip edge.
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));

  const wave = document.createElement("span");
  wave.className = "state-ripple";
  wave.setAttribute("aria-hidden", "true");
  wave.style.setProperty("--ripple-x", `${x}px`);
  wave.style.setProperty("--ripple-y", `${y}px`);
  wave.style.setProperty("--ripple-r", `${radius}px`);

  let released = false;
  let finishTimer = 0;
  let guardTimer = 0;

  const finish = () => {
    window.clearTimeout(finishTimer);
    window.clearTimeout(guardTimer);
    window.removeEventListener("pointerup", release, true);
    window.removeEventListener("pointercancel", release, true);
    wave.remove();
  };

  const release = () => {
    if (released) return;
    released = true;
    window.removeEventListener("pointerup", release, true);
    window.removeEventListener("pointercancel", release, true);
    if (!wave.isConnected) {
      finish();
      return;
    }
    wave.classList.add("is-leaving");
    finishTimer = window.setTimeout(finish, 360);
  };

  host.appendChild(wave);
  // Force a style flush so the scale transition starts from 0.
  void wave.offsetWidth;
  wave.classList.add("is-expanding");

  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);
  // Safety net: never leave a wave behind if the release event is missed.
  guardTimer = window.setTimeout(release, 5000);
}

/**
 * Material state layer + ripple for a pressable surface.
 *
 * Returns a `ripple()` handler to call from `onPointerDown`, and the element
 * that should be `position: relative; overflow: hidden` (which is usually the
 * same node). Controls that do not use this hook still get the same ripple via
 * the global pointerdown listener installed by `installGlobalRipple`.
 */
export function useRipple() {
  const container = useRef<HTMLElement | null>(null);

  const ripple = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const host = container.current;
    if (!host) return;
    // Tell the global listener this press is already handled by the hook.
    host.dataset.rippleOwn = "";
    if (e.pointerType === "mouse" && e.button !== 0) return;
    spawnRipple(host, e.clientX, e.clientY, e.timeStamp);
  }, []);

  return { ripple, rippleTarget: container };
}

function onGlobalPointerDown(e: PointerEvent) {
  if (e.defaultPrevented) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  if (!(e.target instanceof Element)) return;
  const host = e.target.closest<HTMLElement>(RIPPLABLE);
  if (!host || host.dataset.rippleOwn !== undefined) return;
  host.dataset.rippleHost = "";
  spawnRipple(host, e.clientX, e.clientY, e.timeStamp);
}

let installed = false;

/** Install the delegated ripple for plain buttons/options that do not use `useRipple`. */
export function installGlobalRipple() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("pointerdown", onGlobalPointerDown);
}
