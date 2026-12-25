import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const BEAT = 2400;

function subscribe(onChange) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED_MOTION).matches, () => true);
}

// Rotates the headline and the features on alternate beats, so that each changes
// every 4.8 seconds and never at the same moment as the other. The one under the
// pointer rests, and both rest while someone is typing in the form.
export function useHeroRotation(phraseCount, featureCount) {
  const still = useReducedMotion();
  const [phrase, setPhrase] = useState(0);
  const [feature, setFeature] = useState(0);
  const hovered = useRef(null);

  useEffect(() => {
    if (still) return undefined;
    let beat = 0;

    const timer = setInterval(() => {
      beat += 1;
      const turn = beat % 2 ? "features" : "headline";
      if (hovered.current === turn || document.activeElement?.matches("input")) return;

      if (turn === "headline") setPhrase((current) => (current + 1) % phraseCount);
      else setFeature((current) => (current + 1) % featureCount);
    }, BEAT);

    return () => clearInterval(timer);
  }, [featureCount, phraseCount, still]);

  const pauseOnHover = (area) => ({
    onPointerEnter: () => {
      hovered.current = area;
    },
    onPointerLeave: () => {
      hovered.current = null;
    },
  });

  return { feature: still ? null : feature, pauseOnHover, phrase: still ? 0 : phrase };
}
