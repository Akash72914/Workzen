"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { Button } from "./Button";
import styles from "./styles/SlideOver.module.css";

// Mount it to open, unmount it to close. The native modal dialog keeps the
// keyboard focus inside and makes the rest of the page inert.
export function SlideOver({ children, description, onClose, title, variant = "sheet" }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;

    dialog.showModal();
    document.documentElement.style.overflow = "hidden";

    return () => {
      dialog.close();
      if (!document.querySelector("dialog[open]")) {
        document.documentElement.style.overflow = "";
      }
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return createPortal(
    <dialog
      aria-labelledby={titleId}
      className={`${styles.dialog} ${styles[variant]}`}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // The browser can close a dialog by itself after repeated Escape presses.
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <Button aria-label="Close" onClick={onClose} size="icon" variant="ghost">
            <FiX aria-hidden="true" />
          </Button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}

export function SlideOverBody({ children }) {
  return <div className={styles.body}>{children}</div>;
}

export function SlideOverFooter({ children }) {
  return <footer className={styles.footer}>{children}</footer>;
}
