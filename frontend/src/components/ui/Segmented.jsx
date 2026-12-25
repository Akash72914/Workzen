import styles from "./styles/Segmented.module.css";

// The one control for tabs and view toggles. options: [{ value, label, icon }]
export function Segmented({ label, onChange, options, value }) {
  return (
    <div aria-label={label} className={`glass-well ${styles.track}`} role="group">
      {options.map(({ count, icon: Icon, label: text, value: optionValue }) => (
        <button
          aria-pressed={value === optionValue}
          className={value === optionValue ? styles.active : ""}
          key={optionValue}
          onClick={() => onChange(optionValue)}
          type="button"
        >
          {Icon && <Icon aria-hidden="true" />}
          {text}
          {count !== undefined && <span className="tabular">{count}</span>}
        </button>
      ))}
    </div>
  );
}

// Rounded filter chips. The empty value means "no filter".
export function FilterChips({ label, onChange, options, value }) {
  return (
    <div aria-label={label} className={styles.chips} role="group">
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={`${styles.chip} ${value === option.value ? styles.chipActive : "glass-well"}`}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
