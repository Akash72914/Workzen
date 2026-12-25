import { getErrorMessage } from "@/services/api";
import { Button } from "./Button";
import styles from "./styles/Alert.module.css";

// tone: error | warning | success | info
export function Alert({ action, children, tone = "error" }) {
  return (
    <div className={`${styles.alert} ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {action}
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <Alert
      action={
        <Button onClick={onRetry} size="small" variant="secondary">
          Try again
        </Button>
      }
    >
      {getErrorMessage(error)}
    </Alert>
  );
}
