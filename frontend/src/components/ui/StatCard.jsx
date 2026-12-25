import { Card } from "./Card";
import { CountUp } from "./CountUp";
import styles from "./styles/StatCard.module.css";

// tone: brand | accent | success | warning | danger
export function StatCard({ icon: Icon, label, note, suffix, tone = "brand", value }) {
  return (
    <Card as="article" className={styles.card}>
      <span aria-hidden="true" className={`${styles.icon} ${styles[tone]}`}>
        <Icon />
      </span>
      <div>
        <h2>{label}</h2>
        <p className={styles.value}>
          <CountUp suffix={suffix} value={value} />
        </p>
        {note && <p className={styles.note}>{note}</p>}
      </div>
    </Card>
  );
}

export function StatGrid({ children, label }) {
  return (
    <section aria-label={label} className={styles.grid}>
      {children}
    </section>
  );
}
