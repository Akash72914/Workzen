import { useId, useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import styles from "./styles/Field.module.css";

function Field({ action, children, className = "", error, hint, id, label, required }) {
  return (
    <div className={`${styles.field} ${className}`}>
      <div className={styles.labelRow}>
        <label htmlFor={id}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </label>
        {action}
      </div>
      {children}
      {(error || hint) && (
        <small className={error ? styles.error : ""} id={`${id}-note`}>
          {error || hint}
        </small>
      )}
    </div>
  );
}

function useField({ className, error, hint, label, required, ...props }) {
  const id = useId();

  return {
    wrapper: { className, error, hint, id, label, required },
    control: {
      ...props,
      id,
      required,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error || hint ? `${id}-note` : undefined,
    },
  };
}

export function Input(props) {
  const { control, wrapper } = useField(props);

  return (
    <Field {...wrapper}>
      <input className={styles.control} {...control} />
    </Field>
  );
}

// `action` is shown at the end of the label row, for example a link.
export function PasswordInput({ action, ...props }) {
  const { control, wrapper } = useField(props);
  const [visible, setVisible] = useState(false);

  return (
    <Field action={action} {...wrapper}>
      <div className={styles.password}>
        <input className={styles.control} {...control} type={visible ? "text" : "password"} />
        <button
          aria-label={visible ? "Hide password" : "Show password"}
          className={styles.reveal}
          onClick={() => setVisible(!visible)}
          type="button"
        >
          {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
        </button>
      </div>
    </Field>
  );
}

export function Textarea(props) {
  const { control, wrapper } = useField(props);

  return (
    <Field {...wrapper}>
      <textarea className={styles.control} rows={4} {...control} />
    </Field>
  );
}

export function Select({ options, placeholder, ...props }) {
  const { control, wrapper } = useField(props);

  return (
    <Field {...wrapper}>
      <select className={styles.control} {...control}>
        <SelectOptions options={options} placeholder={placeholder} />
      </select>
    </Field>
  );
}

// A select without a visible label, for toolbars and table rows.
export function CompactSelect({ className = "", label, options, placeholder, ...props }) {
  return (
    <select aria-label={label} className={`${styles.control} ${styles.compact} ${className}`} {...props}>
      <SelectOptions options={options} placeholder={placeholder} />
    </select>
  );
}

function SelectOptions({ options, placeholder }) {
  return (
    <>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </>
  );
}

export function FormRow({ children }) {
  return <div className={styles.row}>{children}</div>;
}
