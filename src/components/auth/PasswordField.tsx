"use client";

import { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";

type PasswordFieldProps = {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  hint?: string;
  autoComplete?: string;
};

export default function PasswordField({ label, value, onChange, error, hint, autoComplete }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="field">
      <span>{label}</span>
      <span className="password-input">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          dir="ltr"
        />
        <button
          className="password-toggle"
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
          aria-pressed={visible}
        >
          {visible ? <EyeSlash size={17} weight="regular" aria-hidden="true" /> : <Eye size={17} weight="regular" aria-hidden="true" />}
        </button>
      </span>
      {hint && !error && <em className="field-hint">{hint}</em>}
      {error && <em className="field-error" role="alert">{error}</em>}
    </label>
  );
}
