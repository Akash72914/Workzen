"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiX } from "react-icons/fi";
import { getErrorMessage } from "@/services/api";
import styles from "./ToastProvider.module.css";

const ToastContext = createContext(null);
const VISIBLE_FOR = 5000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const regionRef = useRef(null);

  const dismiss = (id) =>
    setToasts((current) => current.filter((toast) => toast.id !== id));

  const show = (tone, message) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current.slice(-2), { id, tone, message }]);
    setTimeout(() => dismiss(id), VISIBLE_FOR);
  };

  const [toast] = useState(() => ({
    success: (message) => show("success", message),
    error: (error) =>
      show("error", typeof error === "string" ? error : getErrorMessage(error)),
  }));

  // Re-opening the popover lifts messages above any dialog that is open.
  useEffect(() => {
    const region = regionRef.current;

    if (!region?.showPopover) return;
    if (region.matches(":popover-open")) region.hidePopover();
    if (toasts.length > 0) region.showPopover();
  }, [toasts]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className={styles.region} popover="manual" ref={regionRef}>
        {toasts.map(({ id, tone, message }) => (
          <div className={`${styles.toast} ${styles[tone]}`} key={id}>
            {tone === "error" ? <FiAlertCircle aria-hidden="true" /> : <FiCheckCircle aria-hidden="true" />}
            <span>{message}</span>
            <button aria-label="Dismiss message" onClick={() => dismiss(id)} type="button">
              <FiX aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) throw new Error("useToast must be used inside ToastProvider");

  return context;
}
