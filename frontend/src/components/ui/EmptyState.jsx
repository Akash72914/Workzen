import styles from "./styles/EmptyState.module.css";

// Use headingLevel 1 where this is all that is on the page.
export function EmptyState({ action, children, headingLevel = 3, icon: Icon, title }) {
  const Heading = `h${headingLevel}`;

  return (
    <div className={styles.empty}>
      {Icon && (
        <span aria-hidden="true" className={`bg-brand-gradient-soft ${styles.icon}`}>
          <Icon />
        </span>
      )}
      <Heading>{title}</Heading>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Loading({ label = "Loading", rows = 3 }) {
  return (
    <div className={styles.loading} role="status">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, index) => (
        <span aria-hidden="true" className={styles.skeleton} key={index} />
      ))}
    </div>
  );
}
