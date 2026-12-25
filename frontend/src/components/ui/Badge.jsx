import styles from "./styles/Badge.module.css";

// tone: neutral | brand | accent | success | warning | danger
export function Badge({ children, className = "", dot = false, tone = "neutral" }) {
  return (
    <span className={`${styles.badge} ${styles[tone]} ${className}`}>
      {dot && <span aria-hidden="true" className={styles.dot} />}
      {children}
    </span>
  );
}

const LABEL_TONES = { indigo: "brand", teal: "teal", amber: "warning", violet: "accent" };

export function LabelChips({ labels }) {
  if (!labels?.length) return null;

  return (
    <span className={styles.chips}>
      {labels.map((label) => (
        <Badge key={label.id} tone={LABEL_TONES[label.color] || "neutral"}>
          {label.name}
        </Badge>
      ))}
    </span>
  );
}
