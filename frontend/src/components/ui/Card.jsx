import styles from "./styles/Card.module.css";

export function Card({ as: Element = "section", children, className = "", interactive = false, ...props }) {
  return (
    <Element className={`glass ${styles.card} ${interactive ? "lift" : ""} ${className}`} {...props}>
      {children}
    </Element>
  );
}

export function CardHeader({ action, description, title, titleId }) {
  return (
    <div className={styles.header}>
      <div>
        <h2 id={titleId}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
