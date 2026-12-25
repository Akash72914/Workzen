import { Button } from "./Button";
import styles from "./styles/Pagination.module.css";

export function Pagination({ onChange, page, totalPages }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pages" className={styles.pagination}>
      <Button disabled={page <= 1} onClick={() => onChange(page - 1)} size="small" variant="secondary">
        Previous
      </Button>
      <span className="tabular">
        Page {page} of {totalPages}
      </span>
      <Button disabled={page >= totalPages} onClick={() => onChange(page + 1)} size="small" variant="secondary">
        Next
      </Button>
    </nav>
  );
}
