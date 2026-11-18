"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import Field from "@/components/auth/Field";
import PasswordField from "@/components/auth/PasswordField";
import { useSession } from "@/context/SessionContext";
import { requestLogin, requestRegistration } from "@/services/auth";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function RegisterForm() {
  const router = useRouter();
  const { signIn } = useSession();
  const [fields, setFields] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (key: keyof typeof fields) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});
    const result = await requestRegistration(
      fields.firstName,
      fields.lastName,
      fields.email,
      fields.password,
      fields.confirmPassword,
      fields.phone,
    );
    if (result.success) {
      // پس از ثبت‌نام موفق، نشست با همان مشخصات ساخته می‌شود.
      const login = await requestLogin(fields.email, fields.password);
      if (login.success && login.user) {
        signIn(login.user);
        router.push("/account");
        router.refresh();
        return;
      }
      setMessage({ kind: "success", text: "ثبت‌نام انجام شد. اکنون با رمز خود وارد شوید." });
      router.push("/login");
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    setMessage({ kind: "error", text: result.message });
    setIsSubmitting(false);
  };

  return (
    <AuthShell
      title="ساخت حساب ONYX SHOP"
      subtitle="با یک حساب، سفارش‌ها و علاقه‌مندی‌های خود را همراه داشته باشید."
      footer={<span>قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login">وارد شوید</Link></span>}
    >
      <form onSubmit={submit} noValidate className="auth-form">
        <div className="field-grid">
          <Field label="نام" value={fields.firstName} onChange={update("firstName")} error={fieldErrors.name} autoComplete="given-name" />
          <Field label="نام خانوادگی" value={fields.lastName} onChange={update("lastName")} error={fieldErrors.name} autoComplete="family-name" />
        </div>
        <Field label="ایمیل" type="email" value={fields.email} onChange={update("email")} error={fieldErrors.email} autoComplete="email" dir="ltr" />
        <Field label="شماره موبایل (اختیاری)" value={fields.phone} onChange={update("phone")} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" />
        <PasswordField label="رمز عبور" value={fields.password} onChange={update("password")} error={fieldErrors.password} autoComplete="new-password" hint="دست‌کم ۱۲ نویسه شامل حرف و عدد" />
        <PasswordField label="تکرار رمز عبور" value={fields.confirmPassword} onChange={update("confirmPassword")} error={fieldErrors.confirmPassword} autoComplete="new-password" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        <button className="button button-light auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "در حال ثبت…" : <>ثبت‌نام <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
