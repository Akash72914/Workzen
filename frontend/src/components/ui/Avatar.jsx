import { getInitials } from "@/utils/format";
import styles from "./styles/Avatar.module.css";

// Decorative: always show the person's name as text, or as a title, nearby.
export function Avatar({ className = "", name, size = "medium" }) {
  return (
    <span aria-hidden="true" className={`${styles.avatar} ${styles[size]} ${className}`} title={name}>
      {getInitials(name)}
    </span>
  );
}

export function AvatarStack({ label, max = 3, names }) {
  const extra = names.length - max;

  return (
    <span aria-label={`${label}: ${names.join(", ") || "none"}`} className={styles.stack} role="img">
      {names.slice(0, max).map((name, index) => (
        <Avatar key={`${name}-${index}`} name={name} size="small" />
      ))}
      {extra > 0 && <span className={`${styles.avatar} ${styles.small} ${styles.extra}`}>+{extra}</span>}
    </span>
  );
}
