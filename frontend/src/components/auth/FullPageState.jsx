import { FiWifiOff } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import styles from "./styles/Auth.module.css";

export function FullPageState({ loading = false, onRetry }) {
  return (
    <main className={styles.fullPage}>
      {loading ? (
        <div className={styles.loader} role="status">
          <span aria-hidden="true" className={`bg-brand-gradient ${styles.mark}`}>W</span>
          <span className="sr-only">Loading Workzen…</span>
        </div>
      ) : (
        <EmptyState action={<Button onClick={onRetry}>Try again</Button>} icon={FiWifiOff} headingLevel={1} title="Workzen is unreachable">
          We could not reach the server. Check your connection and try again.
        </EmptyState>
      )}
    </main>
  );
}
