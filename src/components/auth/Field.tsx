import type { InputHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export default function Field({ label, error, hint, ...inputProps }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...inputProps} aria-invalid={error ? true : undefined} />
      {hint && !error && <em className="field-hint">{hint}</em>}
      {error && <em className="field-error" role="alert">{error}</em>}
    </label>
  );
}
