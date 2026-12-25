import { FiCheckSquare, FiLayers, FiUsers } from "react-icons/fi";
import styles from "./styles/HeroFeatures.module.css";

export const FEATURES = [
  {
    icon: FiLayers,
    title: "Projects with purpose",
    text: "Plan, organize, and manage every project from one place.",
  },
  {
    icon: FiCheckSquare,
    title: "Tasks with clarity",
    text: "Assign responsibilities, track progress, and always know what needs attention.",
  },
  {
    icon: FiUsers,
    title: "Teams in sync",
    text: "Bring your people together and keep everyone moving towards shared goals.",
  },
];

// `active` is the index of the highlighted feature, or null to highlight none.
export function HeroFeatures({ active, className = "", ...props }) {
  return (
    <div className={`${styles.features} ${className}`} {...props}>
      {/* One highlight for all features, so that it glides from one to the next. */}
      {active !== null && <span aria-hidden="true" className={styles.highlight} style={{ "--active": active }} />}
      <ul className={styles.list}>
        {FEATURES.map(({ icon: Icon, text, title }, index) => (
          <li className={`${styles.feature} ${index === active ? styles.active : ""}`} key={title}>
            <span aria-hidden="true" className={styles.icon}>
              <Icon />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
