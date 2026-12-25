import Link from "next/link";
import styles from "./styles/Button.module.css";

// variant: primary | secondary | ghost | danger. With `href` it renders a link.
export function Button({
  busy = false,
  children,
  className = "",
  disabled = false,
  href,
  size = "medium",
  type = "button",
  variant = "primary",
  ...props
}) {
  const classes = [styles.button, styles[variant], styles[size], className].filter(Boolean).join(" ");

  if (href) {
    return (
      <Link className={classes} href={href} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button aria-busy={busy || undefined} className={classes} disabled={disabled || busy} type={type} {...props}>
      {busy && <span aria-hidden="true" className={styles.spinner} />}
      {children}
    </button>
  );
}
