const DURATION = 900;
const FRAMES = 30;
const POINTS = 240;

const ease = (time) => (time < 0.5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2);

// A circle whose edge swells and shrinks a little, like a spreading drop of paint.
function getBlob(x, y, radius, time) {
  const points = Array.from({ length: POINTS }, (_, index) => {
    const angle = (index / POINTS) * 2 * Math.PI;
    const wave =
      0.05 * Math.sin(3 * angle + 2 * time) +
      0.035 * Math.sin(5 * angle - 3 * time + 1) +
      0.02 * Math.sin(9 * angle + 4 * time + 2);
    const distance = radius * (1 + wave);

    return `${(x + distance * Math.cos(angle)).toFixed(1)}px ${(y + distance * Math.sin(angle)).toFixed(1)}px`;
  });

  return `polygon(${points.join(",")})`;
}

// Runs `update`, which must change the page synchronously, and lets the result
// spread from the middle of `origin` over the whole window.
export function paintFrom(origin, update) {
  const reducesMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || reducesMotion) {
    update();
    return;
  }

  const { height, left, top, width } = origin.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const farthestCorner = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  // The waves can pull the edge in by about 10 %, so go a bit beyond the corner.
  const fullRadius = farthestCorner * 1.15;

  document.startViewTransition(update).ready.then(
    () => {
      const clipPath = Array.from({ length: FRAMES + 1 }, (_, frame) => {
        const time = frame / FRAMES;
        return getBlob(x, y, fullRadius * ease(time), time);
      });

      document.documentElement.animate(
        { clipPath },
        { duration: DURATION, pseudoElement: "::view-transition-new(root)" },
      );
    },
    () => {
      // The browser skipped the animation, for example after a second quick click.
      // The theme itself has been applied.
    },
  );
}
