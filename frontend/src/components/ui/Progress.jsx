import styles from "./styles/Progress.module.css";

const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;

export function ProgressRing({ label, size = 104, value }) {
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value}
      className={styles.ring}
      role="progressbar"
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <circle className={styles.ringTrack} cx="50" cy="50" r={RADIUS} />
        {value > 0 && (
          <circle
            className={styles.ringValue}
            cx="50"
            cy="50"
            r={RADIUS}
            strokeDasharray={LENGTH}
            style={{ "--length": LENGTH, strokeDashoffset: LENGTH * (1 - value / 100) }}
          />
        )}
      </svg>
      <strong className="tabular" style={{ fontSize: size * 0.23 }}>{value}%</strong>
    </div>
  );
}

export function ProgressBar({ label, value }) {
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value}
      className={styles.bar}
      role="progressbar"
    >
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

// Labelled horizontal bars in one colour. rows: [{ key, label, value, note }]
// A full bar is the largest value, unless `max` says otherwise.
export function BarList({ label, rows, max = Math.max(1, ...rows.map((row) => row.value)) }) {
  return (
    <ul aria-label={label} className={styles.list}>
      {rows.map(({ key, label: name, note, value }) => (
        <li key={key} title={`${name}: ${value}${note ? ` (${note})` : ""}`}>
          <span className={styles.name}>{name}</span>
          <span aria-hidden="true" className={styles.track}>
            <span style={{ width: `${(value / max) * 100}%` }} />
          </span>
          <span className={`tabular ${styles.value}`}>
            {value}
            {note && <small>{note}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}
