import styles from "./styles/Table.module.css";

export function Table({ children, label }) {
  return (
    <div className={`glass ${styles.wrapper}`}>
      <table aria-label={label} className={styles.table}>
        {children}
      </table>
    </div>
  );
}

export function THead({ children }) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ children, className = "" }) {
  return (
    <th className={`section-label ${className}`} scope="col">
      {children}
    </th>
  );
}

export function Tr(props) {
  return <tr {...props} />;
}

// On phones each row becomes a card, where `label` names the value.
export function Td({ children, className = "", label }) {
  return (
    <td className={className} data-label={label}>
      {children}
    </td>
  );
}
