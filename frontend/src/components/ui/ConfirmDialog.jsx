"use client";

import { useState } from "react";
import { getErrorMessage } from "@/services/api";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { SlideOver, SlideOverBody, SlideOverFooter } from "./SlideOver";

// onConfirm may be async. The dialog stays open and shows the reason if it fails.
export function ConfirmDialog({ children, confirmLabel, onClose, onConfirm, title, variant = "danger" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleConfirm() {
    setBusy(true);
    setError(null);

    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <SlideOver onClose={onClose} title={title} variant="center">
      <SlideOverBody>
        <p>{children}</p>
        {error && <Alert>{error}</Alert>}
      </SlideOverBody>
      <SlideOverFooter>
        <Button onClick={onClose} variant="secondary">
          Cancel
        </Button>
        <Button busy={busy} onClick={handleConfirm} variant={variant}>
          {confirmLabel}
        </Button>
      </SlideOverFooter>
    </SlideOver>
  );
}
