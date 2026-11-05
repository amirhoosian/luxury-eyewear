import type { DemoUser } from "@/types";

/**
 * سرویس احراز هویت — فقط نمایشی.
 * هیچ درخواست شبکه‌ای ارسال نمی‌شود و هیچ نشست واقعی ساخته نمی‌شود؛
 * در فاز بعد، این توابع با نقاط پایانی Directus (login/registration/recovery/verification)
 * جایگزین می‌شوند و امضاهای فعلی حفظ خواهند شد.
 */

export type AuthFieldErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword", string>>;

export type AuthResult = {
  success: boolean;
  message: string;
  fieldErrors?: AuthFieldErrors;
  user?: DemoUser;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_DELAY_MS = 900;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return "ایمیل را وارد کنید.";
  if (!EMAIL_PATTERN.test(value)) return "قالب ایمیل معتبر نیست.";
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return "رمز عبور را وارد کنید.";
  if (password.length < 8) return "رمز عبور باید دست‌کم ۸ نویسه باشد.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "رمز عبور باید شامل حرف و عدد باشد.";
  return undefined;
}

function demoUserFrom(name: string, email: string): DemoUser {
  return { name: name.trim(), email: email.trim(), phone: "" };
}

export async function requestLogin(email: string, password: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  if (!password) fieldErrors.password = "رمز عبور را وارد کنید.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  await wait(DEMO_DELAY_MS);
  return {
    success: true,
    message: "ورود نمایشی با موفقیت انجام شد؛ اتصال به سرور در مرحله بعد فعال می‌شود.",
    user: demoUserFrom("کاربر ناوا", email),
  };
}

export async function requestRegistration(
  name: string,
  email: string,
  password: string,
  confirmPassword: string,
): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  if (!name.trim()) fieldErrors.name = "نام و نام خانوادگی را وارد کنید.";
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (confirmPassword !== password) fieldErrors.confirmPassword = "تکرار رمز عبور با رمز عبور یکسان نیست.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  await wait(DEMO_DELAY_MS);
  return {
    success: true,
    message: "ثبت‌نام نمایشی کامل شد. ایمیل تأیید در این نسخه ارسال نمی‌شود.",
    user: demoUserFrom(name, email),
  };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = { email: validateEmail(email) };
  if (fieldErrors.email) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  await wait(DEMO_DELAY_MS);
  return { success: true, message: "اگر این ایمیل ثبت‌شده باشد، پیام بازیابی دریافت می‌کنید. (نسخه نمایشی)" };
}

export async function requestNewPassword(password: string, confirmPassword: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (confirmPassword !== password) fieldErrors.confirmPassword = "تکرار رمز عبور با رمز عبور یکسان نیست.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  await wait(DEMO_DELAY_MS);
  return { success: true, message: "رمز عبور نمایشی به‌روزرسانی شد. اتصال به سرور در مرحله بعد فعال می‌شود." };
}
