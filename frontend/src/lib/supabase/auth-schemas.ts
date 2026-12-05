import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

/** New passwords. 72 is bcrypt's limit, which Supabase uses. */
export const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  name: z.string().trim().max(60, "Keep your name under 60 characters."),
  email: emailSchema,
  password: newPasswordSchema,
});
export type SignupValues = z.infer<typeof signupSchema>;

export const upgradeEmailSchema = z.object({ email: emailSchema });
export type UpgradeEmailValues = z.infer<typeof upgradeEmailSchema>;

export const otpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from the email."),
});
export type OtpValues = z.infer<typeof otpSchema>;

export const setPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirm: z.string().min(1, "Repeat your password."),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "Passwords don't match.",
  });
export type SetPasswordValues = z.infer<typeof setPasswordSchema>;
