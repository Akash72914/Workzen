"use client";

import { useHeroRotation } from "@/hooks/useHeroRotation";
import { FEATURES, HeroFeatures } from "./HeroFeatures";
import styles from "./styles/AuthHero.module.css";

const PHRASES = [
  "everything comes together.",
  "teams move together.",
  "ideas become progress.",
  "projects find direction.",
];

// The content of the Workzen card. AuthScreen decides where the card is.
export function AuthHero({ className }) {
  const { feature, pauseOnHover, phrase } = useHeroRotation(PHRASES.length, FEATURES.length);
  const previous = (phrase + PHRASES.length - 1) % PHRASES.length;

  function phraseClass(index) {
    if (index === phrase) return styles.current;
    return index === previous ? styles.previous : "";
  }

  return (
    <section aria-labelledby="hero-title" className={`glass-dark ${className}`}>
      <div aria-hidden="true" className={styles.ambient} />

      <div className={styles.content}>
        <p className={styles.brand}>
          <span aria-hidden="true" className={`bg-brand-gradient ${styles.mark}`}>W</span>
          Workzen
        </p>

        <div className={styles.story}>
          <p className={styles.eyebrow}>A better way to work together</p>

          <h2 className={styles.headline} id="hero-title" {...pauseOnHover("headline")}>
            {/* Screen readers get one steady sentence instead of the rotating one. */}
            <span className="sr-only">Great work happens when everything comes together.</span>
            <span aria-hidden="true">Great work happens when</span>
            <span aria-hidden="true" className={styles.phrases}>
              {PHRASES.map((text, index) => (
                <span className={`${styles.phrase} ${phraseClass(index)}`} key={text}>
                  {text}
                </span>
              ))}
            </span>
          </h2>

          <p className={styles.description}>
            Workzen brings projects, tasks, and people together in one collaborative workspace, helping teams turn
            ideas into meaningful progress.
          </p>

          <HeroFeatures active={feature} {...pauseOnHover("features")} />
        </div>

        <p className={styles.statement}>
          Plan with <strong>clarity.</strong> Collaborate with <strong>confidence.</strong> Move forward{" "}
          <strong>together.</strong>
        </p>
      </div>
    </section>
  );
}
