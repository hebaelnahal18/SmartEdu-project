import { z } from "zod";

/**
 * Sign-in form contract.
 *
 * Mirrors Swagger's `LoginDto`, which requires a non-empty `identifier`,
 * `password` and `role`. `role` is not a form field - it comes from the route
 * - so it is not part of the schema; the two credential fields are.
 */
export const signInSchema = z.object({
  identifier: z.string().trim().min(1, "أدخل رقم البطاقة للمتابعة"),
  password: z.string().min(1, "أدخل كلمة المرور"),
});

export type SignInValues = z.infer<typeof signInSchema>;
