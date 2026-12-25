"use client";

import { useEffect, useRef } from "react";

const DURATION = 900;

export function CountUp({ suffix = "", value }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || value === 0) {
      element.textContent = `${value}${suffix}`;
      return undefined;
    }

    let frame;
    let start;

    function step(now) {
      start ??= now;
      const progress = Math.min((now - start) / DURATION, 1);
      element.textContent = `${Math.round(value * (1 - (1 - progress) ** 3))}${suffix}`;
      if (progress < 1) frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);

    // Background tabs pause animation frames, so always finish on the real value.
    const finish = setTimeout(() => {
      element.textContent = `${value}${suffix}`;
    }, DURATION + 200);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(finish);
    };
  }, [suffix, value]);

  return (
    <>
      <span aria-hidden="true" className="tabular" ref={ref} />
      <span className="sr-only">{value}{suffix}</span>
    </>
  );
}
