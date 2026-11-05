/**
 * سرویس احراز هویت سمت کلاینت: اعتبارسنجی فارسی + فراخوانی Route Handlerهای سرور.
 * توکن‌ها هرگز در مرورگر نگهداری نمی‌شوند؛ نشست با کوکی‌های HttpOnly مدیریت می‌شود.
 */

export type AuthFieldErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword", string>>;

export type AuthResult = {
  success: boolean;
  message: string;
  fieldErrors?: AuthFieldErrors;
  user?: { id: string; email: string; firstName: string; lastName: string };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return "ایمیل را وارد کنید.";
  if (!EMAIL_PATTERN.test(value)) return "قالب ایمیل معتبر نیست.";
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return "رمز عبور را وارد کنید.";
  if (password.length < 12) return "رمز عبور باید دست‌کم ۱۲ نویسه باشد.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "رمز عبور باید شامل حرف و عدد باشد.";
  return undefined;
}

type ApiResponse = { user?: AuthResult["user"]; message?: string; fieldErrors?: Record<string, string> };

async function post(url: string, body: unknown): Promise<{ status: number; payload: ApiResponse }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload: ApiResponse = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

function mapFieldErrors(fieldErrors?: Record<string, string>): AuthFieldErrors {
  const result: AuthFieldErrors = {};
  for (const [key, value] of Object.entries(fieldErrors ?? {})) {
    if (key === "first_name" || key === "last_name") result.name = result.name ?? value;
    else if (key === "email" || key === "password" || key === "confirmPassword") result[key] = value;
  }
  return result;
}

export async function requestLogin(email: string, password: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  if (!password) fieldErrors.password = "رمز عبور را وارد کنید.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  const { status, payload } = await post("/api/auth/login", { email: email.trim(), password });
  if (status === 200 && payload.user) {
    return { success: true, message: "ورود با موفقیت انجام شد.", user: payload.user };
  }
  return { success: false, message: payload.message ?? "ورود ممکن نشد.", fieldErrors: mapFieldErrors(payload.fieldErrors) };
}

export async function requestRegistration(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  confirmPassword: string,
  phone: string,
): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  if (!firstName.trim()) fieldErrors.name = "نام را وارد کنید.";
  if (!lastName.trim()) fieldErrors.name = fieldErrors.name ?? "نام خانوادگی را وارد کنید.";
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (confirmPassword !== password) fieldErrors.confirmPassword = "تکرار رمز عبور با رمز عبور یکسان نیست.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  const { status, payload } = await post("/api/auth/register", {
    first_name: firstName.trim(),
    last_name: lastName.trim(),
    email: email.trim(),
    password,
    phone: phone.trim(),
  });
  if (status === 200) {
    return { success: true, message: "ثبت‌نام انجام شد. اکنون وارد شوید.", user: payload.user };
  }
  return { success: false, message: payload.message ?? "ثبت‌نام ممکن نشد.", fieldErrors: mapFieldErrors(payload.fieldErrors) };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = { email: validateEmail(email) };
  if (fieldErrors.email) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  const { status, payload } = await post("/api/auth/forgot", { email: email.trim() });
  if (status === 200) return { success: true, message: payload.message ?? "پیام بازیابی ثبت شد." };
  return { success: false, message: payload.message ?? "ارسال پیام بازیابی ممکن نشد.", fieldErrors: mapFieldErrors(payload.fieldErrors) };
}

export async function requestNewPassword(password: string, confirmPassword: string, token: string): Promise<AuthResult> {
  const fieldErrors: AuthFieldErrors = {};
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (confirmPassword !== password) fieldErrors.confirmPassword = "تکرار رمز عبور با رمز عبور یکسان نیست.";
  if (Object.keys(fieldErrors).length > 0) return { success: false, message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors };
  const { status, payload } = await post("/api/auth/reset", { password, token });
  if (status === 200) return { success: true, message: payload.message ?? "رمز عبور به‌روزرسانی شد." };
  return { success: false, message: payload.message ?? "به‌روزرسانی رمز عبور ممکن نشد.", fieldErrors: mapFieldErrors(payload.fieldErrors) };
}

export async function requestPasswordChange(password: string): Promise<{ success: boolean; message: string }> {
  if (validatePassword(password)) return { success: false, message: validatePassword(password) as string };
  try {
    const response = await fetch("/api/auth/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const payload: ApiResponse = await response.json().catch(() => ({}));
    return { success: response.ok, message: payload.message ?? "تغییر رمز عبور ممکن نشد." };
  } catch {
    return { success: false, message: "تغییر رمز عبور ممکن نشد." };
  }
}
