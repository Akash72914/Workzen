import styles from "./styles/PageHeader.module.css";

export function PageHeader({ actions, description, eyebrow, title }) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        {eyebrow && <p className="section-label">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
