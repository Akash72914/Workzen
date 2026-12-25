import { FiSearch, FiX } from "react-icons/fi";
import { Button } from "./Button";
import { CompactSelect } from "./Field";
import styles from "./styles/Toolbar.module.css";

// Search plus drop-down filters. selects: [{ label, value, options, onChange }]
export function Toolbar({ children, onClear, onSearchChange, search, searchLabel, selects }) {
  return (
    <section aria-label="Filters" className={styles.toolbar}>
      <label className={`glass-well ${styles.search}`}>
        <FiSearch aria-hidden="true" />
        <input
          aria-label={searchLabel}
          maxLength={100}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={`${searchLabel}…`}
          type="search"
          value={search}
        />
      </label>
      {selects.map(({ label, onChange, options, value }) => (
        <CompactSelect
          key={label}
          label={label}
          onChange={(event) => onChange(event.target.value)}
          options={options}
          value={value}
        />
      ))}
      {onClear && (
        <Button onClick={onClear} size="small" variant="ghost">
          <FiX aria-hidden="true" /> Clear
        </Button>
      )}
      {children && <div className={styles.end}>{children}</div>}
    </section>
  );
}
