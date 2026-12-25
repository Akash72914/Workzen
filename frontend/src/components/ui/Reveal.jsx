import styles from "./styles/Reveal.module.css";

// Staggers items as they first appear. The delay is capped to stay snappy.
export function Reveal({ as: Element = "div", children, className = "", index = 0, ...props }) {
  return (
    <Element
      className={`${styles.reveal} ${className}`}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      {...props}
    >
      {children}
    </Element>
  );
}
